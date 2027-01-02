package com.neverlucky.login.service;

import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.dto.PresetRequest;
import com.neverlucky.login.dto.UserDTO;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.PlayerState;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.GameRepository;
import com.neverlucky.login.repository.RankedStatsRepository;
import com.neverlucky.login.repository.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The 60 seconds of each turn and the bots of the ranked queue, on stored matches. The clock that
 * does both by itself is off in the tests (src/test/resources/application.properties): here the
 * time is moved by hand.
 */
@SpringBootTest
class TurnTimeAndBotsTest {

    private static final String TAUNT = "p1_001";
    /** A deck the setup accepts; tauntDeck then puts the one of these tests in its place. */
    private static final List<String> PASSIVES = List.of("passive_card_draw", "passive_armor_start", "passive_hp_hero");
    private static final List<String> POWERS = List.of("p1_fireblast", "p1_resurrect", "p1_call");
    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();

    @Autowired private GameService games;
    @Autowired private CardCatalogService catalog;
    @Autowired private BotService bots;
    @Autowired private PresetService presets;
    @Autowired private FriendService friends;
    @Autowired private UserService userService;
    @Autowired private GameRepository gameRepository;
    @Autowired private UserRepository users;
    @Autowired private RankedStatsRepository stats;
    @Autowired private TransactionTemplate transaction;
    @PersistenceContext private EntityManager em;

    private Long ana, bia;

    @BeforeEach
    void players() {
        ana = user();
        bia = user();
    }

    // ── the turn's time ─────────────────────────────────────────────────────

    @Test
    void aTurnThatRunsOutPassesToTheOtherWithTimeOfItsOwn() {
        Long game = start(ana, bia);
        GameDTO before = games.getGame(game);
        assertThat(before.getTurnSeconds()).isEqualTo(60);
        assertThat(before.getTurnEndsAt()).isBetween(before.getServerTime() + 58_000, before.getServerTime() + 60_000);
        assertThat(games.timeOutTurn(game)).as("there is still time").isFalse();

        late(game);
        assertThat(games.overdueTurns()).contains(game);
        assertThat(games.timeOutTurn(game)).isTrue();

        GameDTO after = games.getGame(game);
        assertThat(after.getTurn()).isEqualTo(Game.Turn.PLAYER2);
        assertThat(after.getTurnEndsAt()).isGreaterThan(before.getTurnEndsAt());
        assertThat(games.overdueTurns()).doesNotContain(game);
    }

    @Test
    void threeTurnsInARowWithoutAMoveLoseTheMatch() {
        Long game = start(ana, bia);
        for (int i = 0; i < 2; i++) {
            late(game);
            games.timeOutTurn(game);
            games.endTurn(game, "player2", bia);
        }
        late(game);
        games.timeOutTurn(game);

        GameDTO over = games.getGame(game);
        assertThat(over.getGameOver()).isTrue();
        assertThat(over.getWinner()).isEqualTo("player2");
        assertThat(over.getPlayer2RankChange()).as("settled as ranked").isPositive();
    }

    @Test
    void aMoveStartsTheCountAgain() {
        Long game = start(ana, bia);
        for (int i = 0; i < 2; i++) {
            late(game);
            games.timeOutTurn(game);
            games.endTurn(game, "player2", bia);
        }
        String card = games.getGameForPlayer(game, ana).getPlayer1State().getHand().get(0).getUniqueId();
        games.playCard(game, card, "player1", null, null, ana);
        late(game);
        games.timeOutTurn(game);

        assertThat(games.getGame(game).getGameOver()).isFalse();
    }

    // ── the time to choose a deck (ranked) ──────────────────────────────────

    @Test
    void whoDoesNotChooseADeckInTimePlaysWithTheFirstReadyOne() {
        presets.save(ana, 2, new PresetRequest("Deck", Hero.WARRIOR, PASSIVES, DECK, POWERS, List.of("w_u1a:1"), null));
        Long game = games.createQueueGame(ana, bia).getId();
        GameDTO before = games.getGame(game);
        assertThat(before.getTurnSeconds()).isEqualTo(45);
        assertThat(before.getTurnEndsAt()).isBetween(before.getServerTime() + 43_000, before.getServerTime() + 45_000);
        assertThat(games.timeOutDeckChoice(game)).as("there is still time").isFalse();

        lateDeckChoice(game);
        assertThat(games.overdueDeckChoices()).contains(game);
        assertThat(games.timeOutDeckChoice(game)).isTrue();

        GameDTO after = games.getGame(game);
        assertThat(after.getPlayer1State().getHero()).isEqualTo(Hero.WARRIOR);
        assertThat(after.getPlayer1State().getTalents()).containsExactly("w_u1a:1");
        assertThat(after.getPlayer1State().getDeckSize()).isEqualTo(DECK.size());
        assertThat(after.getPlayer2State().getPassiveSkills()).as("bia has no ready deck: a basic one").hasSize(PresetService.PASSIVES);
        assertThat(after.getPlayer2State().getDeckSize()).isGreaterThanOrEqualTo(PresetService.DECK_MIN);
        assertThat(after.getGamePhase()).isEqualTo(Game.GamePhase.TURN_CHOICE);
        assertThat(after.getTurnSeconds()).as("now the time to say who begins").isEqualTo(20);
        assertThat(games.overdueDeckChoices()).doesNotContain(game);
        assertThat(games.timeOutDeckChoice(game)).as("it happens once").isFalse();
    }

    @Test
    void decksChosenByTheClockGoOnToWhoBegins() {
        savePreset(ana, 1);
        savePreset(bia, 3);
        Long game = games.createQueueGame(ana, bia).getId();
        lateDeckChoice(game);
        assertThat(games.timeOutDeckChoice(game)).isTrue();

        GameDTO after = games.getGame(game);
        assertThat(after.getGamePhase()).isEqualTo(Game.GamePhase.TURN_CHOICE);
        assertThat(after.getTurnEndsAt()).isBetween(after.getServerTime() + 18_000, after.getServerTime() + 20_000);
    }

    // ── the time to say who begins (ranked) ─────────────────────────────────

    @Test
    void whoDoesNotSayWhoBeginsInTimeGetsTheOtherSide() {
        Long game = chosenDecks();
        games.chooseTurn(game, "player1", false, ana);
        assertThat(games.timeOutTurnChoice(game)).as("there is still time").isFalse();

        lateTurnChoice(game);
        assertThat(games.overdueTurnChoices()).contains(game);
        assertThat(games.timeOutTurnChoice(game)).isTrue();

        GameDTO after = games.getGame(game);
        assertThat(after.getGamePhase()).isEqualTo(Game.GamePhase.PLAYING);
        assertThat(after.getFirstTurn()).as("ana asked to go second").isEqualTo(Game.Turn.PLAYER2);
        assertThat(after.getPlayer1State().getDiceRoll()).isNull();
        assertThat(after.getTurnSeconds()).isEqualTo(60);
        assertThat(after.getTurnEndsAt()).isNotNull();
        assertThat(games.overdueTurnChoices()).doesNotContain(game);
        assertThat(games.timeOutTurnChoice(game)).as("it happens once").isFalse();
    }

    @Test
    void whenNeitherSaysWhoBeginsTheMatchStartsAllTheSame() {
        Long game = chosenDecks();
        lateTurnChoice(game);
        assertThat(games.timeOutTurnChoice(game)).isTrue();

        GameDTO after = games.getGame(game);
        assertThat(after.getGamePhase()).isEqualTo(Game.GamePhase.PLAYING);
        assertThat(after.getFirstTurn()).isNotNull();
        assertThat(after.getPlayer1State().getHand()).as("the opening hands were dealt").isNotEmpty();
    }

    @Test
    void aRankedMatchLeftWithNoClockGetsOneAndGoesOn() {
        Long game = chosenDecks();
        transaction.executeWithoutResult(tx -> gameRepository.findByIdForUpdate(game).orElseThrow().setTurnStartedAt(null));
        assertThat(games.rankedWithoutClock()).contains(game);

        assertThat(games.startClock(game)).isTrue();
        assertThat(games.getGame(game).getTurnEndsAt()).isNotNull();
        assertThat(games.getGame(game).getTurnSeconds()).isEqualTo(20);
        assertThat(games.rankedWithoutClock()).doesNotContain(game);
        assertThat(games.startClock(game)).as("it has one").isFalse();
    }

    @Test
    void theClockLeavesABotToChooseItsOwnDeck() {
        Long bot = bots.pick();
        Long game = games.createQueueGame(ana, bot).getId();
        lateDeckChoice(game);
        assertThat(games.timeOutDeckChoice(game)).isTrue();

        assertThat(games.getGame(game).getPlayer2State().getPassiveSkills()).isNullOrEmpty();
    }

    // ── bots ────────────────────────────────────────────────────────────────

    @Test
    void aBotSetsItselfUpAndBeatsAPlayerWhoDoesNothing() {
        Long bot = bots.pick();
        Long game = games.createQueueGame(ana, bot).getId();
        assertThat(games.botStep(game, false)).as("its whole setup at once").isTrue();
        setUp(game, "player1", ana, false);

        for (int steps = 0; steps < 2_000 && !games.getGame(game).getGameOver(); steps++) {
            if (games.getGame(game).getTurn() == Game.Turn.PLAYER2) assertThat(games.botStep(game, false)).isTrue();
            else games.endTurn(game, "player1", ana);
        }

        GameDTO over = games.getGame(game);
        assertThat(over.getGameOver()).isTrue();
        assertThat(over.getWinner()).isEqualTo("player2");
        assertThat(over.getPlayer2RankChange()).as("settled as ranked").isPositive();
        assertThat(stats.findById(bot)).as("a bot keeps no points").isEmpty();
    }

    @Test
    void aBotWaitsBeforeMovingSoTheOtherCanFollow() {
        Long bot = bots.pick();
        Long game = games.createQueueGame(bot, ana).getId();
        games.botStep(game, false);
        setUp(game, "player2", ana, false); // the bot wants to begin: it does

        assertThat(games.getGame(game).getTurn()).isEqualTo(Game.Turn.PLAYER1);
        assertThat(games.botStep(game, true)).as("the turn has just started").isFalse();
        assertThat(games.botStep(game, false)).isTrue();
    }

    @Test
    void aBotTakesItsTimeOnTheSetupLikeAPerson() {
        Long bot = bots.pick();
        Long game = games.createQueueGame(ana, bot).getId();

        assertThat(games.botStep(game, true)).as("the match has just been found").isFalse();
        assertThat(games.getGame(game).getPlayer2State().getPassiveSkills()).isNullOrEmpty();
    }

    @Test
    void aBotIsLookedAtOnlyWhenItHasAMoveToMake() {
        Long bot = bots.pick();
        Long game = games.createQueueGame(bot, ana).getId();
        games.botStep(game, false);
        setUp(game, "player2", ana, false); // the bot wants to begin: it does

        assertThat(due()).as("its turn has just begun").doesNotContain(game);
        ago(game, Duration.ofSeconds(1), Duration.ofSeconds(30));
        assertThat(due()).as("the other is still seeing the turn begin").doesNotContain(game);
        ago(game, GameService.BOT_FIRST_MOVE.plusMillis(100), GameService.BOT_FIRST_MOVE.plusMillis(100));
        assertThat(due()).contains(game);
        assertThat(games.botStep(game, true)).isTrue();

        assertThat(due()).as("it has just moved").doesNotContain(game);
        ago(game, Duration.ofSeconds(10), GameService.BOT_BETWEEN_MOVES.plusMillis(100));
        assertThat(due()).as("the other has seen the move").contains(game);

        for (int moves = 0; moves < 100 && games.getGame(game).getTurn() == Game.Turn.PLAYER1; moves++)
            games.botStep(game, false);
        assertThat(games.getGame(game).getTurn()).isEqualTo(Game.Turn.PLAYER2);
        ago(game, Duration.ofSeconds(50), Duration.ofSeconds(50));
        assertThat(due()).as("the other's turn, however long it takes").doesNotContain(game);
    }

    @Test
    void aBotWaitingForTheOtherOnTheSetupIsLeftAlone() {
        Long bot = bots.pick();
        Long game = games.createQueueGame(ana, bot).getId();

        assertThat(due()).as("the match has just been found").doesNotContain(game);
        changedAgo(game, Duration.ofSeconds(90));
        assertThat(due()).as("the other has no hero yet: the bot waits for it").doesNotContain(game);
        assertThat(games.botStep(game, true)).isFalse();

        games.selectPassiveSkills(game, "player1", PASSIVES, ana);
        assertThat(due()).contains(game);
        assertThat(games.botStep(game, true)).as("its hero and passives").isTrue();
        assertThat(due()).as("the next step takes a moment").doesNotContain(game);
        changedAgo(game, GameService.BOT_SETUP_STEP.plusMillis(100));
        assertThat(due()).contains(game);
        assertThat(games.botStep(game, true)).as("its deck").isTrue();

        changedAgo(game, Duration.ofSeconds(90));
        assertThat(due()).as("the other has not chosen theirs yet").doesNotContain(game);
        assertThat(games.botStep(game, true)).isFalse();
    }

    @Test
    void aBotNeverTakesTheHeroOfWhoItFaces() {
        Set<Long> drawn = new HashSet<>();
        for (int i = 0; i < 40; i++) drawn.add(bots.pick());
        int seat = 0;
        for (Hero mine : Hero.values()) {
            for (Long bot : drawn) {
                boolean first = seat++ % 2 == 0;
                Long game = (first ? games.createQueueGame(ana, bot) : games.createQueueGame(bot, ana)).getId();
                String me = first ? "player1" : "player2";
                games.selectHero(game, me, mine, List.of(), ana);
                assertThat(due()).as("the deck is not chosen yet").doesNotContain(game);
                games.selectPassiveSkills(game, me, PASSIVES, ana);
                assertThat(due()).contains(game);
                assertThat(games.botStep(game, true)).isTrue();
                GameDTO now = games.getGame(game);
                assertThat((first ? now.getPlayer2State() : now.getPlayer1State()).getHero())
                        .as("bot %s against %s", bot, mine).isNotNull().isNotEqualTo(mine);
            }
        }
    }

    @Test
    void aBotStillWinsAgainstWhoLeavesTheSetup() {
        Long bot = bots.pick();
        Long game = games.createQueueGame(ana, bot).getId();
        // A saved setup brings all but who begins; the bot goes one step at a time behind it
        games.selectPassiveSkills(game, "player1", List.of("passive_card_draw", "passive_armor_start", "passive_hp_hero"), ana);
        games.selectDeck(game, "player1", DECK, ana);
        games.selectHeroPowers(game, "player1", List.of("p1_fireblast", "p1_resurrect", "p1_call"), ana);
        for (int step = 0; step < 4; step++) {
            changedAgo(game, GameService.BOT_SETUP_STEP.plusMillis(100));
            assertThat(due()).as("setup step %d", step).contains(game);
            assertThat(games.botStep(game, true)).isTrue();
        }
        assertThat(games.getGame(game).getGamePhase()).isEqualTo(Game.GamePhase.TURN_CHOICE);

        changedAgo(game, GameService.MAX_INACTIVITY.minusSeconds(10));
        assertThat(due()).as("ana still has time to say who begins").doesNotContain(game);
        changedAgo(game, GameService.MAX_INACTIVITY.plusSeconds(1));
        assertThat(due()).contains(game);
        assertThat(games.botStep(game, true)).isTrue();

        GameDTO over = games.getGame(game);
        assertThat(over.getGameOver()).isTrue();
        assertThat(over.getWinner()).isEqualTo("player2");
        assertThat(due()).doesNotContain(game);
    }

    @Test
    void aBotIsNoPlayer() {
        User bot = users.findById(bots.pick()).orElseThrow();
        assertThat(bot.isBot()).isTrue();
        assertThat(bot.getUsername()).startsWith("Bot ");
        assertThat(userService.authenticate(bot.getUsername(), bot.getPassword())).as("nobody logs in as a bot").isFalse();

        User someone = users.findById(ana).orElseThrow();
        assertThat(friends.searchUsers("Bot", someone)).extracting(UserDTO::getUsername).noneMatch(n -> n.startsWith("Bot "));
        assertThat(stats.ranking(PageRequest.of(0, 500))).noneMatch(r -> r.getUsername().startsWith("Bot "));
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    /** A ranked match already in play, player 1 begins. */
    private Long start(Long player1, Long player2) {
        Long id = games.createQueueGame(player1, player2).getId();
        setUp(id, "player1", player1, true);
        setUp(id, "player2", player2, false);
        return id;
    }

    private void setUp(Long game, String player, Long user, boolean first) {
        games.selectPassiveSkills(game, player, List.of("passive_card_draw", "passive_armor_start", "passive_hp_hero"), user);
        games.selectDeck(game, player, DECK, user);
        tauntDeck(game, player);
        games.selectHeroPowers(game, player, List.of("p1_fireblast", "p1_resurrect", "p1_call"), user);
        games.chooseTurn(game, player, first, user);
    }

    /**
     * Every card of the deck the same Taunt that costs 1, as these tests always had it (a move plays
     * the first card in hand). No player can build that deck any more (3 copies at most,
     * PresetService), so it goes straight into the stored match.
     */
    private void tauntDeck(Long game, String player) {
        transaction.executeWithoutResult(tx -> {
            Game stored = gameRepository.findByIdForUpdate(game).orElseThrow();
            PlayerState ps = "player1".equals(player) ? stored.getPlayer1State() : stored.getPlayer2State();
            ps.getDeck().clear();
            for (int i = 0; i < 15; i++) ps.getDeck().add(catalog.buildCard(TAUNT, stored.getTurnCount()));
        });
    }

    /** The matches the clock hands to botStep now. */
    private List<Long> due() {
        return games.botMovesDue();
    }

    /** The turn began and the match last changed that long ago; nothing else changes. */
    private void ago(Long game, Duration sinceTurnBegan, Duration sinceLastChange) {
        transaction.executeWithoutResult(tx -> em.createQuery(
                        "update Game g set g.turnStartedAt = :began, g.updatedAt = :changed where g.id = :id")
                .setParameter("began", Instant.now().minus(sinceTurnBegan))
                .setParameter("changed", LocalDateTime.now().minus(sinceLastChange))
                .setParameter("id", game)
                .executeUpdate());
    }

    /** The match, still in its setup, last changed that long ago. */
    private void changedAgo(Long game, Duration sinceLastChange) {
        transaction.executeWithoutResult(tx -> em.createQuery("update Game g set g.updatedAt = :changed where g.id = :id")
                .setParameter("changed", LocalDateTime.now().minus(sinceLastChange))
                .setParameter("id", game)
                .executeUpdate());
    }

    private void savePreset(Long user, int slot) {
        presets.save(user, slot, new PresetRequest("Deck", Hero.WARRIOR, PASSIVES, DECK, POWERS));
    }

    /** A ranked match with both decks chosen, at the question of who begins. */
    private Long chosenDecks() {
        savePreset(ana, 1);
        savePreset(bia, 1);
        Long game = games.createQueueGame(ana, bia).getId();
        lateDeckChoice(game);
        games.timeOutDeckChoice(game);
        return game;
    }

    /** The question of who begins was asked longer ago than it lasts. */
    private void lateTurnChoice(Long game) {
        transaction.executeWithoutResult(tx -> gameRepository.findByIdForUpdate(game).orElseThrow()
                .setTurnStartedAt(Instant.now().minus(GameService.TURN_CHOICE_TIME).minus(GameService.TURN_GRACE).minusSeconds(1)));
    }

    /** The match was found longer ago than the time to choose a deck. */
    private void lateDeckChoice(Long game) {
        transaction.executeWithoutResult(tx -> gameRepository.findByIdForUpdate(game).orElseThrow()
                .setTurnStartedAt(Instant.now().minus(GameService.DECK_CHOICE_TIME).minus(GameService.TURN_GRACE).minusSeconds(1)));
    }

    /** The turn started longer ago than it lasts. */
    private void late(Long game) {
        transaction.executeWithoutResult(tx -> gameRepository.findByIdForUpdate(game).orElseThrow()
                .setTurnStartedAt(Instant.now().minus(GameService.TURN_TIME).minus(GameService.TURN_GRACE).minusSeconds(1)));
    }

    private Long user() {
        User user = new User();
        user.setUsername("timer_" + UUID.randomUUID().toString().substring(0, 8));
        user.setPassword("unused");
        return users.save(user).getId();
    }
}
