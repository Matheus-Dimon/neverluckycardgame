package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.PlayerState;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Last words always hit the enemy unit with the least life (melee before ranged on a tie, then the
 * order on the field), or the enemy hero when there is none. The same cases are in the frontend's
 * tests/rules.test.mjs, so that the solo reducer and the server agree.
 */
class DeathrattleParityTest {

    private final Game game = new Game();
    private final PlayerState me = player(), enemy = player();

    @Test
    void hitsTheEnemyUnitWithTheLeastLife() {
        Card archer = put(me, unit("archer", Card.UnitType.ARCHER, 5, 3));
        put(me, unit("big", Card.UnitType.WARRIOR, 1, 9));
        put(me, unit("small", Card.UnitType.WARRIOR, 1, 4));
        Card dying = put(enemy, last(unit("dying", Card.UnitType.ARCHER, 1, 2), 2));

        MatchRules.resolveCardCombat(archer, dying, me, enemy, game);
        // the archer itself has the least life (3) and takes the 2
        assertThat(lives(me)).containsExactly("big:9", "small:4", "archer:1");
        assertThat(enemy.getGraveyard()).extracting(Card::getUniqueId).containsExactly("dying");
    }

    @Test
    void onATieMeleeBeforeRanged() {
        Card archer = put(me, unit("archer", Card.UnitType.ARCHER, 5, 3));
        put(me, unit("guard", Card.UnitType.WARRIOR, 1, 3));
        Card dying = put(enemy, last(unit("dying", Card.UnitType.ARCHER, 1, 2), 1));

        MatchRules.resolveCardCombat(archer, dying, me, enemy, game);
        assertThat(lives(me)).containsExactly("guard:2", "archer:3");
    }

    @Test
    void withNoUnitTheHeroIsHit() {
        Card dying = put(enemy, last(unit("dying", Card.UnitType.ARCHER, 1, 2), 3));

        MatchRules.damageUnit(dying, 4, enemy, me, game);
        assertThat(me.getHp()).isEqualTo(27);
    }

    @Test
    void aChainPicksAgainAndNeverTheDead() {
        Card archer = put(me, unit("archer", Card.UnitType.ARCHER, 5, 6));
        put(me, last(unit("frail", Card.UnitType.WARRIOR, 1, 2), 4));
        Card dying = put(enemy, last(unit("dying", Card.UnitType.ARCHER, 1, 2), 2));
        put(enemy, unit("tough", Card.UnitType.WARRIOR, 1, 7));

        MatchRules.resolveCardCombat(archer, dying, me, enemy, game);
        assertThat(lives(me)).containsExactly("archer:6");
        assertThat(lives(enemy)).containsExactly("tough:3");
    }

    @Test
    void aDestroyedUnitStillSpeaks() { // as SPELL_DESTROY does
        put(me, unit("mine", Card.UnitType.WARRIOR, 1, 5));
        Card dying = put(enemy, last(unit("dying", Card.UnitType.WARRIOR, 1, 20), 2));

        MatchRules.bury(dying, enemy, game);
        MatchRules.triggerDeathrattle(dying, me, enemy, game);
        assertThat(lives(enemy)).isEmpty();
        assertThat(lives(me)).containsExactly("mine:3");
    }

    @Test
    void aUnitKilledByTheCounterattackSpeaks() {
        Card bold = put(me, last(unit("bold", Card.UnitType.WARRIOR, 1, 2), 3));
        Card wall = put(enemy, unit("wall", Card.UnitType.WARRIOR, 4, 9));
        put(enemy, unit("weak", Card.UnitType.ARCHER, 1, 3));

        MatchRules.resolveCardCombat(bold, wall, me, enemy, game);
        assertThat(lives(me)).isEmpty();
        assertThat(lives(enemy)).containsExactly("wall:8");
    }

    @Test
    void areaDamageKillsWithoutLastWords() {
        put(me, unit("mine", Card.UnitType.WARRIOR, 1, 5));
        put(enemy, last(unit("dying", Card.UnitType.WARRIOR, 1, 2), 2));

        MatchRules.damageAll(enemy, 3, game);
        assertThat(lives(enemy)).isEmpty();
        assertThat(lives(me)).containsExactly("mine:5");
    }

    @Test
    void immunityOfTheFirstTurnDoesNotStopLastWords() {
        Card archer = put(me, unit("archer", Card.UnitType.ARCHER, 5, 9));
        Card fresh = put(me, unit("fresh", Card.UnitType.WARRIOR, 1, 4));
        fresh.setImmuneFirstTurn(true);
        Card dying = put(enemy, last(unit("dying", Card.UnitType.ARCHER, 1, 2), 2));

        MatchRules.resolveCardCombat(archer, dying, me, enemy, game);
        assertThat(lives(me)).containsExactly("fresh:2", "archer:9");
    }

    private static PlayerState player() {
        PlayerState ps = new PlayerState();
        ps.setHp(30);
        ps.setArmor(0);
        ps.setMeleeField(new ArrayList<>());
        ps.setRangedField(new ArrayList<>());
        ps.setGraveyard(new ArrayList<>());
        ps.setHand(new ArrayList<>());
        ps.setDeck(new ArrayList<>());
        return ps;
    }

    private static Card unit(String id, Card.UnitType type, int attack, int defense) {
        Card c = new Card();
        c.setUniqueId(id);
        c.setCardId(id);
        c.setUnitType(type);
        c.setAttack(attack);
        c.setDefense(defense);
        c.setEffects(new ArrayList<>());
        return c;
    }

    private static Card last(Card c, int damage) {
        c.getEffects().add("DEATHRATTLE_DAMAGE_" + damage);
        return c;
    }

    private static Card put(PlayerState ps, Card c) {
        (c.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField()).add(c);
        return c;
    }

    private static List<String> lives(PlayerState ps) {
        return MatchRules.field(ps).stream().map(c -> c.getUniqueId() + ":" + c.getDefense()).toList();
    }
}
