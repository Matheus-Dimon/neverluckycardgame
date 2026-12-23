package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.PlayerState;
import org.junit.jupiter.api.Test;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;

/** The ranked bot: it plays by the rules and plays well. Matches held in memory only. */
class BotBrainTest {

    private final CardCatalogService catalog = new CardCatalogService();

    @Test
    void itSeesLethalBehindATaunt() {
        Game game = match();
        PlayerState bot = game.getPlayer1State(), enemy = game.getPlayer2State();
        bot.setMana(2);
        bot.getHeroPowers().add("p1_fireblast");
        bot.getRangedField().add(ready("p1_011")); // 5/5
        bot.getMeleeField().add(ready("p1_004"));  // 4/3
        enemy.getMeleeField().add(ready("p1_001")); // 2/4 taunt
        enemy.setHp(6);

        playTurn(game, "player1");

        assertThat(game.getPlayer2State().getHp()).isZero();
    }

    @Test
    void itUsesItsManaAndProtectsItselfWhenLow() {
        Game game = match();
        PlayerState bot = game.getPlayer1State(), enemy = game.getPlayer2State();
        bot.setMana(3);
        bot.setHp(5);
        bot.getHand().add(catalog.buildCard("p1_006", 1)); // 4/6 taunt for 3
        enemy.getMeleeField().add(ready("p1_004"));         // 4/3: could almost kill it

        playTurn(game, "player1");

        assertThat(game.getPlayer1State().getMeleeField()).extracting(Card::getCardId).containsExactly("p1_006");
    }

    @Test
    void itDoesNotSeeTheEnemysCards() {
        Game game = match();
        PlayerState enemy = game.getPlayer2State();
        enemy.getHand().add(catalog.buildCard("p1_006", 1));
        enemy.getHand().add(catalog.buildCard("p1_004", 1));
        enemy.getDeck().add(catalog.buildCard("p1_011", 1));
        Game seen = BotBrain.copy(game);

        BotBrain.hideEnemyCards(seen, "player1");

        PlayerState hidden = seen.getPlayer2State();
        assertThat(hidden.getHand()).hasSize(2).extracting(Card::getCardId).containsOnly("hidden");
        assertThat(hidden.getDeck()).hasSize(1).extracting(Card::getCardId).containsOnly("hidden");
        assertThat(enemy.getHand()).extracting(Card::getCardId).as("the match itself is untouched")
                .containsExactly("p1_006", "p1_004");
    }

    @Test
    void itTakesAValidDeckWithEveryHero() {
        for (Hero hero : Hero.values()) {
            BotBrain.Setup setup = BotBrain.setup(hero, BotBrain.Style.TEMPO);
            assertThat(setup.hero()).isEqualTo(hero);
            assertThat(setup.deck()).hasSize(PresetService.DECK_MAX).allMatch(id -> id.startsWith("p1_") && catalog.exists(id));
            assertThat(new HashSet<>(setup.deck())).allMatch(id -> Collections.frequency(setup.deck(), id) <= PresetService.MAX_CARD_COPIES);
            assertThat(setup.passives()).hasSize(3);
            assertThat(setup.powers()).hasSize(3).allSatisfy(HeroPower::requireChoosable);
        }
    }

    @Test
    void itHasTwoDecksForEveryClass() {
        for (Hero hero : Hero.values()) {
            BotBrain.Setup tempo = BotBrain.setup(hero, BotBrain.Style.TEMPO);
            BotBrain.Setup value = BotBrain.setup(hero, BotBrain.Style.VALUE);
            for (BotBrain.Setup setup : List.of(tempo, value)) {
                assertThat(setup.deck()).hasSize(PresetService.DECK_MAX);
                assertThat(TalentTree.valid(hero, setup.talents())).isTrue();
                assertThat(setup.deck()).allMatch(id -> id.startsWith("p1_") && catalog.exists(id) && !CardCatalogService.isToken(id));
                assertThat(new HashSet<>(setup.deck())).allMatch(id -> Collections.frequency(setup.deck(), id) <= PresetService.MAX_CARD_COPIES);
                assertThat(setup.passives()).hasSize(3).doesNotHaveDuplicates();
                assertThat(setup.powers()).hasSize(3).allSatisfy(HeroPower::requireChoosable);
            }
            assertThat(tempo.deck()).as(hero + ": two different decks").isNotEqualTo(value.deck());
        }
        assertThat(BotBrain.Style.of(2L)).isEqualTo(BotBrain.Style.TEMPO);
        assertThat(BotBrain.Style.of(3L)).isEqualTo(BotBrain.Style.VALUE);
    }

    /** The deck is a plan: what it means to play on each turn has been drawn by then, and the mana pays for it. */
    @Test
    void itsDeckSpendsTheManaOfTheFirstTurns() {
        for (Hero hero : Hero.values()) {
            for (BotBrain.Style style : BotBrain.Style.values()) {
            BotBrain.Setup setup = BotBrain.setup(hero, style);
            PlayerState ps = state();
            ps.setPassiveSkills(new ArrayList<>(setup.passives()));
            ps.setHero(hero);
            ps.setTalents(new ArrayList<>(setup.talents()));
            List<Card> hand = new ArrayList<>();
            Iterator<String> deck = setup.deck().iterator();
            for (int i = 0; i < GameService.INITIAL_HAND; i++) hand.add(catalog.buildCard(deck.next(), 1));
            for (int turn = 1; turn <= 8; turn++) {
                if (turn > 1) hand.add(catalog.buildCard(deck.next(), 1));
                int mana = Math.min(10, turn + 1); // one more from the start, which every setup has one way or another
                hand.sort(Comparator.comparingInt((Card c) -> -MatchRules.costOf(c, ps)));
                boolean played = false;
                for (Card card : List.copyOf(hand)) {
                    int cost = MatchRules.costOf(card, ps);
                    if (cost > mana) continue;
                    mana -= cost;
                    hand.remove(card);
                    played = true;
                }
                assertThat(played).as(hero + " " + style + " plays a card on turn " + turn).isTrue();
            }
            }
        }
    }

    /** It looks at what the enemy can answer: two units that would fall in a row stay apart from that. */
    @Test
    void itStaysAliveWhenTheEnemyCanKill() {
        Game game = match();
        PlayerState bot = game.getPlayer1State(), enemy = game.getPlayer2State();
        bot.setMana(4);
        bot.setHp(4);
        bot.getHand().add(catalog.buildCard("p1_052", 1)); // 5/5 with Charge for 4: could hit the hero
        bot.getHand().add(catalog.buildCard("p1_006", 1)); // 4/6 with Taunt for 3: keeps it alive
        enemy.getMeleeField().add(ready("p1_004"));        // 4/3
        enemy.getRangedField().add(ready("p1_008"));       // 4/4, reaches the hero over a line without Taunt
        playTurn(game, "player1");
        MatchRules.endTurn(game, "player1");
        assertThat(game.getPlayer1State().getMeleeField()).anyMatch(Card::hasTaunt);
    }

    @Test
    void itBeatsAPlayerWhoMovesAtRandom() {
        Random random = new Random(7);
        int wins = 0, matches = 6;
        for (int i = 0; i < matches; i++) {
            Game game = fullMatch(Hero.values()[i % 3], Hero.values()[(i + 1) % 3]);
            String winner = playOut(game, random);
            if ("player1".equals(winner)) wins++;
        }
        assertThat(wins).as("matches won of " + matches).isGreaterThanOrEqualTo(matches - 1);
    }

    @Test
    void everyMoveItChoosesIsAcceptedByTheRules() {
        Random random = new Random(11);
        for (int i = 0; i < 3; i++) {
            Game game = fullMatch(Hero.values()[i], Hero.values()[i]);
            for (int turn = 0; turn < 12 && !over(game); turn++) {
                String key = game.getTurn() == Game.Turn.PLAYER1 ? "player1" : "player2";
                playTurn(game, key); // fails if a move is refused
                MatchRules.endTurn(game, key);
            }
        }
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    /** Plays the bot's whole turn on the match itself; every move must be accepted. */
    private void playTurn(Game game, String key) {
        for (int moves = 0; moves < 60; moves++) {
            BotBrain.Move move = BotBrain.next(game, key);
            if (move instanceof BotBrain.End || over(game)) return;
            Game after = BotBrain.apply(game, key, move);
            assertThat(after).as("move refused: " + move).isNotNull();
            game.setPlayer1State(after.getPlayer1State());
            game.setPlayer2State(after.getPlayer2State());
            if (over(game)) return;
        }
        throw new AssertionError("The turn never ended");
    }

    private void randomTurn(Game game, String key, Random random) {
        for (int moves = 0; moves < 30 && !over(game); moves++) {
            List<BotBrain.Move> options = BotBrain.moves(game, key);
            if (options.isEmpty() || random.nextInt(4) == 0) return;
            Game after = BotBrain.apply(game, key, options.get(random.nextInt(options.size())));
            if (after == null) continue;
            game.setPlayer1State(after.getPlayer1State());
            game.setPlayer2State(after.getPlayer2State());
        }
    }

    private String playOut(Game game, Random random) {
        for (int turn = 0; turn < 80 && !over(game); turn++) {
            String key = game.getTurn() == Game.Turn.PLAYER1 ? "player1" : "player2";
            if (key.equals("player1")) playTurn(game, key);
            else randomTurn(game, key, random);
            if (!over(game)) MatchRules.endTurn(game, key);
        }
        if (game.getPlayer2State().getHp() <= 0) return "player1";
        if (game.getPlayer1State().getHp() <= 0) return "player2";
        return null;
    }

    private boolean over(Game game) {
        return game.getPlayer1State().getHp() <= 0 || game.getPlayer2State().getHp() <= 0;
    }

    /** A match as it starts once both have chosen the bot's setup; player 1 begins. */
    private Game fullMatch(Hero hero1, Hero hero2) {
        Game game = match();
        int side = 0;
        for (PlayerState ps : List.of(game.getPlayer1State(), game.getPlayer2State())) {
            BotBrain.Setup setup = BotBrain.setup(side++ == 0 ? hero1 : hero2, side == 1 ? BotBrain.Style.TEMPO : BotBrain.Style.VALUE);
            ps.setHero(setup.hero());
            ps.getPassiveSkills().addAll(setup.passives());
            ps.getHeroPowers().addAll(setup.powers());
            List<String> deck = new ArrayList<>(setup.deck());
            Collections.shuffle(deck, new Random(side));
            for (String id : deck) ps.getDeck().add(catalog.buildCard(id, 1));
            MatchRules.applyStartingPassives(ps);
            for (int i = 0; i < (side == 1 ? 4 : 5); i++) ps.getHand().add(ps.getDeck().remove(0));
        }
        return game;
    }

    private Game match() {
        Game game = new Game();
        game.setGamePhase(Game.GamePhase.PLAYING);
        game.setTurn(Game.Turn.PLAYER1);
        game.setFirstTurn(Game.Turn.PLAYER1);
        game.setTurnCount(1);
        game.setGameOver(false);
        game.setPlayer1State(state());
        game.setPlayer2State(state());
        return game;
    }

    private PlayerState state() {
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

    private Card ready(String cardId) {
        Card card = catalog.buildCard(cardId, 1);
        card.setCanAttack(true);
        return card;
    }
}
