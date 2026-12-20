package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.PlayerState;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The spells, the ice, the powers and passives of 18 December 2026, and the talent tree. */
class SpellsAndTalentsTest {

    private Game game;
    private PlayerState me, enemy;

    @BeforeEach
    void setUp() {
        game = new Game();
        game.setTurn(Game.Turn.PLAYER1);
        game.setFirstTurn(Game.Turn.PLAYER1);
        game.setTurnCount(3);
        game.setRevision(1);
        me = player();
        enemy = player();
        game.setPlayer1State(me);
        game.setPlayer2State(enemy);
    }

    private PlayerState player() {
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

    private Card inHand(PlayerState ps, String cardId) {
        Card card = CardCatalogService.fresh(cardId, 3);
        ps.getHand().add(card);
        return card;
    }

    private Card onField(PlayerState ps, String cardId) {
        Card card = CardCatalogService.fresh(cardId, 3);
        card.setCanAttack(true);
        (card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField()).add(card);
        return card;
    }

    private void cast(String cardId, Card target, boolean atHero) {
        Card spell = inHand(me, cardId);
        MatchRules.playCard(game, "player1", spell.getUniqueId(), target == null ? null : target.getUniqueId(), atHero);
    }

    @Test
    void aSpellIsPaidAndGoesToTheGraveyardNotTheField() {
        Card brute = onField(enemy, "p1_016"); // 7 defense
        cast("p1_045", brute, false); // Julgamento: 6 damage, 3 mana

        assertThat(brute.getDefense()).isEqualTo(1);
        assertThat(me.getMana()).isEqualTo(7);
        assertThat(me.getHand()).isEmpty();
        assertThat(me.getGraveyard()).extracting(Card::getCardId).containsExactly("p1_045");
        assertThat(MatchRules.field(me)).isEmpty();
    }

    @Test
    void spellPowerAddsToDamageNotToHealing() {
        me.getPassiveSkills().add("passive_spell_power");
        cast("p2_043", null, false); // Drenar Vida: 5 to the enemy hero, heals 5
        assertThat(enemy.getHp()).isEqualTo(30 - 6);

        me.setHp(10);
        cast("p2_043", null, false);
        assertThat(me.getHp()).isEqualTo(15);
    }

    @Test
    void aSpellCannotBeAimedAtAnImmuneUnitNorAtTheWrongSide() {
        Card ghost = onField(enemy, "p1_031");
        ghost.setImmuneFirstTurn(true);
        assertThatThrownBy(() -> cast("p1_042", ghost, false)).isInstanceOf(IllegalStateException.class);

        Card ally = onField(me, "p1_004");
        assertThatThrownBy(() -> cast("p1_042", ally, false)).isInstanceOf(IllegalArgumentException.class);
        // Juramento do Escudo only goes on melee allies
        Card archer = onField(me, "p1_008");
        assertThatThrownBy(() -> cast("p1_044", archer, false)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void frozenUnitsSkipTheirNextTurnThenThaw() {
        Card wolf = onField(enemy, "p1_016");
        cast("p2_042", wolf, false); // Toque Gélido: 2 damage and frozen
        assertThat(wolf.isFrozen()).isTrue();

        MatchRules.endTurn(game, "player1"); // the enemy's turn starts: the ice holds it
        assertThat(wolf.getCanAttack()).isFalse();
        assertThat(wolf.isFrozen()).isFalse();

        MatchRules.endTurn(game, "player2");
        MatchRules.endTurn(game, "player1"); // and the next one it acts again
        assertThat(wolf.getCanAttack()).isTrue();
    }

    @Test
    void destroyBounceAndSummon() {
        Card titan = onField(enemy, "p1_055");
        cast("p1_048", titan, false); // Ira Divina
        assertThat(MatchRules.field(enemy)).isEmpty();

        Card knight = onField(enemy, "p1_016");
        knight.setDefense(1);
        cast("p2_044", knight, false); // Sussurro do Abismo: back to the hand, whole
        assertThat(MatchRules.field(enemy)).isEmpty();
        assertThat(enemy.getHand()).singleElement().satisfies(c -> {
            assertThat(c.getCardId()).isEqualTo("p1_016");
            assertThat(c.getDefense()).isEqualTo(CardCatalogService.fresh("p1_016", 0).getDefense());
        });

        me.setMana(10);
        cast("p1_047", null, false); // Reforços da Milícia: three 2/2
        assertThat(me.getMeleeField()).hasSize(3).allSatisfy(c -> assertThat(c.getCardId()).isEqualTo("p1_t01"));
    }

    @Test
    void cheaperMinionsLeavesSpellsAlone() {
        me.getPassiveSkills().add("passive_cheaper_minions");
        assertThat(MatchRules.costOf(CardCatalogService.fresh("p1_048", 0), me)).isEqualTo(6);
        assertThat(MatchRules.costOf(CardCatalogService.fresh("p1_016", 0), me)).isEqualTo(5);
    }

    @Test
    void theTalentTreeFollowsItsRules() {
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_hide:3", "w_arm:1"))).isTrue();
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_arm:1"))).isFalse();             // row 2 closed
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_hide:4"))).isFalse();            // past its max
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("m_mind:1"))).isFalse();            // another tree
        assertThat(TalentTree.valid(Hero.WARRIOR, TalentTree.defaultBuild(Hero.WARRIOR))).isTrue();
        List<String> both = new ArrayList<>(TalentTree.defaultBuild(Hero.WARRIOR));
        both.add("w_master:1");
        assertThat(TalentTree.valid(Hero.WARRIOR, both)).isFalse();                          // one of the last row
        for (Hero hero : Hero.values()) assertThat(TalentTree.valid(hero, TalentTree.defaultBuild(hero))).isTrue();
    }

    @Test
    void talentsShapeTheHeroAndTheUnits() {
        me.setHero(Hero.WARRIOR);
        me.setTalents(new ArrayList<>(List.of("w_hide:3", "w_edge:1", "w_drill:1", "w_iron:1", "w_wrath:1", "w_bulwark:2", "w_cry:1")));
        assertThat(TalentTree.valid(Hero.WARRIOR, me.getTalents())).isTrue();

        MatchRules.applyStartingTalents(me);
        assertThat(me.getHp()).isEqualTo(30 + 9 + 8);
        assertThat(me.getArmor()).isEqualTo(3);

        Card squire = inHand(me, "p1_004"); // 4/3 melee
        MatchRules.playCard(game, "player1", squire.getUniqueId(), null, null);
        // +1 attack (melee) +1 attack (all) +1 defense (talent) +1 defense (the warrior's own passive)
        assertThat(squire.getAttack()).isEqualTo(6);
        assertThat(squire.getDefense()).isEqualTo(5);

        // The last row swapped the hero's power for Brado de Guerra
        assertThat(MatchRules.hasPower(me, "hero_warrior_cry")).isTrue();
        assertThat(MatchRules.hasPower(me, "hero_warrior")).isFalse();
        MatchRules.heroPower(game, "player1", "hero_warrior_cry", null, null, null);
        assertThat(squire.getAttack()).isEqualTo(7);
    }

    @Test
    void powerDamageRaisesTheDamagingPowers() {
        me.setHero(Hero.MAGE);
        me.setTalents(new ArrayList<>(List.of("m_mind:1", "m_ward:2", "m_burn:1", "m_grace:2", "m_deep:1", "m_stone:2", "m_overload:1")));
        me.getHeroPowers().add("p1_fireblast");

        MatchRules.heroPower(game, "player1", "p1_fireblast", null, true, null);
        assertThat(enemy.getHp()).isEqualTo(30 - 4 - 2);
        assertThat(MatchRules.spellPower(me)).isEqualTo(2);
    }

    @Test
    void theNewPowers() {
        me.getHeroPowers().addAll(List.of("p1_call", "p1_siphon", "p1_empower"));
        MatchRules.heroPower(game, "player1", "p1_call", null, null, null);
        Card recruit = me.getMeleeField().get(0);
        assertThat(recruit.getCardId()).isEqualTo("p1_t01");

        me.setHp(20);
        MatchRules.heroPower(game, "player1", "p1_siphon", null, null, null);
        assertThat(enemy.getHp()).isEqualTo(28);
        assertThat(me.getHp()).isEqualTo(22);

        MatchRules.heroPower(game, "player1", "p1_empower", recruit.getUniqueId(), false, null);
        assertThat(recruit.getAttack()).isEqualTo(4);
        assertThat(recruit.getDefense()).isEqualTo(4);
    }

    @Test
    void piercingShotGoesThroughToTheHero() {
        me.setHero(Hero.ARCHER);
        me.setTalents(new ArrayList<>(List.of("a_eye:2", "a_light:1", "a_barb:1", "a_watch:2", "a_true:1", "a_survivor:2", "a_pierce:1")));
        Card goblin = onField(enemy, "p2_031"); // 2 defense
        MatchRules.heroPower(game, "player1", "hero_archer_pierce", goblin.getUniqueId(), false, null);
        assertThat(MatchRules.field(enemy)).isEmpty();
        assertThat(enemy.getHp()).isEqualTo(30 - (5 - 2)); // 4 + 1 of the talent, 2 taken by the goblin
    }

    @Test
    void theThreePathsAndTheirCrossroads() {
        // One talent of each crossroads, and the last row only for who has five points in its path
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_hide:3", "w_tower:1", "w_hunt:1"))).isFalse();
        List<String> host = new ArrayList<>(TalentTree.defaultBuild(Hero.WARRIOR));
        host.remove("w_warlord:1");
        assertThat(TalentTree.valid(Hero.WARRIOR, host)).isTrue();
        host.add("w_colossus:1");
        assertThat(TalentTree.valid(Hero.WARRIOR, host)).isFalse();
    }

    @Test
    void whatTheNewTalentsGiveInAMatch() {
        // The mage's burning scroll and library: every spell burns the enemy hero
        me.setHero(Hero.MAGE);
        me.setTalents(TalentTree.defaultBuild(Hero.MAGE));
        cast("p1_045", onField(enemy, "p1_016"), false);
        assertThat(enemy.getHp()).isEqualTo(30 - 2);
        assertThat(me.getArmor()).isZero();

        enemy.setHero(Hero.WARRIOR);
        enemy.setTalents(new ArrayList<>(List.of("w_hide:3", "w_iron:1", "w_tower:2", "w_mend:1", "w_bulwark:2", "w_oath:1", "w_wall:1", "w_ranks:1", "w_colossus:1")));
        assertThat(TalentTree.valid(Hero.WARRIOR, enemy.getTalents())).isTrue();
        MatchRules.endTurn(game, "player1");
        assertThat(enemy.getArmor()).isEqualTo(2);

        PlayerState host = player();
        host.setHero(Hero.WARRIOR);
        host.setTalents(TalentTree.defaultBuild(Hero.WARRIOR));
        MatchRules.applyStartingTalents(host);
        assertThat(host.getHp()).isEqualTo(30 + 3);
    }

    @Test
    void thePredatorPaysLessAndItsFirstPowerOfTheTurnBurnsTheHero() {
        me.setHero(Hero.ARCHER);
        me.getHeroPowers().add("p1_call");
        int full = MatchRules.powerCost("hero_archer_pierce", me);
        me.setTalents(new ArrayList<>(List.of("a_leech:2", "a_trail:1", "a_barb:1", "a_snare:1", "a_watch:1", "a_swift:1", "a_true:1", "a_kit:1", "a_pierce:1", "a_light:2", "a_apex:1")));
        assertThat(TalentTree.valid(Hero.ARCHER, me.getTalents())).isTrue();
        assertThat(MatchRules.powerCost("hero_archer_pierce", me)).isEqualTo(full - 1);
        MatchRules.heroPower(game, "player1", "p1_call", null, null, null);
        assertThat(enemy.getHp()).as("the first power of the turn").isEqualTo(30 - 3);
        Card goblin = onField(enemy, "p2_031"); // 2 defense; 4 + 2 of the talents go through it
        MatchRules.heroPower(game, "player1", "hero_archer_pierce", goblin.getUniqueId(), false, null);
        assertThat(enemy.getHp()).as("the second one only does its own work").isEqualTo(27 - 4);
    }
}
