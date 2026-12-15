package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Hero;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The passive of each hero, on the units it puts on the field (mirrors heroBonus in constants.js). */
class HeroPassiveTest {

    private final CardCatalogService catalog = new CardCatalogService();

    private Card played(String id, Hero hero) {
        Card card = catalog.buildCard(id, 1);
        GameService.heroPassive(card, hero);
        return card;
    }

    @Test
    void theWarriorsUnitsGetOneMoreDefense() {
        assertThat(played("p1_001", Hero.WARRIOR).getDefense()).isEqualTo(5);  // 2/4
        assertThat(played("p1_003", Hero.WARRIOR).getDefense()).isEqualTo(4);  // a cleric too
        assertThat(played("p1_001", Hero.WARRIOR).getAttack()).isEqualTo(2);
    }

    @Test
    void theArchersRangedAttackersGetOneMoreAttackButNotTheHealersNorTheMelee() {
        assertThat(played("p1_002", Hero.ARCHER).getAttack()).isEqualTo(3);   // archer 2/2
        assertThat(played("p1_001", Hero.ARCHER).getAttack()).isEqualTo(2);   // warrior
        Card cleric = played("p1_003", Hero.ARCHER);
        assertThat(cleric.getAttack()).isZero();
        assertThat(cleric.getHealValue()).isEqualTo(3);
    }

    @Test
    void theMagesHealersHealOneMore() {
        assertThat(played("p1_003", Hero.MAGE).getHealValue()).isEqualTo(4);  // heals 3
        assertThat(played("p1_002", Hero.MAGE).getAttack()).isEqualTo(2);
        assertThat(played("p1_002", Hero.MAGE).getHealValue()).isNull();
    }

    @Test
    void withoutAHeroNothingChanges() {
        Card card = played("p2_001", null);
        assertThat(card.getAttack()).isEqualTo(3);
        assertThat(card.getDefense()).isEqualTo(3);
    }
}
