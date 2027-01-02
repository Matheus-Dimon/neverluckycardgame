package com.neverlucky.login.service;

import com.neverlucky.login.model.PlayerState;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Armazenamento: 2 mana now for 2 more max mana, never past 10. */
class StoragePowerTest {

    private PlayerState player(int mana, int maxMana) {
        PlayerState ps = new PlayerState();
        ps.setMana(mana);
        ps.setMaxMana(maxMana);
        return ps;
    }

    @Test
    void costsThreeAndGivesOneMaxMana() {
        assertThat(HeroPower.of("p1_storage").cost()).isEqualTo(3);
        PlayerState ps = player(1, 3);

        MatchRules.applyHeroPower("p1_storage", HeroPower.of("p1_storage").amount(), ps, player(0, 0), null, null, null, null);

        assertThat(ps.getMaxMana()).isEqualTo(4);
        assertThat(ps.getMana()).isEqualTo(1); // what is left this turn does not change
    }

    @Test
    void neverPassesTen() {
        PlayerState ps = player(0, 9);

        MatchRules.applyHeroPower("p2_storage", 2, ps, player(0, 0), null, null, null, null);

        assertThat(ps.getMaxMana()).isEqualTo(10);
    }
}
