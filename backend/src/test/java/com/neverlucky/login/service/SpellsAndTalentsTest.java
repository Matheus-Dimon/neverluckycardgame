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
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_u1a:2", "w_u2a:1"))).isTrue();
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_u1a:1", "w_u2a:1"))).isFalse();  // row 2 closed
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_u1a:2", "w_m2a:1"))).isFalse();  // by its own path only
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_u1a:2", "w_u1b:1"))).isFalse();  // one of each row
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("w_u1a:3"))).isFalse();             // past its max
        assertThat(TalentTree.valid(Hero.WARRIOR, List.of("m_d1a:1"))).isFalse();             // another tree
        for (Hero hero : Hero.values())
            for (int style = 0; style < 2; style++)
                assertThat(TalentTree.valid(hero, TalentTree.defaultBuild(hero, style))).as(hero + " " + style).isTrue();
    }

    @Test
    void fifteenPointsAreAPathAndAHalf() {
        List<String> army = List.of("w_u1a:2", "w_u2a:2", "w_u3a:2", "w_u4a:1", "w_u5a:1");        // 10
        List<String> half = new ArrayList<>(army);
        half.addAll(List.of("w_m1a:1", "w_m2a:1", "w_m3a:1"));                                    // 16
        assertThat(TalentTree.valid(Hero.WARRIOR, army)).isTrue();
        assertThat(TalentTree.valid(Hero.WARRIOR, half)).isFalse();
        half.set(half.size() - 1, "w_d1a:1");                                                     // 15
        assertThat(TalentTree.valid(Hero.WARRIOR, half)).isTrue();
    }

    @Test
    void talentsShapeTheUnits() {
        me.setHero(Hero.WARRIOR);
        me.setTalents(new ArrayList<>(List.of("w_u1b:2", "w_u2b:2", "w_u3a:2", "w_u4c:1")));
        assertThat(TalentTree.valid(Hero.WARRIOR, me.getTalents())).isTrue();

        Card squire = inHand(me, "p1_004"); // 4/3 melee, cost 2
        MatchRules.playCard(game, "player1", squire.getUniqueId(), null, null);
        // +2 attack (small) +2 attack (melee) +1 defense (the warrior's own passive)
        assertThat(squire.getAttack()).isEqualTo(8);
        assertThat(squire.getDefense()).isEqualTo(4);

        // The fourth row swapped the hero's power for Brado de Guerra
        assertThat(MatchRules.hasPower(me, "hero_warrior_cry")).isTrue();
        assertThat(MatchRules.hasPower(me, "hero_warrior")).isFalse();
        MatchRules.heroPower(game, "player1", "hero_warrior_cry", null, null, null);
        assertThat(squire.getAttack()).isEqualTo(9);
    }

    @Test
    void powerDamageRaisesTheDamagingPowers() {
        me.setHero(Hero.MAGE);
        me.setTalents(new ArrayList<>(List.of("m_d1a:2", "m_d2a:1")));
        me.getHeroPowers().add("p1_fireblast");

        MatchRules.heroPower(game, "player1", "p1_fireblast", null, true, null);
        assertThat(enemy.getHp()).isEqualTo(30 - 4 - 2);      // 1 of the talent, 1 of the mage
        assertThat(MatchRules.spellPower(me)).isEqualTo(4);   // 2 + 1 of the talents, 1 of the mage
    }

    @Test
    void thePowersOfTheEndsOfThePathsDoAllTheySay() {
        me.setHero(Hero.WARRIOR);
        me.setTalents(new ArrayList<>(List.of("w_m1a:1", "w_m2a:1", "w_m3a:1", "w_m4a:1", "w_m5a:1", "hero_warrior_reserves:1")));
        assertThat(TalentTree.valid(Hero.WARRIOR, me.getTalents())).isTrue();
        assertThat(MatchRules.hasPower(me, "hero_warrior_reserves")).isTrue();
        assertThat(MatchRules.hasPower(me, "hero_warrior")).isFalse();
        me.setHp(20);
        me.getDeck().add(CardCatalogService.fresh("p1_001", 3));
        me.getDeck().add(CardCatalogService.fresh("p1_002", 3));
        MatchRules.heroPower(game, "player1", "hero_warrior_reserves", null, null, null);
        assertThat(me.getHp()).isEqualTo(23);
        assertThat(me.getHand()).hasSize(2);
    }

    @Test
    void theMagesDamageTalentsRaiseEveryBlowOfASpecial() {
        me.setHero(Hero.MAGE);
        me.setTalents(new ArrayList<>(List.of("m_d1a:2", "m_d2a:1", "m_d3a:2", "m_d4b:1", "m_d5a:1", "hero_mage_firerain:1")));
        Card goblin = onField(enemy, "p2_016"); // 7/7
        MatchRules.heroPower(game, "player1", "hero_mage_firerain", null, null, null);
        assertThat(goblin.getDefense()).isEqualTo(7 - 6);              // 2, +3 of the talents, +1 of the mage
        assertThat(enemy.getHp()).isEqualTo(30 - (3 + 4) - 3);         // the face, and the burn of the first power
    }

    @Test
    void aSpecialWithoutTheWholePathCountsForNothing() {
        assertThat(TalentTree.valid(Hero.ARCHER, List.of("a_m1a:1", "hero_archer_ambush:1"))).isFalse();
        assertThat(TalentTree.signaturePower(Hero.ARCHER, List.of("a_m1a:1", "hero_archer_ambush:1"))).isEqualTo("hero_archer");
    }

    @Test
    void cardEffectsHitHarder() {
        me.setHero(Hero.WARRIOR);
        me.setTalents(new ArrayList<>(List.of("w_d1b:2")));
        Card goblin = onField(enemy, "p2_016"); // 7/7
        int life = goblin.getDefense();
        Card slinger = inHand(me, "p1_002"); // 2 damage to the enemy unit with the most attack on arriving
        MatchRules.playCard(game, "player1", slinger.getUniqueId(), null, null);
        assertThat(goblin.getDefense()).isEqualTo(life - 4);
    }

    @Test
    void theManaPathLowersTheCostsButNeverUnderOne() {
        me.setHero(Hero.MAGE);
        me.setTalents(new ArrayList<>(List.of("m_m1b:2", "m_m2a:1")));
        assertThat(MatchRules.costOf(CardCatalogService.fresh("p1_048", 0), me)).isEqualTo(5); // a spell of 6
        assertThat(MatchRules.costOf(CardCatalogService.fresh("p1_041", 0), me)).isEqualTo(1); // a spell of 1
        assertThat(MatchRules.costOf(CardCatalogService.fresh("p1_024", 0), me)).isEqualTo(7); // a unit of 9
        assertThat(MatchRules.costOf(CardCatalogService.fresh("p1_016", 0), me)).isEqualTo(6); // a unit of 6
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
        me.setTalents(new ArrayList<>(List.of("a_d1b:2", "a_d2a:1", "a_d3b:1", "a_d4a:1")));
        Card goblin = onField(enemy, "p2_031"); // 2 defense
        MatchRules.heroPower(game, "player1", "hero_archer_pierce", goblin.getUniqueId(), false, null);
        assertThat(MatchRules.field(enemy)).isEmpty();
        assertThat(enemy.getHp()).isEqualTo(30 - (5 - 2)); // 4 + 1 of the talent, 2 taken by the goblin
    }

    @Test
    void everySpellBurnsTheEnemyHero() {
        me.setHero(Hero.MAGE);
        me.setTalents(new ArrayList<>(List.of("m_d1a:2", "m_d2c:2")));
        cast("p1_045", onField(enemy, "p1_016"), false);
        assertThat(enemy.getHp()).isEqualTo(30 - 2);
    }

    @Test
    void thePowersPayLessAndTheFirstOfTheTurnBurnsTheHero() {
        me.setHero(Hero.ARCHER);
        me.getHeroPowers().addAll(List.of("p1_call", "p1_fireblast"));
        int full = MatchRules.powerCost("p1_fireblast", me);
        me.setTalents(new ArrayList<>(List.of("a_m1a:1", "a_m2a:1", "a_m3a:1", "a_d1a:2", "a_d2a:1", "a_d3a:1")));
        assertThat(TalentTree.valid(Hero.ARCHER, me.getTalents())).isTrue();
        assertThat(MatchRules.powerCost("p1_fireblast", me)).isEqualTo(full - 1);
        MatchRules.heroPower(game, "player1", "p1_call", null, null, null);
        assertThat(enemy.getHp()).as("the first power of the turn").isEqualTo(30 - 3);
        MatchRules.heroPower(game, "player1", "p1_fireblast", null, true, null);
        assertThat(enemy.getHp()).as("the second one only does its own work").isEqualTo(27 - 5);
    }

    // ── 23 December 2026: shields, silence, theft and the end of every unit (the same cases in newCards.test.mjs)

    @Test
    void whoIsShieldedTakesNoDamageUntilTheOwnerPlaysAgain() {
        Card mate = onField(me, "p1_004");
        cast("p1_060", null, false); // Muralha de Fé
        int life = mate.getDefense();
        MatchRules.endTurn(game, "player1");
        Card foe = onField(enemy, "p2_013");
        MatchRules.attack(game, "player2", foe.getUniqueId(), mate.getUniqueId(), false);
        assertThat(mate.getDefense()).isEqualTo(life);
        MatchRules.endTurn(game, "player2");
        assertThat(mate.getEffects()).doesNotContain("SHIELDED");
    }

    @Test
    void silenceTakesEveryEffectAndTheBlowComesAfter() {
        Card guard = onField(enemy, "p2_004"); // Taunt
        guard.setDefense(20);
        cast("p2_060", guard, false); // Mordaça Tumular
        assertThat(guard.getEffects()).isEmpty();
        assertThat(guard.getDefense()).isEqualTo(15);
    }

    @Test
    void theStolenUnitChangesSidesAndWaits() {
        Card prey = onField(enemy, "p2_013");
        cast("p2_065", prey, false); // Dominação
        assertThat(MatchRules.field(enemy)).isEmpty();
        assertThat(MatchRules.field(me)).containsExactly(prey);
        assertThat(prey.getCanAttack()).isFalse();
    }

    @Test
    void theLastJudgmentSweepsBothSidesAndLeavesTwoSoldiers() {
        onField(me, "p1_004");
        onField(enemy, "p2_013");
        onField(enemy, "p2_004");
        cast("p1_067", null, false);
        assertThat(MatchRules.field(enemy)).isEmpty();
        assertThat(MatchRules.field(me)).hasSize(2).allMatch(c -> c.getCardId().equals("p1_t01"));
    }

    @Test
    void theWeakeningTakesAttackNeverBelowNothing() {
        Card goblin = onField(enemy, "p2_002");
        int attack = goblin.getAttack();
        cast("p2_058", null, false); // Mau-Olhado
        assertThat(goblin.getAttack()).isEqualTo(Math.max(0, attack - 1));
        assertThat(enemy.getHp()).isEqualTo(28);
    }
}
