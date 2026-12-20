package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.PlayerState;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * While it is immune a unit neither taunts nor holds the line (19 December 2026): the others can be
 * attacked. The same cases on the frontend: tests/immunity.test.mjs.
 */
class ImmunityTest {

    private Game game;
    private PlayerState me, enemy;
    private Card warrior, archer;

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
        warrior = onField(me, "p1_004"); // 4/3
        archer = onField(me, "p1_008");  // 4/4
    }

    @Test
    void anImmuneTauntLeavesTheOthersOpen() {
        Card colossus = immune(onField(enemy, "p1_024")), other = onField(enemy, "p1_006");
        other.setEffects(new ArrayList<>());

        assertReaches(warrior, other);
        assertReaches(archer, other);
        assertReaches(archer, null);
        assertRefused(warrior, colossus, "immune");
        assertRefused(archer, colossus, "immune");
    }

    @Test
    void aloneItLeavesTheHeroOpen() {
        immune(onField(enemy, "p1_024"));
        assertReaches(warrior, null);
        assertReaches(archer, null);
    }

    @Test
    void ofTwoTauntsTheOneThatIsNotImmuneComesFirst() {
        Card colossus = immune(onField(enemy, "p1_024")), guard = onField(enemy, "p1_051"), back = onField(enemy, "p1_008");
        assertReaches(warrior, guard);
        assertReaches(archer, guard);
        assertRefused(archer, back, "taunted unit first");
        assertRefused(archer, null, "taunted unit first");
        assertRefused(archer, colossus, "immune");
    }

    @Test
    void aTauntThatIsNotImmuneStillProtectsEveryone() {
        onField(enemy, "p1_051");
        Card other = onField(enemy, "p1_004");
        assertRefused(archer, other, "taunted unit first");
        assertRefused(archer, null, "taunted unit first");
        assertRefused(warrior, null, "taunted unit first");
    }

    @Test
    void aMeleeLineOfImmuneUnitsOnlyDoesNotStopMelee() {
        Card polished = immune(onField(enemy, "p1_010")), back = onField(enemy, "p1_008");
        assertReaches(warrior, back);
        assertReaches(warrior, null);
        assertRefused(warrior, polished, "immune");

        onField(enemy, "p1_004");
        assertRefused(warrior, back, "melee unit first");
        assertRefused(warrior, null, "melee unit first");
    }

    @Test
    void clericsHealAsBefore() {
        immune(onField(enemy, "p1_024"));
        Card cleric = onField(me, "p1_003"); // heals 3
        MatchRules.attack(game, "player1", cleric.getUniqueId(), warrior.getUniqueId(), false);
        assertThat(warrior.getDefense()).isEqualTo(6);
    }

    @Test
    void theBotAttacksInsteadOfPassing() {
        Card colossus = immune(onField(enemy, "p1_024"));
        me.getRangedField().clear();
        assertThat(BotBrain.next(game, "player1")).isEqualTo(new BotBrain.Strike(warrior.getUniqueId(), null, true));

        Card other = onField(enemy, "p1_002"); // 2/2 archer: the kill is free, and nothing holds the line
        assertThat(BotBrain.next(game, "player1")).isInstanceOfSatisfying(BotBrain.Strike.class,
                s -> assertThat(s.targetId()).isEqualTo(other.getUniqueId()).isNotEqualTo(colossus.getUniqueId()));
    }

    @Test
    void theBotDoesNotHideBehindAnImmuneWall() {
        immune(onField(me, "p1_024")); // 10/10 taunt, but immune through the enemy's turn
        onField(enemy, "p1_004");      // 4 of attack
        assertThat(BotBrain.reach(enemy, me, true)).isZero(); // the warrior of setUp still holds the line
        me.getMeleeField().remove(warrior);
        assertThat(BotBrain.reach(enemy, me, true)).isEqualTo(4);
        // By the bot's own next turn the enemy's immunity is over, and the wall stands again
        assertThat(BotBrain.reach(enemy, me, false)).isZero();
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private void assertReaches(Card attacker, Card target) {
        assertThatCode(() -> MatchRules.requireReachable(attacker, target, enemy)).doesNotThrowAnyException();
    }

    private void assertRefused(Card attacker, Card target, String reason) {
        assertThatThrownBy(() -> MatchRules.requireReachable(attacker, target, enemy))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining(reason);
    }

    private static Card immune(Card card) {
        card.setImmuneFirstTurn(true);
        return card;
    }

    private static Card onField(PlayerState ps, String cardId) {
        Card card = CardCatalogService.fresh(cardId, 5);
        card.setCanAttack(true);
        (card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField()).add(card);
        return card;
    }

    private static PlayerState player() {
        PlayerState ps = new PlayerState();
        ps.setHp(30);
        ps.setMana(0);
        ps.setMaxMana(0);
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
