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

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Service
@Transactional
public class GameService {

    static final int INITIAL_HAND   = 4;
    static final int MAX_LANE_SIZE  = 7;
    static final int MAX_ARMOR      = 30;
    static final int MAX_LIFESTEAL_HP   = 45;
    // What an effect without a number does (old cards); the others say it: BATTLECRY_DRAW_2
    static final int BATTLECRY_DAMAGE   = 1;
    static final int BATTLECRY_HEAL     = 3;
    static final int BATTLECRY_DRAW     = 1;
    static final int BATTLECRY_BUFF     = 1;
    static final int DEATHRATTLE_DAMAGE = 2;
    // The passives — mirror PASSIVE in frontend/src/utils/constants.js
    static final int HERO_BONUS         = 1;  // what the hero's passive adds (see heroPassive)
    static final int PASSIVE_VIGOR      = 1;  // defense of each unit
    static final int PASSIVE_FURY       = 1;  // attack of each unit
    static final int PASSIVE_PRECISION  = 2;  // attack of each ranged unit
    static final int PASSIVE_CARDS      = 2;  // more cards in the opening hand
    static final int PASSIVE_ARMOR      = 10;
    static final int PASSIVE_LIFE       = 12;
    static final int PASSIVE_CHEAPER_FROM = 4; // units of this cost or more cost 1 less
    /** In a ranked match, how long somebody can take before the other may claim the victory. */
    static final Duration MAX_INACTIVITY = Duration.ofMinutes(2);

    private final GameRepository gameRepository;
    private final UserRepository userRepository;
    private final CardCatalogService catalog;
    private final NotificationService notificationService;
    private final PresetService presets;
    private final RankedService ranked;

    // Tells the season pass that an online match ended (after it is saved). Optional: tests that
    // build this service by hand have none.
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.context.ApplicationEventPublisher events;

    public GameService(GameRepository gameRepository,
                       UserRepository userRepository,
                       CardCatalogService catalog,
                       NotificationService notificationService,
                       PresetService presets,
                       RankedService ranked) {
        this.gameRepository      = gameRepository;
        this.userRepository      = userRepository;
        this.catalog             = catalog;
        this.notificationService = notificationService;
        this.presets             = presets;
        this.ranked              = ranked;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // INVITES
    // ─────────────────────────────────────────────────────────────────────────

    public GameDTO inviteFriend(Long player1Id, Long friendId) {
        User player1 = findUser(player1Id);
        User friend  = findUser(friendId);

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

    public GameDTO selectHero(Long gameId, String playerKey, Hero hero, Long viewerId) {
        Game game = findGameInSetup(gameId);
        resolveState(game, playerKey).setHero(hero);

        return finishSetupStep(game, viewerId);
    }

    public GameDTO selectPassiveSkills(Long gameId, String playerKey,
                                       List<String> skills, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        if (skills == null || skills.size() < 3)
            throw new IllegalArgumentException("Select exactly 3 passive skills");

        ps.setPassiveSkills(new ArrayList<>(skills.subList(0, Math.min(3, skills.size()))));

        return finishSetupStep(game, viewerId);
    }

    public GameDTO selectDeck(Long gameId, String playerKey,
                              List<String> cardIds, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        if (cardIds == null || cardIds.size() < PresetService.DECK_MIN || cardIds.size() > PresetService.DECK_MAX)
            throw new IllegalArgumentException("Deck must have from " + PresetService.DECK_MIN
                    + " to " + PresetService.DECK_MAX + " cards");

        for (String cid : cardIds)
            if (!catalog.exists(cid)) throw new IllegalArgumentException("Unknown card: " + cid);

        buildDeck(ps, cardIds, game.getTurnCount());

        return finishSetupStep(game, viewerId);
    }

    public GameDTO selectHeroPowers(Long gameId, String playerKey,
                                    List<String> powers, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        if (powers == null || powers.size() < 2)
            throw new IllegalArgumentException("Select at least 2 hero powers");
        powers.forEach(HeroPower::requireChoosable);

        ps.setHeroPowers(new ArrayList<>(powers.subList(0, Math.min(2, powers.size()))));

        return finishSetupStep(game, viewerId);
    }

    /** Confirms the whole setup at once with one of the player's saved presets. */
    public GameDTO usePreset(Long gameId, String playerKey, int slot, Long userId) {
        PresetDTO preset = presets.get(userId, slot);
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        ps.setHero(preset.hero());
        ps.setPassiveSkills(new ArrayList<>(preset.passiveSkills()));
        buildDeck(ps, preset.deckCards(), game.getTurnCount());
        ps.setHeroPowers(new ArrayList<>(preset.heroPowers()));

        return finishSetupStep(game, userId);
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

        game.setTurn(game.getTurn() == Game.Turn.PLAYER1 ? Game.Turn.PLAYER2 : Game.Turn.PLAYER1);
        if (game.getTurn() == game.getFirstTurn()) game.setTurnCount(game.getTurnCount() + 1);

        PlayerState next = opposingState(game, playerKey);
        int newMax = Math.min(10, next.getMaxMana() + 1);
        next.setMaxMana(newMax);
        next.setMana(newMax);
        next.setUsedHeroPowers(new ArrayList<>());

        draw(next, 1, game);

        int currentTurn = game.getTurnCount();
        for (Card c : field(next)) {
            c.setCanAttack(true);
            c.setCurrentTurn(currentTurn);
            c.setImmuneFirstTurn(false); // it lasted through the opponent's turn
        }

        return publish(game, GameActionDTO.of(Type.END_TURN, playerKey), viewerId);
    }

    public GameDTO playCard(Long gameId, String cardId, String playerKey,
                            String targetId, Boolean targetIsHero, Long viewerId) {
        Game game = findGameInPlay(gameId, playerKey);

        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);

        Card card = ps.getHand().stream()
                .filter(c -> c.getUniqueId().equals(cardId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Card not found in hand"));

        // Apply mana-cost passive: the expensive ones cost 1 less
        int effectiveMana = card.getMana();
        if (hasPassive(ps, "passive_cheaper_minions", "passive_cheaper_minions_p2")
                && effectiveMana >= PASSIVE_CHEAPER_FROM)
            effectiveMana--;

        List<Card> targetLane = card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField();
        if (targetLane.size() >= MAX_LANE_SIZE)
            throw new IllegalStateException("Lane is full (max " + MAX_LANE_SIZE + " cards)");

        spendMana(ps, effectiveMana);

        // Apply per-card passive boosts before placing
        applyPassivesToCard(card, ps.getPassiveSkills());
        heroPassive(card, ps.getHero());

        int currentTurn = game.getTurnCount();
        card.setTurnPlayed(currentTurn);
        card.setCurrentTurn(currentTurn);
        card.setCanAttack(card.hasCharge());
        card.setImmuneFirstTurn(card.hasImmunity());

        ps.getHand().remove(card);
        place(card, targetLane, game);

        applyBattlecry(card, ps, opp, game, targetId, targetIsHero);

        return publish(game, new GameActionDTO(Type.PLAY_CARD, playerKey, cardId, null,
                targetId, targetIsHero, null, null), viewerId);
    }

    /** A unit acts: clerics heal their own side, everyone else attacks the enemy's. */
    public GameDTO attack(Long gameId, String attackerId, String targetId,
                          Boolean targetIsHero, String playerKey, Long viewerId) {
        Game game = findGameInPlay(gameId, playerKey);

        PlayerState atk = resolveState(game, playerKey);
        PlayerState def = opposingState(game, playerKey);

        Card attacker = findInField(atk, attackerId);
        if (attacker == null)
            throw new IllegalArgumentException("Attacker not found in your field");
        if (!Boolean.TRUE.equals(attacker.getCanAttack()))
            throw new IllegalStateException("Card cannot attack this turn");
        requireTarget(targetId, targetIsHero);

        boolean heals  = attacker.getUnitType() == Card.UnitType.CLERIC;
        boolean atHero = Boolean.TRUE.equals(targetIsHero);
        int amount = heals ? attacker.getHealValue() : attacker.getAttack();

        if (heals) {
            applyHeal(atk, targetId, targetIsHero, amount);
        } else {
            Card target = atHero ? null : findInField(def, targetId);
            if (!atHero && target == null) throw new IllegalArgumentException("Target not found");
            requireReachable(attacker, target, def);

            if (attacker.hasLifesteal()) lifesteal(atk, amount);
            if (atHero) damageHero(def, amount);
            else        resolveCardCombat(attacker, target, atk, def, game);
        }
        attacker.setCanAttack(false);

        return publish(game, new GameActionDTO(heals ? Type.HEAL : Type.ATTACK, playerKey, attackerId, null,
                targetId, targetIsHero, null, amount), viewerId);
    }

    public GameDTO useHeroPower(Long gameId, String playerKey, String powerId,
                                String targetId, Boolean targetIsHero, String secondTargetId,
                                Long viewerId) {
        Game game = findGameInPlay(gameId, playerKey);

        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);

        boolean ownPower = ps.getHero() != null && ps.getHero().powerId().equals(powerId);
        if (!ownPower && !ps.getHeroPowers().contains(powerId))
            throw new IllegalArgumentException("Hero power not available");
        if (ps.getUsedHeroPowers().contains(powerId))
            throw new IllegalStateException("Hero power already used this turn");

        HeroPower power = HeroPower.of(powerId);
        if (power.needsTarget()) requireTarget(targetId, targetIsHero);
        spendMana(ps, hasPassive(ps, "passive_hero_power_cheap", "passive_hero_power_cheap_p2")
                ? Math.max(0, power.cost() - 1) : power.cost());

        applyHeroPower(powerId, power.amount(), ps, opp, game, targetId, targetIsHero, secondTargetId);
        ps.getUsedHeroPowers().add(powerId);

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
    // PRIVATE — GAME RULES
    // ─────────────────────────────────────────────────────────────────────────

    private void applyBattlecry(Card card, PlayerState own, PlayerState opp,
                                 Game game, String targetId, Boolean targetIsHero) {
        if (card.getEffects() == null) return;

        for (String effect : List.copyOf(card.getEffects())) {
            switch (kindOf(effect)) {
                case "BATTLECRY_DAMAGE_ALL" -> damageAll(opp, sizeOf(effect, BATTLECRY_DAMAGE), game);
                case "BATTLECRY_BUFF_ALLIES" -> {
                    int buff = sizeOf(effect, BATTLECRY_BUFF);
                    buffField(own.getMeleeField(),  buff, buff, card.getUniqueId());
                    buffField(own.getRangedField(), buff, buff, card.getUniqueId());
                }
                case "BATTLECRY_DRAW" -> draw(own, sizeOf(effect, BATTLECRY_DRAW), game);
                case "BATTLECRY_HEAL_TARGET" -> applyHeal(own, targetId, targetIsHero, sizeOf(effect, BATTLECRY_HEAL));
                default -> { /* passive effects handled inline */ }
            }
        }
    }

    /** "BATTLECRY_DRAW_2" is a BATTLECRY_DRAW. */
    static String kindOf(String effect) {
        return effect.replaceFirst("_\\d+$", "");
    }

    /** How much the effect does: the number at its end, or `plain` when it has none. */
    static int sizeOf(String effect, int plain) {
        String kind = kindOf(effect);
        return kind.length() == effect.length() ? plain : Integer.parseInt(effect.substring(kind.length() + 1));
    }

    private void buffField(List<Card> field, int atk, int def, String excludeId) {
        for (Card c : field) {
            if (!c.getUniqueId().equals(excludeId)) {
                c.setAttack(c.getAttack() + atk);
                c.setDefense(c.getDefense() + def);
            }
        }
    }

    private void applyHeroPower(String powerId, int amount, PlayerState ps, PlayerState opp,
                                 Game game, String targetId, Boolean targetIsHero, String secondTargetId) {
        switch (HeroPower.nameOf(powerId)) {
            case "fireblast"      -> applyDamage(ps, opp, game, targetId, targetIsHero, amount);
            case "divine_healing" -> applyHeal(ps, targetId, targetIsHero, amount);
            case "armor"          -> ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + amount));
            case "draw"           -> draw(ps, amount, game);
            case "charge"         -> ps.getMeleeField().forEach(c -> c.setCanAttack(true));
            case "damage_all", "hero_mage" -> damageAll(opp, amount, game);
            case "hero_warrior"   -> strikeUnit(ps, opp, game, targetId, targetIsHero, amount);
            case "hero_archer"    -> shootTwo(ps, opp, game, targetId, secondTargetId, targetIsHero, amount);
            case "mana_boost"     -> ps.setMana(ps.getMana() + amount);
            case "resurrect" -> {
                // No luck involved: always the unit that has been in the graveyard the longest
                if (!ps.getGraveyard().isEmpty()) {
                    Card revived = ps.getGraveyard().remove(0);
                    revived.setCanAttack(false);
                    revived.setImmuneFirstTurn(false);
                    revived.setTurnPlayed(-1);
                    place(revived, ps.getHand(), game);
                }
            }
            default -> throw new IllegalArgumentException("Unknown hero power: " + powerId);
        }
    }

    /** Only melee against melee is answered, even when the target dies. */
    private void resolveCardCombat(Card attacker, Card target,
                                    PlayerState atkState, PlayerState defState, Game game) {
        boolean answered = attacker.getLane() == Card.Lane.MELEE && target.getLane() == Card.Lane.MELEE;
        int answer = target.getAttack();

        damageUnit(target, attacker.getAttack(), defState, atkState, game);
        // The target's deathrattle may have killed the attacker already
        if (answered && findInField(atkState, attacker.getUniqueId()) != null)
            damageUnit(attacker, answer, atkState, defState, game);
    }

    /**
     * Damages a unit and sends it to the graveyard if it dies. It keeps the defense it had, so
     * that it comes back whole if it is resurrected.
     */
    private void damageUnit(Card unit, int amount, PlayerState owner, PlayerState enemy, Game game) {
        if (amount < unit.getDefense()) {
            unit.setDefense(unit.getDefense() - amount);
            return;
        }
        bury(unit, owner, game);
        triggerDeathrattle(unit, enemy, owner, game);
    }

    /**
     * Deterministic deathrattle: hits the enemy unit with the lowest current defense, or the
     * enemy hero if there is none. Ties broken by order in field (melee first, then ranged).
     * No randomness — same board state always produces the same target.
     */
    private void triggerDeathrattle(Card dead, PlayerState enemy, PlayerState owner, Game game) {
        if (dead.getEffects() == null) return;
        Optional<String> effect = dead.getEffects().stream()
                .filter(e -> kindOf(e).equals("DEATHRATTLE_DAMAGE")).findFirst();
        if (effect.isEmpty()) return;
        int damage = sizeOf(effect.get(), DEATHRATTLE_DAMAGE);

        field(enemy).stream().min(Comparator.comparingInt(Card::getDefense)).ifPresentOrElse(
                target -> damageUnit(target, damage, enemy, owner, game),
                () -> damageHero(enemy, damage));
    }

    private void damageHero(PlayerState hero, int amount) {
        int absorbed = Math.min(hero.getArmor(), amount);
        hero.setArmor(hero.getArmor() - absorbed);
        hero.setHp(Math.max(0, hero.getHp() - (amount - absorbed)));
    }

    /** Capped to prevent infinite overheal, but never takes away health gained otherwise. */
    private void lifesteal(PlayerState hero, int amount) {
        hero.setHp(Math.max(hero.getHp(), Math.min(MAX_LIFESTEAL_HP, hero.getHp() + amount)));
    }

    private void applyDamage(PlayerState own, PlayerState opp, Game game,
                              String targetId, Boolean targetIsHero, int amount) {
        if (Boolean.TRUE.equals(targetIsHero)) {
            damageHero(opp, amount);
            return;
        }
        Card target = findInField(opp, targetId);
        if (target == null) throw new IllegalArgumentException("Target not found");
        requireNotImmune(target);
        damageUnit(target, amount, opp, own, game);
    }

    /** The warrior goes there in person: a melee unit hits them back, even if it dies. */
    private void strikeUnit(PlayerState own, PlayerState opp, Game game,
                             String targetId, Boolean targetIsHero, int amount) {
        if (Boolean.TRUE.equals(targetIsHero)) throw new IllegalArgumentException("Only units can be struck");
        Card target = findInField(opp, targetId);
        int answer = target != null && target.getLane() == Card.Lane.MELEE ? target.getAttack() : 0;

        applyDamage(own, opp, game, targetId, false, amount);
        damageHero(own, answer);
    }

    /** Two different targets, the enemy hero included. A single one only when there is no other. */
    private void shootTwo(PlayerState own, PlayerState opp, Game game, String targetId,
                           String secondTargetId, Boolean targetIsHero, int amount) {
        boolean atHero = Boolean.TRUE.equals(targetIsHero);
        List<Card> targets = new ArrayList<>();
        for (String id : new LinkedHashSet<>(Arrays.asList(targetId, secondTargetId))) {
            if (id == null) continue;
            Card target = findInField(opp, id);
            if (target == null) throw new IllegalArgumentException("Target not found");
            requireNotImmune(target);
            targets.add(target);
        }
        long possible = 1 + field(opp).stream().filter(c -> !Boolean.TRUE.equals(c.getImmuneFirstTurn())).count();
        if (targets.size() + (atHero ? 1 : 0) != Math.min(2, possible))
            throw new IllegalArgumentException("Choose two targets");

        for (Card target : targets) // the first one's deathrattle may have led to the second one's death
            if (findInField(opp, target.getUniqueId()) != null) damageUnit(target, amount, opp, own, game);
        if (atHero) damageHero(opp, amount);
    }

    /** Heals the player's own hero or one of their units. Overheal allowed (design decision). */
    private void applyHeal(PlayerState own, String targetId, Boolean targetIsHero, int amount) {
        if (Boolean.TRUE.equals(targetIsHero)) {
            own.setHp(own.getHp() + amount);
        } else if (targetId != null) {
            Card target = findInField(own, targetId);
            if (target == null) throw new IllegalArgumentException("Target not found");
            target.setDefense(target.getDefense() + amount);
        }
    }

    /** Damage to every unit of a player. Deaths caused this way do not trigger deathrattles. */
    private void damageAll(PlayerState owner, int amount, Game game) {
        for (Card c : field(owner)) {
            if (c.getDefense() <= amount) bury(c, owner, game);
            else c.setDefense(c.getDefense() - amount);
        }
    }

    private void bury(Card unit, PlayerState owner, Game game) {
        owner.getMeleeField().remove(unit);
        owner.getRangedField().remove(unit);
        place(unit, owner.getGraveyard(), game);
    }

    private void draw(PlayerState ps, int count, Game game) {
        for (int i = 0; i < count && !ps.getDeck().isEmpty(); i++)
            place(ps.getDeck().remove(0), ps.getHand(), game);
    }

    /** Puts the card at the end of a pile and records it, so it is still there when reloaded. */
    private void place(Card card, List<Card> pile, Game game) {
        card.setZoneOrder(game.getRevision());
        pile.add(card);
    }

    private void spendMana(PlayerState ps, int cost) {
        if (ps.getMana() < cost) throw new IllegalStateException("Not enough mana");
        ps.setMana(ps.getMana() - cost);
    }

    private void requireTarget(String targetId, Boolean targetIsHero) {
        if (targetId == null && !Boolean.TRUE.equals(targetIsHero))
            throw new IllegalArgumentException("Choose a target");
    }

    private void requireNotImmune(Card target) {
        if (Boolean.TRUE.equals(target.getImmuneFirstTurn()))
            throw new IllegalStateException("Target is immune this turn");
    }

    /**
     * Who can be attacked: taunted units first, in any lane; without them, melee only gets past
     * the enemy melee lane when it is empty, and ranged reaches everyone.
     *
     * @param target null for the hero
     */
    private void requireReachable(Card attacker, Card target, PlayerState def) {
        if (hasAnyTaunt(def)) {
            if (target == null || !target.hasTaunt())
                throw new IllegalStateException("Must attack a taunted unit first");
        } else if (attacker.getLane() == Card.Lane.MELEE && !def.getMeleeField().isEmpty()
                && (target == null || target.getLane() != Card.Lane.MELEE)) {
            throw new IllegalStateException("Must attack a melee unit first");
        }
        if (target != null) requireNotImmune(target);
    }

    private boolean hasAnyTaunt(PlayerState ps) {
        return field(ps).stream().anyMatch(Card::hasTaunt);
    }

    private void validateTurn(Game game, String playerKey) {
        String currentKey = game.getTurn() == Game.Turn.PLAYER1 ? "player1" : "player2";
        if (!playerKey.equals(currentKey)) throw new IllegalStateException("Not your turn");
    }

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
            Long winnerId = "player1".equals(winner) ? game.getPlayer1().getId()
                    : "player2".equals(winner) ? game.getPlayer2().getId() : null;
            events.publishEvent(new com.neverlucky.login.season.SeasonService.MatchFinished(
                    game.getId(), game.getPlayer1().getId(), game.getPlayer2().getId(), winnerId));
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — PASSIVE SKILLS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns true if the PlayerState has any of the given passive skill IDs.
     * Covers both P1 and P2 variants (which share the same suffix pattern).
     */
    private boolean hasPassive(PlayerState ps, String... passiveIds) {
        if (ps.getPassiveSkills() == null) return false;
        for (String passiveId : passiveIds)
            if (ps.getPassiveSkills().contains(passiveId)) return true;
        return false;
    }

    /**
     * The hero's own passive, on each unit it puts on the field: the warrior's get +1 defense,
     * the archer's ranged attackers +1 attack, the mage's healers heal 1 more.
     * Mirrors heroBonus in frontend/src/utils/constants.js.
     */
    static void heroPassive(Card card, Hero hero) {
        if (hero == null) return;
        boolean healer = card.getHealValue() != null && card.getHealValue() > 0;
        switch (hero) {
            case WARRIOR -> card.setDefense(card.getDefense() + HERO_BONUS);
            case ARCHER -> {
                if (card.getLane() == Card.Lane.RANGED && !healer) card.setAttack(card.getAttack() + HERO_BONUS);
            }
            case MAGE -> {
                if (healer) card.setHealValue(card.getHealValue() + HERO_BONUS);
            }
        }
    }

    /**
     * Apply "on-play" passive buffs to a card the moment it enters the field.
     * Per-card effects: attack boost, defense boost, ranged attack bonus,
     * melee charge, and cost reduction are handled here.
     */
    private void applyPassivesToCard(Card card, List<String> passiveSkills) {
        if (passiveSkills == null) return;
        for (String id : passiveSkills) {
            switch (id) {
                case "passive_hp_boost", "passive_hp_boost_p2" ->
                    card.setDefense(card.getDefense() + PASSIVE_VIGOR);
                case "passive_atk_boost", "passive_atk_boost_p2" ->
                    card.setAttack(card.getAttack() + PASSIVE_FURY);
                case "passive_ranged_damage", "passive_ranged_damage_p2" -> {
                    if (card.getLane() == Card.Lane.RANGED)
                        card.setAttack(card.getAttack() + PASSIVE_PRECISION);
                }
                case "passive_charge_melee", "passive_charge_melee_p2" -> {
                    if (card.getLane() == Card.Lane.MELEE
                            && !card.getEffects().contains("CHARGE")) {
                        card.getEffects().add("CHARGE");
                        card.setCanAttack(true); // already on field, grant immediately
                    }
                }
                // manaCost passive is applied before placement (in playCard)
                default -> { /* other passives are starting-state only */ }
            }
        }
    }

    /**
     * Apply passives that affect the starting state of a player (called once
     * when both players have finished hero-power selection and the game begins).
     */
    private void applyStartingPassives(PlayerState ps) {
        if (ps.getPassiveSkills() == null) return;
        for (String id : ps.getPassiveSkills()) {
            switch (id) {
                case "passive_hp_hero", "passive_hp_hero_p2" ->
                    ps.setHp(ps.getHp() + PASSIVE_LIFE);
                case "passive_armor_start", "passive_armor_start_p2" ->
                    ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + PASSIVE_ARMOR));
                case "passive_mana_regen", "passive_mana_regen_p2" -> {
                    ps.setMaxMana(Math.min(10, ps.getMaxMana() + 1));
                    ps.setMana(ps.getMaxMana());
                }
                default -> { /* per-card passives applied at play time */ }
            }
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
        if (completedPhase(game, Game.GamePhase.HERO_POWER_OPTIONS))
            game.setGamePhase(Game.GamePhase.TURN_CHOICE);
        if (completedPhase(game, Game.GamePhase.TURN_CHOICE)) {
            decideWhoStarts(game);
            drawInitialHands(game);
            game.setGamePhase(Game.GamePhase.PLAYING);
        }

        return publish(game, null, viewerId);
    }

    private boolean completedPhase(Game game, Game.GamePhase phase) {
        return game.getGamePhase() == phase && bothCompleted(game, phase);
    }

    private boolean bothCompleted(Game game, Game.GamePhase phase) {
        return completed(game.getPlayer1State(), phase) && completed(game.getPlayer2State(), phase);
    }

    private boolean completed(PlayerState ps, Game.GamePhase phase) {
        return switch (phase) {
            case PASSIVE_SKILLS     -> skillsDone(ps);
            case SETUP              -> deckDone(ps);
            case HERO_POWER_OPTIONS -> powersDone(ps);
            case TURN_CHOICE        -> ps.getWantsFirst() != null;
            default -> false;
        };
    }

    private boolean skillsDone(PlayerState ps) { return ps != null && ps.getPassiveSkills() != null && ps.getPassiveSkills().size() >= 3; }
    private boolean deckDone(PlayerState ps)   { return ps != null && ps.getDeck() != null && ps.getDeck().size() >= PresetService.DECK_MIN; }
    private boolean powersDone(PlayerState ps) { return ps != null && ps.getHeroPowers() != null && ps.getHeroPowers().size() >= 2; }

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
        int cards = INITIAL_HAND;
        if (hasPassive(ps, "passive_card_draw", "passive_card_draw_p2")) cards += PASSIVE_CARDS;
        if (!playsFirst) cards++; // compensation for going second
        draw(ps, cards, game);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — NOTIFICATIONS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Last step of every change to a game: saves it, shows it to both players and returns it as
     * seen by the one who made the change.
     *
     * @param action the move that was made, or null during the setup
     */
    private GameDTO publish(Game game, GameActionDTO action, Long viewerId) {
        if (action != null && !Boolean.TRUE.equals(game.getGameOver())) checkGameOver(game);
        game.setRevision(game.getRevision() + 1);
        Game saved = gameRepository.save(game);
        notifyPlayer(saved, saved.getPlayer1(), action);
        notifyPlayer(saved, saved.getPlayer2(), action);
        return viewAfter(saved, action, viewerId);
    }

    /**
     * Push the updated game state to a participating player via WebSocket, once it is really
     * stored: a screen must never show a state that the database ended up refusing.
     */
    private void notifyPlayer(Game game, User player, GameActionDTO action) {
        if (player == null) return;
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

    /** A late or repeated confirmation must not touch a match that has started or that someone left. */
    private Game findGameInSetup(Long id) {
        Game game = findGameForUpdate(id);
        if (game.getGamePhase() == Game.GamePhase.PLAYING || Boolean.TRUE.equals(game.getGameOver()))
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

    private PlayerState resolveState(Game game, String playerKey) {
        return switch (playerKey) {
            case "player1" -> game.getPlayer1State();
            case "player2" -> game.getPlayer2State();
            default -> throw new IllegalArgumentException("Invalid playerKey: " + playerKey);
        };
    }

    private PlayerState opposingState(Game game, String playerKey) {
        return "player1".equals(playerKey) ? game.getPlayer2State() : game.getPlayer1State();
    }

    /** A copy with the units of both lanes, melee first. */
    private List<Card> field(PlayerState ps) {
        List<Card> units = new ArrayList<>(ps.getMeleeField());
        units.addAll(ps.getRangedField());
        return units;
    }

    private Card findInField(PlayerState ps, String uniqueId) {
        return field(ps).stream().filter(c -> c.getUniqueId().equals(uniqueId)).findFirst().orElse(null);
    }

    private PlayerState emptyPlayerState() {
        PlayerState ps = new PlayerState();
        ps.setHp(30);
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

        if (game.getPlayer1() != null) {
            dto.setPlayer1Id(game.getPlayer1().getId());
            dto.setPlayer1Username(game.getPlayer1().getUsername());
        }
        if (game.getPlayer2() != null) {
            dto.setPlayer2Id(game.getPlayer2().getId());
            dto.setPlayer2Username(game.getPlayer2().getUsername());
        }
        if (game.getInvitedUser() != null) {
            dto.setInvitedUserId(game.getInvitedUser().getId());
            dto.setInvitedUsername(game.getInvitedUser().getUsername());
        }

        boolean viewerIsP1 = viewerId != null && game.getPlayer1() != null
                && viewerId.equals(game.getPlayer1().getId());
        boolean viewerIsP2 = viewerId != null && game.getPlayer2() != null
                && viewerId.equals(game.getPlayer2().getId());

        if (game.getPlayer1State() != null)
            dto.setPlayer1State(toPlayerStateDTO(game.getPlayer1State(), viewerIsP1 || viewerId == null));
        if (game.getPlayer2State() != null)
            dto.setPlayer2State(toPlayerStateDTO(game.getPlayer2State(), viewerIsP2 || viewerId == null));

        dto.setPlayer1PassiveSkillsComplete(skillsDone(game.getPlayer1State()));
        dto.setPlayer2PassiveSkillsComplete(skillsDone(game.getPlayer2State()));
        dto.setPlayer1DeckComplete(deckDone(game.getPlayer1State()));
        dto.setPlayer2DeckComplete(deckDone(game.getPlayer2State()));
        dto.setPlayer1HeroPowersComplete(powersDone(game.getPlayer1State()));
        dto.setPlayer2HeroPowersComplete(powersDone(game.getPlayer2State()));

        return dto;
    }

    private PlayerStateDTO toPlayerStateDTO(PlayerState ps, boolean includePrivate) {
        PlayerStateDTO dto = new PlayerStateDTO();
        dto.setId(ps.getId());
        dto.setHp(ps.getHp());
        dto.setMana(ps.getMana());
        dto.setMaxMana(ps.getMaxMana());
        dto.setArmor(ps.getArmor());
        dto.setUsedHeroPowers(ps.getUsedHeroPowers());
        dto.setHeroPowers(ps.getHeroPowers());
        dto.setHero(ps.getHero());
        dto.setPassiveSkills(ps.getPassiveSkills());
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
