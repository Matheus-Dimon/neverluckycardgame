package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.PlayerState;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** The cards from 7 mana on (20 December 2026). The same cases in the frontend: lateCards.test.mjs. */
class LateCardsTest {

    private final Game game = game();
    private final PlayerState me = game.getPlayer1State(), enemy = game.getPlayer2State();

    @Test
    void strikesOrDestroysTheEnemyWithMostAttack() {
        foes();
        play("p1_038");
        assertThat(units(enemy)).containsExactly("weak:2/9", "brute:6/4");
        play("p1_039");
        assertThat(units(enemy)).containsExactly("weak:2/9");
    }

    @Test
    void withNobodyToDestroyItJustArrives() {
        play("p1_039");
        assertThat(me.getRangedField()).hasSize(1);
    }

    @Test
    void onATieOfAttackTheMoreDefense() {
        put(enemy, "thin", Card.UnitType.WARRIOR, 6, 3);
        put(enemy, "thick", Card.UnitType.ARCHER, 6, 9);
        play("p1_039");
        assertThat(units(enemy)).containsExactly("thin:6/3");
    }

    @Test
    void freezesEveryEnemy() {
        foes();
        play("p2_020");
        assertThat(MatchRules.field(enemy)).allMatch(Card::isFrozen);
    }

    @Test
    void hitsTheEnemyHero() {
        play("p2_029");
        assertThat(enemy.getHp()).isEqualTo(26);
    }

    @Test
    void armorHealingAndSoldiersThatTheRallyReaches() {
        play("p1_040");
        assertThat(me.getArmor()).isEqualTo(10);
        me.getMeleeField().clear();
        put(me, "friend", Card.UnitType.WARRIOR, 2, 2);
        play("p1_026");
        assertThat(me.getHp()).isEqualTo(34);
        assertThat(units(me)).containsExactly("friend:2/6", "p1_026:0/10");
        me.getMeleeField().clear();
        me.getRangedField().clear();
        play("p1_027");
        assertThat(units(me)).containsExactly("p1_027:8/9", "p1_t01:3/3", "p1_t01:3/3");
    }

    @Test
    void raisesTheCostliestOfTheFallen() {
        for (String id : List.of("p1_001", "p1_016", "p1_048", "p1_012", "p1_t01")) {
            Card card = CardCatalogService.fresh(id, 1);
            if (!card.isSpell()) card.setDefense(1);
            me.getGraveyard().add(card);
        }
        play("p1_030");
        assertThat(units(me)).containsExactly("p1_016:7/9", "p1_030:0/9", "p1_012:0/8");
        assertThat(me.getGraveyard()).extracting(Card::getCardId).containsExactly("p1_001", "p1_048", "p1_t01");
    }

    @Test
    void lastWordsOverTheWholeFieldOrWithSoldiersLeftBehind() {
        put(me, "archer", Card.UnitType.ARCHER, 5, 9);
        put(me, "frail", Card.UnitType.WARRIOR, 1, 4);
        MatchRules.damageUnit(dying("p2_024"), 5, enemy, me, game);
        assertThat(units(me)).containsExactly("archer:5/5");
        MatchRules.damageUnit(dying("p1_024"), 5, enemy, me, game);
        assertThat(units(enemy)).containsExactly("p1_t01:2/2", "p1_t01:2/2");
    }

    @Test
    void isRebornOnceAndOnlyOnce() {
        MatchRules.damageUnit(dying("p1_025"), 5, enemy, me, game);
        Card again = enemy.getRangedField().get(0);
        assertThat(again.getDefense()).isEqualTo(5);
        assertThat(again.getAttack()).isEqualTo(8);
        assertThat(again.getCanAttack()).isFalse();
        assertThat(enemy.getGraveyard()).isEmpty();
        MatchRules.damageUnit(again, 5, enemy, me, game);
        assertThat(enemy.getRangedField()).isEmpty();
        assertThat(enemy.getGraveyard()).hasSize(1);
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private void foes() {
        put(enemy, "weak", Card.UnitType.WARRIOR, 2, 9);
        put(enemy, "brute", Card.UnitType.ARCHER, 6, 9);
    }

    private void play(String id) {
        Card card = CardCatalogService.fresh(id, 1);
        me.setMana(10);
        me.getHand().add(card);
        MatchRules.playCard(game, "player1", card.getUniqueId(), null, null);
    }

    private Card dying(String id) {
        Card card = CardCatalogService.fresh(id, 1);
        card.setDefense(1);
        (card.getLane() == Card.Lane.MELEE ? enemy.getMeleeField() : enemy.getRangedField()).add(card);
        return card;
    }

    private void put(PlayerState owner, String name, Card.UnitType type, int attack, int defense) {
        Card card = CardCatalogService.fresh("p1_t01", 1);
        card.setCardId(name);
        card.setUniqueId(name);
        card.setUnitType(type);
        card.setAttack(attack);
        card.setDefense(defense);
        (card.getLane() == Card.Lane.MELEE ? owner.getMeleeField() : owner.getRangedField()).add(card);
    }

    private static List<String> units(PlayerState ps) {
        return MatchRules.field(ps).stream().map(c -> c.getCardId() + ":" + c.getAttack() + "/" + c.getDefense()).toList();
    }

    private static Game game() {
        Game game = new Game();
        game.setTurn(Game.Turn.PLAYER1);
        game.setFirstTurn(Game.Turn.PLAYER1);
        game.setTurnCount(1);
        game.setPlayer1State(player());
        game.setPlayer2State(player());
        return game;
    }

    private static PlayerState player() {
        PlayerState ps = new PlayerState();
        ps.setHp(30);
        ps.setMana(10);
        ps.setMaxMana(10);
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
}
