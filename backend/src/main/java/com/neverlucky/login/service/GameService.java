package com.neverlucky.login.service;

import com.neverlucky.login.dto.GameActionDTO;
import com.neverlucky.login.dto.GameActionDTO.Type;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.dto.GameSeats;
import com.neverlucky.login.dto.CardDTO;
import com.neverlucky.login.dto.PlayerStateDTO;
import com.neverlucky.login.dto.PresetDTO;
import com.neverlucky.login.model.*;
import com.neverlucky.login.repository.GameRepository;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

import static com.neverlucky.login.service.MatchRules.*;

@Service
@Transactional
public class GameService {

    static final int INITIAL_HAND   = 4;
    static final int MAX_LANE_SIZE  = 7;
    static final int MAX_ARMOR      = 30;
    static final int MAX_LIFESTEAL_HP   = 55;
    /** The life of each hero before passives and talents (STARTING_HP in frontend/src/utils/constants.js). */
    static final int STARTING_HP        = 40;
    // What an effect without a number does (old cards); the others say it: BATTLECRY_DRAW_2
    static final int BATTLECRY_DAMAGE   = 1;
    static final int BATTLECRY_HEAL     = 3;
    static final int BATTLECRY_DRAW     = 1;
    static final int BATTLECRY_BUFF     = 1;
    static final int DEATHRATTLE_DAMAGE = 2;
    // The passives — mirror PASSIVE in frontend/src/utils/constants.js
    static final int HERO_BONUS         = 1;  // what the hero's passive adds (see heroPassive)
    static final int GRACE              = 1;  // how much more every cure of the priestess heals (see healPower)
    static final int PASSIVE_VIGOR      = 1;  // defense of each unit
    static final int PASSIVE_FURY       = 1;  // attack of each unit
    static final int PASSIVE_PRECISION  = 2;  // attack of each ranged unit
    static final int PASSIVE_CARDS      = 2;  // more cards in the opening hand
    static final int PASSIVE_ARMOR      = 10;
    static final int PASSIVE_LIFE       = 12;
    static final int PASSIVE_CHEAPER_FROM = 4; // units of this cost or more cost 1 less
    static final int PASSIVE_SPELL_POWER = 1;  // damage of each spell that deals damage
    static final int PASSIVE_GUARD       = 2;  // defense of each unit with Taunt
    static final int PASSIVE_CHARGE_FURY = 1;  // attack of each unit with Charge that attacks
    /** In a ranked match, how long somebody can take before the other may claim the victory. */
    static final Duration MAX_INACTIVITY = Duration.ofMinutes(2);
    /** Each turn of an online match; the screens get it in GameDTO.turnSeconds. */
    static final Duration TURN_TIME = Duration.ofSeconds(60);
    /** A move sent at the last second still arrives before the turn is passed for the player. */
    static final Duration TURN_GRACE = Duration.ofSeconds(2);
    /** In a ranked match, how long both have to choose a deck before the server takes a saved one. */
    static final Duration DECK_CHOICE_TIME = Duration.ofSeconds(45);
    /** In a ranked match, how long both have to say who begins before the server answers for who did not. */
    static final Duration TURN_CHOICE_TIME = Duration.ofSeconds(20);
    /** The steps of the setup that a saved deck does at once. */
    private static final Set<Game.GamePhase> DECK_STEPS = EnumSet.of(Game.GamePhase.PASSIVE_SKILLS,
            Game.GamePhase.SETUP, Game.GamePhase.HERO_POWER_OPTIONS);
    /** Turns in a row that run out of time: whoever lets this many pass has left and loses. */
    static final int MAX_IDLE_TURNS = 3;
    /** The bot waits as a person would, so its moves can be followed on the other screen. */
    static final Duration BOT_FIRST_MOVE = Duration.ofMillis(2500);
    static final Duration BOT_BETWEEN_MOVES = Duration.ofMillis(1300);
    /** And it takes a moment on each step of the setup, instead of being ready at once. */
    static final Duration BOT_SETUP_STEP = Duration.ofSeconds(4);

    private final GameRepository gameRepository;
    private final UserRepository userRepository;
    private final CardCatalogService catalog;
    private final NotificationService notificationService;
    private final PresetService presets;
    private final RankedService ranked;
    private final FriendService friends;

    // Tells the season pass that an online match ended (after it is saved). Optional: tests that
    // build this service by hand have none.
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.context.ApplicationEventPublisher events;

    // The time of the turns. Optional for the same reason: without one, the system's.
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private Clock clock;

    // The bots' decks, from the owner's test account. Optional too: without it, BotBrain's.
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private BotService bots;

    private Instant now() {
        return (clock != null ? clock : Clock.systemUTC()).instant();
    }

    public GameService(GameRepository gameRepository,
                       UserRepository userRepository,
                       CardCatalogService catalog,
                       NotificationService notificationService,
                       PresetService presets,
                       RankedService ranked,
                       FriendService friends) {
        this.gameRepository      = gameRepository;
        this.userRepository      = userRepository;
        this.catalog             = catalog;
        this.notificationService = notificationService;
        this.presets             = presets;
        this.ranked              = ranked;
        this.friends             = friends;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // INVITES
    // ─────────────────────────────────────────────────────────────────────────

    /** Invites one player may have waiting for an answer at once. */
    static final int MAX_PENDING_INVITES = 5;
    /** And may send within INVITE_WINDOW, answered or not. */
    static final int MAX_INVITES_PER_WINDOW = 10;
    static final Duration INVITE_WINDOW = Duration.ofMinutes(10);

    /**
     * A friendly match with a friend. The same friend invited again while the first invite waits gets
     * that invite back, with no new notice. Nobody invites themselves or a stranger, has more than
     * MAX_PENDING_INVITES waiting, or sends more than MAX_INVITES_PER_WINDOW in INVITE_WINDOW.
     */
    public GameDTO inviteFriend(Long player1Id, Long friendId) {
        if (player1Id.equals(friendId)) throw new IllegalArgumentException("You cannot invite yourself");
        // Locked: two invites of the same player at once are counted one after the other
        User player1 = userRepository.lockById(player1Id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + player1Id));
        User friend  = findUser(friendId);
        if (!friends.areFriends(player1, friend)) throw new SecurityException("Only friends can be invited");

        List<Game> waiting = gameRepository.findByStatusAndPlayer1Id(Game.GameStatus.PENDING, player1Id);
        Optional<Game> same = waiting.stream()
                .filter(g -> g.getInvitedUser() != null && g.getInvitedUser().getId().equals(friendId))
                .findFirst();
        if (same.isPresent()) return convertToDTO(same.get(), player1Id);
        if (waiting.size() >= MAX_PENDING_INVITES)
            throw new TooManyRequestsException("Too many invites waiting for an answer");
        if (gameRepository.countInvitesSince(player1Id, LocalDateTime.now().minus(INVITE_WINDOW)) >= MAX_INVITES_PER_WINDOW)
            throw new TooManyRequestsException("Too many invites, try again in a few minutes");

        Game game = new Game();
        game.setPlayer1(player1);
        game.setInvitedUser(friend);
        game.setStatus(Game.GameStatus.PENDING);
        game.setGamePhase(Game.GamePhase.START_MENU);
        game.setTurn(Game.Turn.PLAYER1);
        game.setTurnCount(1);
        game.setGameOver(false);
        game.setPlayer1State(emptyPlayerState());
        game.setPlayer2State(emptyPlayerState());

        GameDTO dto = convertToDTO(gameRepository.save(game), null);
        notificationService.notifyUser(friend.getUsername(), "GAME_INVITE",
                java.util.Map.of("gameId", dto.getId(), "fromUser",
                        com.neverlucky.login.dto.UserDTO.from(player1)));
        return dto;
    }

    public GameDTO acceptInvite(Long gameId, Long player2Id) {
        Game game    = findGame(gameId);
        User player2 = findUser(player2Id);

        if (game.getStatus() != Game.GameStatus.PENDING)
            throw new IllegalStateException("Invitation is not pending");
        if (!game.getInvitedUser().getId().equals(player2Id))
            throw new SecurityException("You are not the invited player");

        game.setPlayer2(player2);
        game.setStatus(Game.GameStatus.ACTIVE);
        game.setGamePhase(Game.GamePhase.PASSIVE_SKILLS);

        GameDTO dto = convertToDTO(gameRepository.save(game), player2Id);
        notificationService.notifyUser(game.getPlayer1().getUsername(), "GAME_ACCEPTED",
                java.util.Map.of("gameId", dto.getId(), "fromUser",
                        com.neverlucky.login.dto.UserDTO.from(player2)));
        return dto;
    }

    public GameDTO declineInvite(Long gameId, Long playerId) {
        Game game = findGame(gameId);

        if (game.getStatus() != Game.GameStatus.PENDING)
            throw new IllegalStateException("Invitation is not pending");
        if (!game.getInvitedUser().getId().equals(playerId))
            throw new SecurityException("You are not the invited player");

        game.setStatus(Game.GameStatus.DECLINED);
        GameDTO dto = convertToDTO(gameRepository.save(game), playerId);
        notificationService.notifyUser(game.getPlayer1().getUsername(), "GAME_DECLINED",
                java.util.Map.of("gameId", dto.getId()));
        return dto;
    }

    /** Create a ranked game between two queue-matched players. */
    public GameDTO createQueueGame(Long player1Id, Long player2Id) {
        User player1 = findUser(player1Id);
        User player2 = findUser(player2Id);

        Game game = new Game();
        game.setPlayer1(player1);
        game.setPlayer2(player2);
        game.setRanked(true);
        game.setStatus(Game.GameStatus.ACTIVE);
        game.setGamePhase(Game.GamePhase.PASSIVE_SKILLS);
        game.setTurn(Game.Turn.PLAYER1);
        game.setTurnCount(1);
        game.setGameOver(false);
        game.setPlayer1State(emptyPlayerState());
        game.setPlayer2State(emptyPlayerState());
        game.setTurnStartedAt(now()); // the time to choose a deck runs from here

        return convertToDTO(gameRepository.save(game), null);
    }

    public List<GameDTO> getPendingInvites(Long userId) {
        return gameRepository.findByInvitedUserIdAndStatus(userId, Game.GameStatus.PENDING)
                .stream().map(g -> convertToDTO(g, userId)).collect(Collectors.toList());
    }

    public List<GameDTO> getActiveGamesForUser(Long userId) {
        List<Game> games = new ArrayList<>();
        games.addAll(gameRepository.findByPlayer1IdAndStatus(userId, Game.GameStatus.ACTIVE));
        games.addAll(gameRepository.findByPlayer2IdAndStatus(userId, Game.GameStatus.ACTIVE));
        return games.stream().map(g -> convertToDTO(g, userId)).collect(Collectors.toList());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GAME STATE
    // ─────────────────────────────────────────────────────────────────────────

    public GameDTO getGame(Long gameId) {
        return convertToDTO(findGame(gameId), null);
    }

    @Transactional(readOnly = true)
    public GameSeats getSeats(Long gameId) {
        return gameRepository.findSeats(gameId)
                .orElseThrow(() -> new IllegalArgumentException("Game not found: " + gameId));
    }

    public GameDTO getGameForPlayer(Long gameId, Long viewerId) {
        return convertToDTO(findGame(gameId), viewerId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SETUP PHASES
    // ─────────────────────────────────────────────────────────────────────────

    /** The hero, and the talent tree the player built for them (refused if it breaks the tree's rules). */
    public GameDTO selectHero(Long gameId, String playerKey, Hero hero, List<String> talents, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);
        ps.setHero(hero);
        ps.setTalents(requireValidTalents(hero, talents));

        return finishSetupStep(game, viewerId);
    }

    // Each step follows the rules of a saved setup (PresetService), whatever the client sends: the
    // screens only offer what is legal, and a forged request must not do more (copies above the
    // limit, tokens, the other side's cards, a power twice or a hero's own power).

    public GameDTO selectPassiveSkills(Long gameId, String playerKey,
                                       List<String> skills, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        presets.requireValidPassives(skills);
        ps.setPassiveSkills(new ArrayList<>(skills));

        return finishSetupStep(game, viewerId);
    }

    public GameDTO selectDeck(Long gameId, String playerKey,
                              List<String> cardIds, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        presets.requireValidDeck(cardIds);
        buildDeck(ps, cardIds, game.getTurnCount());

        return finishSetupStep(game, viewerId);
    }

    public GameDTO selectHeroPowers(Long gameId, String playerKey,
                                    List<String> powers, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        presets.requireValidPowers(powers);
        powers.forEach(HeroPower::requireChoosable);
        ps.setHeroPowers(new ArrayList<>(powers));

        return finishSetupStep(game, viewerId);
    }

    /**
     * Confirms the whole setup at once with one of the player's saved presets, which brings its own talent
     * tree. talents: the tree the game from before that sends beside it (one for each hero); null otherwise.
     */
    public GameDTO usePreset(Long gameId, String playerKey, int slot, List<String> talents, Long userId) {
        PresetDTO preset = presets.get(userId, slot);
        // Checked again, all of it: a preset saved under older rules must not bring them into the
        // match. One saved when each hero brought 2 powers: the client opens the setup for the third.
        presets.requireValidPassives(preset.passiveSkills());
        presets.requireValidDeck(preset.deckCards());
        presets.requireValidPowers(preset.heroPowers());
        Game game = findGameInSetup(gameId);
        applyPreset(game, resolveState(game, playerKey), preset, talents == null ? preset.talents() : talents);

        return finishSetupStep(game, userId);
    }

    private void applyPreset(Game game, PlayerState ps, PresetDTO preset, List<String> build) {
        ps.setHero(preset.hero());
        ps.setTalents(requireValidTalents(preset.hero(), build));
        ps.setPassiveSkills(new ArrayList<>(preset.passiveSkills()));
        buildDeck(ps, preset.deckCards(), game.getTurnCount());
        ps.setHeroPowers(new ArrayList<>(preset.heroPowers()));
    }

    private static List<String> requireValidTalents(Hero hero, List<String> talents) {
        List<String> build = talents == null ? List.of() : talents;
        if (!TalentTree.valid(hero, build)) throw new IllegalArgumentException("Invalid talent tree");
        return new ArrayList<>(build);
    }

    public GameDTO chooseTurn(Long gameId, String playerKey, boolean first, Long viewerId) {
        Game game = findGameInSetup(gameId);
        resolveState(game, playerKey).setWantsFirst(first);

        return finishSetupStep(game, viewerId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // IN-GAME ACTIONS
    // ─────────────────────────────────────────────────────────────────────────

    public GameDTO endTurn(Long gameId, String playerKey, Long viewerId) {
        Game game = findGameInPlay(gameId, playerKey);
        playing(game, playerKey);
        passTurn(game, playerKey);
        return publish(game, GameActionDTO.of(Type.END_TURN, playerKey), viewerId);
    }

    /** The other player's turn starts now, with its own time. */
    private void passTurn(Game game, String playerKey) {
        MatchRules.endTurn(game, playerKey);
        game.setTurnStartedAt(now());
    }

    /** Whoever makes a move is still at the table. */
    private void playing(Game game, String playerKey) {
        resolveState(game, playerKey).setIdleTurns(0);
    }

    public GameDTO playCard(Long gameId, String cardId, String playerKey,
                            String targetId, Boolean targetIsHero, Long viewerId) {
        Game game = findGameInPlay(gameId, playerKey);
        MatchRules.playCard(game, playerKey, cardId, targetId, targetIsHero);
        playing(game, playerKey);
        return publish(game, new GameActionDTO(Type.PLAY_CARD, playerKey, cardId, null,
                targetId, targetIsHero, null, null), viewerId);
    }

    /** A unit acts: clerics heal their own side, everyone else attacks the enemy's. */
    public GameDTO attack(Long gameId, String attackerId, String targetId,
                          Boolean targetIsHero, String playerKey, Long viewerId) {
        Game game = findGameInPlay(gameId, playerKey);
        Acted acted = MatchRules.attack(game, playerKey, attackerId, targetId, targetIsHero);
        playing(game, playerKey);
        return publish(game, new GameActionDTO(acted.heals() ? Type.HEAL : Type.ATTACK, playerKey, attackerId, null,
                targetId, targetIsHero, null, acted.amount()), viewerId);
    }

    public GameDTO useHeroPower(Long gameId, String playerKey, String powerId,
                                String targetId, Boolean targetIsHero, String secondTargetId,
                                Long viewerId) {
        Game game = findGameInPlay(gameId, playerKey);
        HeroPower power = heroPower(game, playerKey, powerId, targetId, targetIsHero, secondTargetId);
        playing(game, playerKey);
        return publish(game, new GameActionDTO(Type.HERO_POWER, playerKey, null, powerId,
                targetId, targetIsHero, secondTargetId, power.needsTarget() ? power.amount() : null), viewerId);
    }

    /** Possible at any moment, the opponent's turn and the setup included. */
    public GameDTO surrender(Long gameId, String playerKey, Long viewerId) {
        Game game = findGameForUpdate(gameId);
        if (game.getStatus() != Game.GameStatus.ACTIVE)
            throw new IllegalStateException("The game is not in progress");
        finish(game, "player1".equals(playerKey) ? "player2" : "player1");
        return publish(game, GameActionDTO.of(Type.SURRENDER, playerKey), viewerId);
    }

    /**
     * Ends a ranked match whose opponent stopped playing, with the victory for the one who is
     * waiting. Otherwise it would be enough to close the page so as not to lose points.
     */
    public GameDTO claimVictory(Long gameId, String playerKey, Long viewerId) {
        Game game = findGameForUpdate(gameId);
        String opponentKey = "player1".equals(playerKey) ? "player2" : "player1";
        if (!Boolean.TRUE.equals(game.getRanked()) || game.getStatus() != Game.GameStatus.ACTIVE)
            throw new IllegalStateException("Only a ranked game in progress can be claimed");
        if (!isWaitingFor(game, opponentKey))
            throw new IllegalStateException("The game is not waiting for the opponent");
        if (game.getUpdatedAt().plus(MAX_INACTIVITY).isAfter(LocalDateTime.now()))
            throw new IllegalStateException("The opponent still has time to play");
        finish(game, playerKey);
        return publish(game, GameActionDTO.of(Type.SURRENDER, opponentKey), viewerId);
    }

    /** Whether only that player can make the game go on. */
    private boolean isWaitingFor(Game game, String playerKey) {
        if (game.getGamePhase() == Game.GamePhase.PLAYING)
            return game.getTurn().name().equalsIgnoreCase(playerKey);
        return !completed(resolveState(game, playerKey), game.getGamePhase())
                && completed(opposingState(game, playerKey), game.getGamePhase());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // TURN TIME
    // ─────────────────────────────────────────────────────────────────────────

    /** Matches whose turn has run out of time. */
    @Transactional(readOnly = true)
    public List<Long> overdueTurns() {
        return gameRepository.findTurnsStartedBefore(Game.GameStatus.ACTIVE, Game.GamePhase.PLAYING,
                now().minus(TURN_TIME).minus(TURN_GRACE));
    }

    /**
     * Passes the turn of whoever let the time run out, or ends the match against them when it is
     * the MAX_IDLE_TURNS-th in a row. Returns whether it did anything.
     */
    public boolean timeOutTurn(Long gameId) {
        Game game = findGameForUpdate(gameId);
        if (game.getStatus() != Game.GameStatus.ACTIVE || game.getGamePhase() != Game.GamePhase.PLAYING
                || Boolean.TRUE.equals(game.getGameOver()) || game.getTurnStartedAt() == null
                || now().isBefore(game.getTurnStartedAt().plus(TURN_TIME).plus(TURN_GRACE)))
            return false;

        String playerKey = turnKey(game);
        PlayerState idle = resolveState(game, playerKey);
        idle.setIdleTurns(idle.getIdleTurns() + 1);
        if (idle.getIdleTurns() >= MAX_IDLE_TURNS) {
            finish(game, otherKey(playerKey));
            publish(game, GameActionDTO.of(Type.SURRENDER, playerKey), null);
        } else {
            passTurn(game, playerKey);
            publish(game, GameActionDTO.timedOut(playerKey), null);
        }
        return true;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // THE TIME TO CHOOSE A DECK (ranked)
    // ─────────────────────────────────────────────────────────────────────────

    /** The ranked matches whose time to choose a deck ran out. */
    @Transactional(readOnly = true)
    public List<Long> overdueDeckChoices() {
        return gameRepository.findDeckChoicesStartedBefore(now().minus(DECK_CHOICE_TIME).minus(TURN_GRACE));
    }

    /**
     * Time is up: whoever has not chosen a deck plays with the first saved one that is ready, and with
     * its talent tree. Somebody with no ready deck left (deleted after entering the
     * queue) gets a basic one, so the match always goes on; if they are gone, their turns run out
     * (MAX_IDLE_TURNS). Returns whether the time was up.
     */
    public boolean timeOutDeckChoice(Long gameId) {
        Game game = findGameForUpdate(gameId);
        if (game.getStatus() != Game.GameStatus.ACTIVE || Boolean.TRUE.equals(game.getGameOver())
                || !Boolean.TRUE.equals(game.getRanked()) || !DECK_STEPS.contains(game.getGamePhase())
                || game.getTurnStartedAt() == null
                || now().isBefore(game.getTurnStartedAt().plus(DECK_CHOICE_TIME).plus(TURN_GRACE)))
            return false;
        game.setTurnStartedAt(null);
        boolean applied = false;
        for (String key : List.of("player1", "player2")) {
            User user = seat(game, key);
            PlayerState ps = resolveState(game, key);
            if (user.isBot() || (skillsDone(ps) && deckDone(ps) && powersDone(ps))) continue;
            Optional<PresetDTO> ready = presets.firstReady(user.getId());
            if (ready.isPresent()) {
                applyPreset(game, ps, ready.get(), ready.get().talents());
            } else {
                applyBasicSetup(game, ps);
            }
            applied = true;
        }
        if (applied) finishSetupStep(game, null);
        return true;
    }

    /** Fills only the steps still missing, with a setup the bots of the queue use, for the hero already chosen. */
    private void applyBasicSetup(Game game, PlayerState ps) {
        BotBrain.Setup basic = BotBrain.setup(ps.getHero() == null ? Hero.WARRIOR : ps.getHero(),
                BotBrain.Style.of(game.getId()));
        for (Game.GamePhase phase : SETUP_STEPS) {
            if (DECK_STEPS.contains(phase) && !completed(ps, phase)) botChooses(game, ps, phase, basic);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // THE TIME TO SAY WHO BEGINS (ranked), AND MATCHES WITH NO CLOCK
    // ─────────────────────────────────────────────────────────────────────────

    /** The ranked matches whose time to say who begins ran out. */
    @Transactional(readOnly = true)
    public List<Long> overdueTurnChoices() {
        return gameRepository.findTurnsStartedBefore(Game.GameStatus.ACTIVE, Game.GamePhase.TURN_CHOICE,
                now().minus(TURN_CHOICE_TIME).minus(TURN_GRACE));
    }

    /**
     * Time is up: whoever did not answer gets the side the other one did not ask for, so who answered
     * keeps their wish; if neither did, it is drawn. Returns whether the time was up.
     */
    public boolean timeOutTurnChoice(Long gameId) {
        Game game = findGameForUpdate(gameId);
        if (game.getStatus() != Game.GameStatus.ACTIVE || Boolean.TRUE.equals(game.getGameOver())
                || !Boolean.TRUE.equals(game.getRanked()) || game.getGamePhase() != Game.GamePhase.TURN_CHOICE
                || game.getTurnStartedAt() == null
                || now().isBefore(game.getTurnStartedAt().plus(TURN_CHOICE_TIME).plus(TURN_GRACE)))
            return false;
        PlayerState p1 = game.getPlayer1State(), p2 = game.getPlayer2State();
        if (p1.getWantsFirst() == null && p2.getWantsFirst() == null)
            p1.setWantsFirst(ThreadLocalRandom.current().nextBoolean());
        if (p1.getWantsFirst() == null) p1.setWantsFirst(!p2.getWantsFirst());
        if (p2.getWantsFirst() == null) p2.setWantsFirst(!p1.getWantsFirst());
        finishSetupStep(game, null);
        return true;
    }

    /**
     * Ranked matches in progress with no time running: they could stay open for ever, and the queue
     * takes their players back to them. From before the clocks existed, or a setup step left unfinished.
     */
    @Transactional(readOnly = true)
    public List<Long> rankedWithoutClock() {
        return gameRepository.findRankedWithoutClock();
    }

    /** Starts the time of the step such a match is at. Returns whether it needed one. */
    public boolean startClock(Long gameId) {
        Game game = findGameForUpdate(gameId);
        if (game.getStatus() != Game.GameStatus.ACTIVE || Boolean.TRUE.equals(game.getGameOver())
                || !Boolean.TRUE.equals(game.getRanked()) || game.getTurnStartedAt() != null)
            return false;
        game.setTurnStartedAt(now());
        publish(game, null, null);
        return true;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // BOTS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * The matches where a bot has something to do now, as botStep decides it: its turn after
     * BOT_FIRST_MOVE and BOT_BETWEEN_MOVES, its hero once the other player has theirs, its next
     * steps of the setup after BOT_SETUP_STEP, or the
     * victory over a ranked opponent who left the setup, after MAX_INACTIVITY. The others are not
     * loaded nor held, the human's whole turn included.
     */
    @Transactional(readOnly = true)
    public List<Long> botMovesDue() {
        LocalDateTime clockNow = LocalDateTime.now();
        return gameRepository.findBotMovesDue(now().minus(BOT_FIRST_MOVE), clockNow.minus(BOT_BETWEEN_MOVES),
                clockNow.minus(BOT_SETUP_STEP), clockNow.minus(MAX_INACTIVITY),
                PresetService.PASSIVES, PresetService.DECK_MIN, PresetService.POWERS);
    }

    /**
     * What the bot of that match does now, if anything: its whole setup at once, or one move of its
     * turn (BotBrain chooses it). Returns whether it did something.
     *
     * @param paced wait between moves as a person would (false only in tests)
     */
    public boolean botStep(Long gameId, boolean paced) {
        Game game = findGameForUpdate(gameId);
        String botKey = botKeyOf(game);
        if (botKey == null || game.getStatus() != Game.GameStatus.ACTIVE || Boolean.TRUE.equals(game.getGameOver()))
            return false;

        if (game.getGamePhase() != Game.GamePhase.PLAYING) {
            PlayerState bot = resolveState(game, botKey);
            if (bot.getWantsFirst() == null) {
                // One step of the setup at a time, like a person on the setup screens: only the
                // step the match is at, after a moment, and under the rules of a saved setup.
                // The hero waits for the other player's, so that it is never the same one.
                String botName = seat(game, botKey).getUsername();
                PlayerState human = resolveState(game, otherKey(botKey));
                Hero rival = skillsDone(human) && human.getHero() == null ? Hero.WARRIOR : human.getHero();
                BotBrain.Setup setup = bots != null ? bots.setupFor(botName, game.getId(), rival)
                        : BotBrain.setup(BotService.heroOf(botName, game.getId(), rival), BotBrain.Style.of(game.getId()));
                boolean did = false;
                for (Game.GamePhase phase : SETUP_STEPS) {
                    if (completed(bot, phase)) continue;
                    boolean ready = phase == Game.GamePhase.PASSIVE_SKILLS ? skillsDone(human) : botMaySetUp(game);
                    if (paced && (phase != game.getGamePhase() || !ready)) break;
                    botChooses(game, bot, phase, setup);
                    did = true;
                    if (paced) break;
                }
                if (did) finishSetupStep(game, null);
                return did;
            }
            // Left during the setup: the bot takes the victory, as a person would (claimVictory)
            String humanKey = otherKey(botKey);
            if (Boolean.TRUE.equals(game.getRanked()) && isWaitingFor(game, humanKey)
                    && game.getUpdatedAt().plus(MAX_INACTIVITY).isBefore(LocalDateTime.now())) {
                finish(game, botKey);
                publish(game, GameActionDTO.of(Type.SURRENDER, humanKey), null);
                return true;
            }
            return false;
        }

        if (!botKey.equals(turnKey(game)) || (paced && !botMayMove(game))) return false;

        BotBrain.Move move = BotBrain.next(game, botKey);
        GameActionDTO action;
        if (move instanceof BotBrain.Play p) {
            MatchRules.playCard(game, botKey, p.cardId(), p.targetId(), p.targetIsHero());
            action = new GameActionDTO(Type.PLAY_CARD, botKey, p.cardId(), null, p.targetId(), p.targetIsHero(), null, null);
        } else if (move instanceof BotBrain.Strike s) {
            Acted acted = MatchRules.attack(game, botKey, s.attackerId(), s.targetId(), s.targetIsHero());
            action = new GameActionDTO(acted.heals() ? Type.HEAL : Type.ATTACK, botKey, s.attackerId(), null,
                    s.targetId(), s.targetIsHero(), null, acted.amount());
        } else if (move instanceof BotBrain.Power p) {
            HeroPower power = heroPower(game, botKey, p.powerId(), p.targetId(), p.targetIsHero(), p.secondTargetId());
            action = new GameActionDTO(Type.HERO_POWER, botKey, null, p.powerId(), p.targetId(), p.targetIsHero(),
                    p.secondTargetId(), power.needsTarget() ? power.amount() : null);
        } else {
            passTurn(game, botKey);
            action = GameActionDTO.of(Type.END_TURN, botKey);
        }
        playing(game, botKey);
        publish(game, action, null);
        return true;
    }

    private static final List<Game.GamePhase> SETUP_STEPS = List.of(Game.GamePhase.PASSIVE_SKILLS,
            Game.GamePhase.SETUP, Game.GamePhase.HERO_POWER_OPTIONS, Game.GamePhase.TURN_CHOICE);

    /** The bot's choice for that step of the setup, checked as a player's saved setup is. */
    private void botChooses(Game game, PlayerState bot, Game.GamePhase phase, BotBrain.Setup setup) {
        switch (phase) {
            case PASSIVE_SKILLS -> {
                presets.requireValidPassives(setup.passives());
                bot.setHero(setup.hero());
                bot.setTalents(new ArrayList<>(setup.talents()));
                bot.setPassiveSkills(new ArrayList<>(setup.passives()));
            }
            case SETUP -> {
                presets.requireValidDeck(setup.deck());
                buildDeck(bot, setup.deck(), game.getTurnCount());
            }
            case HERO_POWER_OPTIONS -> {
                presets.requireValidPowers(setup.powers());
                setup.powers().forEach(HeroPower::requireChoosable);
                bot.setHeroPowers(new ArrayList<>(setup.powers()));
            }
            case TURN_CHOICE -> bot.setWantsFirst(setup.wantsFirst());
            default -> { }
        }
    }

    /** Whether the bot has spent on this setup step about the time a person would. */
    private boolean botMaySetUp(Game game) {
        return game.getUpdatedAt() == null || !LocalDateTime.now().isBefore(game.getUpdatedAt().plus(BOT_SETUP_STEP));
    }

    /** Whether the other player has had the time to see the turn start and the bot's last move. */
    private boolean botMayMove(Game game) {
        Instant started = game.getTurnStartedAt();
        if (started != null && now().isBefore(started.plus(BOT_FIRST_MOVE))) return false;
        return game.getUpdatedAt() == null || !LocalDateTime.now().isBefore(game.getUpdatedAt().plus(BOT_BETWEEN_MOVES));
    }

    private static String botKeyOf(Game game) {
        if (game.getPlayer1() != null && game.getPlayer1().isBot()) return "player1";
        if (game.getPlayer2() != null && game.getPlayer2().isBot()) return "player2";
        return null;
    }

    private static User seat(Game game, String playerKey) {
        return "player1".equals(playerKey) ? game.getPlayer1() : game.getPlayer2();
    }

    private static String turnKey(Game game) {
        return game.getTurn() == Game.Turn.PLAYER1 ? "player1" : "player2";
    }

    private static String otherKey(String playerKey) {
        return "player1".equals(playerKey) ? "player2" : "player1";
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — END OF THE MATCH
    // ─────────────────────────────────────────────────────────────────────────

    private void checkGameOver(Game game) {
        if (game.getPlayer1State().getHp() <= 0)      finish(game, "player2");
        else if (game.getPlayer2State().getHp() <= 0) finish(game, "player1");
    }

    private void finish(Game game, String winner) {
        game.setGameOver(true);
        game.setWinner(winner);
        game.setStatus(Game.GameStatus.FINISHED);
        ranked.settle(game);
        if (events != null && game.getPlayer1() != null && game.getPlayer2() != null) {
            // A bot earns no season xp: it goes as nobody
            Long player1 = game.getPlayer1().isBot() ? null : game.getPlayer1().getId();
            Long player2 = game.getPlayer2().isBot() ? null : game.getPlayer2().getId();
            Long winnerId = "player1".equals(winner) ? player1 : "player2".equals(winner) ? player2 : null;
            events.publishEvent(new com.neverlucky.login.season.SeasonService.MatchFinished(
                    game.getId(), player1, player2, winnerId));
        }
    }


    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — SETUP
    // ─────────────────────────────────────────────────────────────────────────

    private void buildDeck(PlayerState ps, List<String> cardIds, int turn) {
        ps.getDeck().clear();
        for (String cid : cardIds)
            ps.getDeck().add(catalog.buildCard(cid, turn));
    }

    /**
     * Moves the game past every phase both players have completed and tells them about it.
     * A preset completes all phases at once, so a single confirmation may skip several.
     */
    private GameDTO finishSetupStep(Game game, Long viewerId) {
        if (completedPhase(game, Game.GamePhase.PASSIVE_SKILLS))
            game.setGamePhase(Game.GamePhase.SETUP);
        if (completedPhase(game, Game.GamePhase.SETUP))
            game.setGamePhase(Game.GamePhase.HERO_POWER_OPTIONS);
        if (completedPhase(game, Game.GamePhase.HERO_POWER_OPTIONS)) {
            game.setGamePhase(Game.GamePhase.TURN_CHOICE);
            // Both decks are chosen: in a ranked match the time to say who begins runs from here
            game.setTurnStartedAt(Boolean.TRUE.equals(game.getRanked()) ? now() : null);
        }
        if (completedPhase(game, Game.GamePhase.TURN_CHOICE)) {
            decideWhoStarts(game);
            drawInitialHands(game);
            game.setGamePhase(Game.GamePhase.PLAYING);
            game.setTurnStartedAt(now());
        }

        return publish(game, null, viewerId);
    }

    private boolean completedPhase(Game game, Game.GamePhase phase) {
        return game.getGamePhase() == phase && bothCompleted(game, phase);
    }

    private boolean bothCompleted(Game game, Game.GamePhase phase) {
        return completed(game.getPlayer1State(), phase) && completed(game.getPlayer2State(), phase);
    }

    /** GameRepository.findBotMovesDue asks the same of the database: change both together. */
    private boolean completed(PlayerState ps, Game.GamePhase phase) {
        return switch (phase) {
            case PASSIVE_SKILLS     -> skillsDone(ps);
            case SETUP              -> deckDone(ps);
            case HERO_POWER_OPTIONS -> powersDone(ps);
            case TURN_CHOICE        -> ps.getWantsFirst() != null;
            default -> false;
        };
    }

    private boolean skillsDone(PlayerState ps) { return ps != null && ps.getPassiveSkills() != null && ps.getPassiveSkills().size() >= PresetService.PASSIVES; }
    private boolean deckDone(PlayerState ps)   { return ps != null && ps.getDeck() != null && ps.getDeck().size() >= PresetService.DECK_MIN; }
    private boolean powersDone(PlayerState ps) { return ps != null && ps.getHeroPowers() != null && ps.getHeroPowers().size() >= PresetService.POWERS; }

    /** Both get what they want; if they want the same, the one with the higher die does. */
    private void decideWhoStarts(Game game) {
        PlayerState p1 = game.getPlayer1State(), p2 = game.getPlayer2State();
        boolean p1First = p1.getWantsFirst();

        if (p1.getWantsFirst().equals(p2.getWantsFirst())) {
            do {
                p1.setDiceRoll(rollDie());
                p2.setDiceRoll(rollDie());
            } while (p1.getDiceRoll().equals(p2.getDiceRoll()));
            boolean p1Wins = p1.getDiceRoll() > p2.getDiceRoll();
            p1First = p1Wins == p1.getWantsFirst();
        }

        game.setFirstTurn(p1First ? Game.Turn.PLAYER1 : Game.Turn.PLAYER2);
        game.setTurn(game.getFirstTurn());
    }

    private int rollDie() { return ThreadLocalRandom.current().nextInt(1, 7); }

    private void drawInitialHands(Game game) {
        drawInitialHand(game.getPlayer1State(), game.getFirstTurn() == Game.Turn.PLAYER1, game);
        drawInitialHand(game.getPlayer2State(), game.getFirstTurn() == Game.Turn.PLAYER2, game);
    }

    private void drawInitialHand(PlayerState ps, boolean playsFirst, Game game) {
        applyStartingPassives(ps);
        applyStartingTalents(ps);
        int cards = INITIAL_HAND;
        if (hasPassive(ps, "passive_card_draw", "passive_card_draw_p2")) cards += PASSIVE_CARDS;
        cards += MatchRules.talent(ps, TalentTree.Kind.OPENING_CARDS);
        if (!playsFirst) cards++; // compensation for going second
        draw(ps, cards, game);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — NOTIFICATIONS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Last step of every change to a game: saves it, shows it to the players and returns it as
     * seen by the one who made the change.
     *
     * @param action the move that was made, or null during the setup
     * @param viewerId who made the change (they get it in the answer to their request), or null
     *                 for a change nobody asked for: a turn that ran out, a bot's move
     */
    private GameDTO publish(Game game, GameActionDTO action, Long viewerId) {
        if (action != null && !Boolean.TRUE.equals(game.getGameOver())) checkGameOver(game);
        game.setRevision(game.getRevision() + 1);
        Game saved = gameRepository.save(game);
        notifyPlayer(saved, saved.getPlayer1(), action, viewerId);
        notifyPlayer(saved, saved.getPlayer2(), action, viewerId);
        return viewAfter(saved, action, viewerId);
    }

    /**
     * Push the updated game state to a participating player via WebSocket, once it is really
     * stored: a screen must never show a state that the database ended up refusing. Not to the
     * one who made the change, who has it in the answer, nor to a bot, which has no screen.
     */
    private void notifyPlayer(Game game, User player, GameActionDTO action, Long viewerId) {
        if (player == null || player.isBot() || player.getId().equals(viewerId)) return;
        String username = player.getUsername();
        GameDTO view = viewAfter(game, action, player.getId());
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                notificationService.notifyUser(username, "GAME_STATE_UPDATE", view);
            }
        });
    }

    private GameDTO viewAfter(Game game, GameActionDTO action, Long viewerId) {
        GameDTO dto = convertToDTO(game, viewerId);
        dto.setLastAction(action);
        return dto;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — ENTITIES
    // ─────────────────────────────────────────────────────────────────────────

    private Game findGame(Long id) {
        return gameRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Game not found: " + id));
    }

    private Game findGameForUpdate(Long id) {
        return gameRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Game not found: " + id));
    }

    /**
     * A late or repeated confirmation must not touch a match that has started or that someone left,
     * nor an invite that was never accepted (an old one has no states left, MatchCleanup).
     */
    private Game findGameInSetup(Long id) {
        Game game = findGameForUpdate(id);
        if (game.getStatus() != Game.GameStatus.ACTIVE || game.getGamePhase() == Game.GamePhase.PLAYING
                || Boolean.TRUE.equals(game.getGameOver()))
            throw new IllegalStateException("The setup of this game is over");
        return game;
    }

    /** The game, held until the end of the transaction, if the player can make a move now. */
    private Game findGameInPlay(Long id, String playerKey) {
        Game game = findGameForUpdate(id);
        if (game.getGamePhase() != Game.GamePhase.PLAYING || Boolean.TRUE.equals(game.getGameOver()))
            throw new IllegalStateException("The game is not in progress");
        validateTurn(game, playerKey);
        return game;
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
    }

    private PlayerState emptyPlayerState() {
        PlayerState ps = new PlayerState();
        ps.setHp(STARTING_HP);
        ps.setMana(1);
        ps.setMaxMana(1);
        ps.setArmor(0);
        ps.setUsedHeroPowers(new ArrayList<>());
        ps.setHand(new ArrayList<>());
        ps.setDeck(new ArrayList<>());
        ps.setMeleeField(new ArrayList<>());
        ps.setRangedField(new ArrayList<>());
        ps.setGraveyard(new ArrayList<>());
        ps.setHeroPowers(new ArrayList<>());
        ps.setPassiveSkills(new ArrayList<>());
        ps.setTalents(new ArrayList<>());
        return ps;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DTO CONVERSION
    // ─────────────────────────────────────────────────────────────────────────

    private GameDTO convertToDTO(Game game, Long viewerId) {
        GameDTO dto = new GameDTO();
        dto.setId(game.getId());
        dto.setRevision(game.getRevision());
        dto.setGamePhase(game.getGamePhase());
        dto.setTurn(game.getTurn());
        dto.setFirstTurn(game.getFirstTurn());
        dto.setTurnCount(game.getTurnCount());
        dto.setGameOver(game.getGameOver());
        dto.setWinner(game.getWinner());
        dto.setRanked(game.getRanked());
        dto.setPlayer1RankChange(game.getPlayer1RankChange());
        dto.setPlayer2RankChange(game.getPlayer2RankChange());
        // The turn of the match or, in a ranked one before it, the time left to choose a deck or who begins
        Duration time = game.getTurnStartedAt() == null ? TURN_TIME
                : DECK_STEPS.contains(game.getGamePhase()) ? DECK_CHOICE_TIME
                : game.getGamePhase() == Game.GamePhase.TURN_CHOICE ? TURN_CHOICE_TIME
                : TURN_TIME;
        if (!Boolean.TRUE.equals(game.getGameOver()) && game.getTurnStartedAt() != null)
            dto.setTurnEndsAt(game.getTurnStartedAt().plus(time).toEpochMilli());
        dto.setTurnSeconds((int) time.toSeconds());
        dto.setServerTime(now().toEpochMilli());

        if (game.getPlayer1() != null) {
            dto.setPlayer1Id(game.getPlayer1().getId());
            dto.setPlayer1Username(game.getPlayer1().getPublicName());
        }
        if (game.getPlayer2() != null) {
            dto.setPlayer2Id(game.getPlayer2().getId());
            dto.setPlayer2Username(game.getPlayer2().getPublicName());
        }
        if (game.getInvitedUser() != null) {
            dto.setInvitedUserId(game.getInvitedUser().getId());
            dto.setInvitedUsername(game.getInvitedUser().getPublicName());
        }

        boolean viewerIsP1 = viewerId != null && game.getPlayer1() != null
                && viewerId.equals(game.getPlayer1().getId());
        boolean viewerIsP2 = viewerId != null && game.getPlayer2() != null
                && viewerId.equals(game.getPlayer2().getId());

        if (game.getPlayer1State() != null)
            dto.setPlayer1State(toPlayerStateDTO(game.getPlayer1State(), viewerIsP1 || viewerId == null, viewerIsP1));
        if (game.getPlayer2State() != null)
            dto.setPlayer2State(toPlayerStateDTO(game.getPlayer2State(), viewerIsP2 || viewerId == null, viewerIsP2));

        dto.setPlayer1PassiveSkillsComplete(skillsDone(game.getPlayer1State()));
        dto.setPlayer2PassiveSkillsComplete(skillsDone(game.getPlayer2State()));
        dto.setPlayer1DeckComplete(deckDone(game.getPlayer1State()));
        dto.setPlayer2DeckComplete(deckDone(game.getPlayer2State()));
        dto.setPlayer1HeroPowersComplete(powersDone(game.getPlayer1State()));
        dto.setPlayer2HeroPowersComplete(powersDone(game.getPlayer2State()));

        return dto;
    }

    private PlayerStateDTO toPlayerStateDTO(PlayerState ps, boolean includePrivate, boolean owner) {
        PlayerStateDTO dto = new PlayerStateDTO();
        if (owner) dto.setNextDraws(ps.getDeck().stream().map(Card::getCardId).toList());
        dto.setId(ps.getId());
        dto.setHp(ps.getHp());
        dto.setMana(ps.getMana());
        dto.setMaxMana(ps.getMaxMana());
        dto.setArmor(ps.getArmor());
        dto.setUsedHeroPowers(ps.getUsedHeroPowers());
        dto.setHeroPowers(ps.getHeroPowers());
        dto.setHero(ps.getHero());
        dto.setPassiveSkills(ps.getPassiveSkills());
        dto.setTalents(ps.getTalents());
        dto.setDiceRoll(ps.getDiceRoll());
        dto.setMeleeField(toCardDTOs(ps.getMeleeField()));
        dto.setRangedField(toCardDTOs(ps.getRangedField()));
        dto.setGraveyardSize(ps.getGraveyard() != null ? ps.getGraveyard().size() : 0);

        if (includePrivate) {
            dto.setWantsFirst(ps.getWantsFirst());
            dto.setHand(toCardDTOs(ps.getHand()));
            dto.setDeckSize(ps.getDeck().size());
            dto.setDeck(List.of());
        } else {
            dto.setHand(List.of());
            dto.setHandSize(ps.getHand().size());
            dto.setDeckSize(ps.getDeck().size());
            dto.setDeck(List.of());
        }
        return dto;
    }

    private List<CardDTO> toCardDTOs(List<Card> cards) {
        return cards.stream().map(this::toCardDTO).collect(Collectors.toList());
    }

    private CardDTO toCardDTO(Card c) {
        CardDTO dto = new CardDTO();
        dto.setId(c.getId());
        dto.setCardId(c.getCardId());
        dto.setName(c.getName());
        dto.setMana(c.getMana());
        dto.setAttack(c.getAttack());
        dto.setDefense(c.getDefense());
        dto.setHealValue(c.getHealValue());
        dto.setImage(c.getImage());
        dto.setRarity(c.getRarity());
        dto.setUnitType(c.getUnitType().toString());
        dto.setEffects(c.getEffects());
        dto.setUniqueId(c.getUniqueId());
        dto.setCanAttack(c.getCanAttack());
        dto.setImmuneFirstTurn(c.getImmuneFirstTurn());
        dto.setTurnPlayed(c.getTurnPlayed());
        dto.setCurrentTurn(c.getCurrentTurn());
        return dto;
    }
}
