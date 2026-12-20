package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.PlayerState;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The area spells of 19 December 2026 (p1_056, p1_057, p2_056, p2_057). The same cases on the
 * frontend: tests/areaSpells.test.mjs.
 */
class AreaSpellsTest {

    private static final List<String> ALL = List.of("p1_056", "p1_057", "p2_056", "p2_057");

    private Game game;
    private PlayerState me, enemy;

    @BeforeEach
    void setUp() {
        game = new Game();
        game.setGamePhase(Game.GamePhase.PLAYING);
        game.setTurn(Game.Turn.PLAYER1);
        game.setFirstTurn(Game.Turn.PLAYER1);
        game.setTurnCount(5);
        game.setRevision(1);
        game.setGameOver(false);
        me = player();
        enemy = player();
        game.setPlayer1State(me);
        game.setPlayer2State(enemy);
    }

    @Test
    void eachOneHitsOnlyWhoItShould() {
        Card mine = onField(me, "p1_004", 9), front = onField(enemy, "p1_004", 9), back = onField(enemy, "p1_008", 9);

        cast("p1_056"); // 4 to the back line, 2 to the hero
        assertLife(9, mine, front);
        assertLife(5, back);
        assertThat(enemy.getHp()).isEqualTo(28);

        restore(mine, front, back);
        cast("p1_057"); // 5 to all of theirs, 2 to the hero
        assertLife(9, mine);
        assertLife(4, front, back);
        assertThat(enemy.getHp()).isEqualTo(26);

        restore(mine, front, back);
        me.getDeck().add(CardCatalogService.fresh("p1_001", 5));
        cast("p2_056"); // 3 to everyone, draws 1
        assertLife(6, mine, front, back);
        assertThat(me.getHand()).extracting(Card::getCardId).containsExactly("p1_001");
        assertThat(me.getHp()).isEqualTo(30);

        restore(mine, front, back);
        cast("p2_057"); // 6 to the front line, 2 armor
        assertLife(9, mine, back);
        assertLife(3, front);
        assertThat(me.getArmor()).isEqualTo(2);
        assertThat(enemy.getHp()).isEqualTo(26);
    }

    @Test
    void spellPowerCountsOnceInEachEffect() {
        me.getPassiveSkills().add("passive_spell_power");
        Card mine = onField(me, "p1_004", 9), front = onField(enemy, "p1_004", 9), back = onField(enemy, "p1_008", 9);
        cast("p1_056");
        assertLife(4, back);
        assertThat(enemy.getHp()).isEqualTo(27);
        restore(mine, front, back);
        cast("p1_057");
        assertLife(3, front, back);
        restore(mine, front, back);
        cast("p2_056");
        assertLife(5, mine, front, back);
        restore(mine, front, back);
        cast("p2_057");
        assertLife(2, front);
        assertThat(me.getArmor()).isEqualTo(2);
    }

    @Test
    void anImmuneUnitTakesItAndTheDeadSayNoLastWords() {
        for (String id : ALL) {
            setUp();
            boolean atBack = id.equals("p1_056");
            Card mine = onField(me, "p1_004", 9);
            Card ghost = onField(enemy, atBack ? "p1_017" : "p1_010", 9), dying = onField(enemy, atBack ? "p1_014" : "p2_001", 1);
            ghost.setImmuneFirstTurn(true);

            cast(id);
            assertThat(MatchRules.field(enemy)).as(id).containsExactly(ghost);
            assertThat(ghost.getDefense()).as(id).isLessThan(9);
            assertThat(mine.getDefense()).as(id + ": no last words").isEqualTo(id.equals("p2_056") ? 6 : 9);
            assertThat(enemy.getGraveyard()).containsExactly(dying);
        }
    }

    @Test
    void itCanBeCastOnAnEmptyLine() {
        for (String id : ALL) {
            setUp();
            int mana = CardCatalogService.fresh(id, 5).getMana();
            cast(id);
            assertThat(me.getMana()).isEqualTo(10 - mana);
            assertThat(me.getHand()).isEmpty();
        }
    }

    @Test
    void aHeroThatFallsEndsItAndTheRestDoesNotResolve() {
        Card front = onField(enemy, "p1_004", 9);
        enemy.setHp(2);
        me.getDeck().add(CardCatalogService.fresh("p1_001", 5));
        Card spell = CardCatalogService.fresh("p2_056", 5);
        spell.setEffects(new ArrayList<>(List.of("SPELL_FACE_2", "SPELL_DAMAGE_EVERYONE_3", "SPELL_DRAW_1")));
        me.getHand().add(spell);
        MatchRules.playCard(game, "player1", spell.getUniqueId(), null, null);

        assertThat(enemy.getHp()).isZero();
        assertLife(9, front);
        assertThat(me.getHand()).isEmpty();
    }

    @Test
    void theBotCastsItWhenItClearsTheField() {
        for (String id : ALL) {
            setUp();
            for (int i = 0; i < 3; i++) onField(enemy, id.equals("p1_056") ? "p1_008" : "p1_004", 3);
            Card spell = CardCatalogService.fresh(id, 5);
            me.getHand().add(spell);
            assertThat(BotBrain.next(game, "player1")).as(id).isEqualTo(new BotBrain.Play(spell.getUniqueId(), null, null));
        }
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private void cast(String cardId) {
        me.setMana(10);
        Card spell = CardCatalogService.fresh(cardId, 5);
        me.getHand().add(spell);
        MatchRules.playCard(game, "player1", spell.getUniqueId(), null, null);
    }

    private static void restore(Card... cards) {
        for (Card card : cards) card.setDefense(9);
    }

    private static void assertLife(int life, Card... cards) {
        for (Card card : cards) assertThat(card.getDefense()).as(card.getName()).isEqualTo(life);
    }

    private static Card onField(PlayerState ps, String cardId, int defense) {
        Card card = CardCatalogService.fresh(cardId, 5);
        card.setDefense(defense);
        (card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField()).add(card);
        return card;
    }

    private static PlayerState player() {
        PlayerState ps = new PlayerState();
        ps.setHp(30);
        ps.setMana(10);
        ps.setMaxMana(10);
        ps.setArmor(0);
        ps.setHand(new ArrayList<>());
        ps.setDeck(new ArrayList<>());
        ps.setMeleeField(new ArrayList<>());
        ps.setRangedField(new ArrayList<>());
        ps.setGraveyard(new ArrayList<>());
        ps.setHeroPowers(new ArrayList<>());
        ps.setPassiveSkills(new ArrayList<>());
        ps.setUsedHeroPowers(new ArrayList<>());
        return ps;
    }
}
