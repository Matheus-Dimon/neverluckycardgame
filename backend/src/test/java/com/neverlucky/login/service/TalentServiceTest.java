package com.neverlucky.login.service;

import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class TalentServiceTest {

    @Autowired private TalentService talents;
    @Autowired private UserRepository users;

    private Long ana, bia;

    @BeforeEach
    void players() {
        ana = user();
        bia = user();
    }

    @Test
    void eachHeroKeepsItsOwnTreeInOneAccountOnly() {
        List<String> warrior = TalentTree.defaultBuild(Hero.WARRIOR), mage = TalentTree.defaultBuild(Hero.MAGE);
        talents.save(ana, Hero.WARRIOR, List.of("w_ranks:1"));
        talents.save(ana, Hero.WARRIOR, warrior); // replaces, never adds a second one
        talents.save(ana, Hero.MAGE, mage);

        assertThat(talents.list(ana)).hasSize(2).containsEntry(Hero.WARRIOR, warrior).containsEntry(Hero.MAGE, mage);
        assertThat(talents.list(bia)).isEmpty();
    }

    @Test
    void takingEveryPointBackIsSavedToo() {
        talents.save(ana, Hero.ARCHER, TalentTree.defaultBuild(Hero.ARCHER));
        talents.save(ana, Hero.ARCHER, List.of());
        assertThat(talents.list(ana)).containsEntry(Hero.ARCHER, List.of());
    }

    @Test
    void aTreeThatBreaksTheRulesIsRefusedAndTheOldOneStays() {
        talents.save(ana, Hero.WARRIOR, List.of("w_ranks:1"));
        for (List<String> bad : List.of(List.of("w_warlord:1"), List.of("m_mind:1"), List.of("w_ranks:9"), List.of("lixo")))
            assertThatThrownBy(() -> talents.save(ana, Hero.WARRIOR, bad)).isInstanceOf(IllegalArgumentException.class);
        assertThat(talents.list(ana)).containsEntry(Hero.WARRIOR, List.of("w_ranks:1"));
    }

    private Long user() {
        User user = new User();
        user.setUsername("t" + UUID.randomUUID().toString().replace("-", "").substring(0, 12));
        user.setPassword("x");
        return users.save(user).getId();
    }
}
