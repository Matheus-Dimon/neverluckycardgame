package com.neverlucky.login.service;

import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.Preset;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.PresetRepository;
import com.neverlucky.login.repository.UserRepository;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * The setup of an online match follows the rules of a saved one (PresetService), whatever the
 * client sends: the screens only offer the legal choices, a forged request must not do more.
 */
@SpringBootTest
class SetupCheatsTest {

    private static final List<String> PASSIVES = List.of("passive_hp_hero", "passive_atk_boost", "passive_hp_boost");
    private static final List<String> POWERS = List.of("p1_draw", "p1_armor", "p1_call");
    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();

    @Autowired private GameService games;
    @Autowired private UserRepository users;
    @Autowired private PresetRepository presetRepository;

    private Long ana, bia, game;

    @BeforeEach
    void match() {
        ana = user();
        bia = user();
        game = games.createQueueGame(ana, bia).getId();
    }

    @Test
    void passivesAreThreeDifferentOnesOfTheList() {
        refused(() -> games.selectPassiveSkills(game, "player1", null, ana));
        refused(() -> games.selectPassiveSkills(game, "player1",
                List.of("passive_hp_boost", "passive_hp_boost", "passive_hp_boost"), ana));
        refused(() -> games.selectPassiveSkills(game, "player1",
                List.of("passive_hp_boost", "passive_hp_boost_p2", "passive_atk_boost"), ana)); // the other side's copy
        refused(() -> games.selectPassiveSkills(game, "player1",
                List.of("passive_hp_boost", "passive_atk_boost", "passive_does_not_exist"), ana));
        refused(() -> games.selectPassiveSkills(game, "player1",
                List.of("passive_hp_boost", "passive_atk_boost", "passive_hp_hero", "passive_card_draw"), ana));
        assertThat(games.getGame(game).getPlayer1PassiveSkillsComplete()).isFalse();

        games.selectPassiveSkills(game, "player1", PASSIVES, ana);
        assertThat(games.getGame(game).getPlayer1PassiveSkillsComplete()).isTrue();
    }

    @Test
    void theDeckIsOneAPlayerCouldSave() {
        bothChosePassives();

        refused(() -> games.selectDeck(game, "player1", null, ana));
        refused(() -> games.selectDeck(game, "player1", Collections.nCopies(15, "p1_027"), ana)); // 15 legendaries
        refused(() -> games.selectDeck(game, "player1", fourCopies(), ana));
        refused(() -> games.selectDeck(game, "player1", replaced(DECK, "p1_t01"), ana)); // a token
        refused(() -> games.selectDeck(game, "player1", replaced(DECK, "p2_001"), ana)); // the other side's card
        refused(() -> games.selectDeck(game, "player1", replaced(DECK, "p2_067"), ana)); // the last of them that is not shared
        refused(() -> games.selectDeck(game, "player1", replaced(DECK, "p2_t01"), ana));
        refused(() -> games.selectDeck(game, "player1", replaced(DECK, null), ana));
        assertThat(games.getGame(game).getPlayer1DeckComplete()).isFalse();

        games.selectDeck(game, "player1", DECK, ana);
        assertThat(games.getGame(game).getPlayer1DeckComplete()).isTrue();
    }

    @Test
    void powersAreThreeDifferentOnesAndNeverAHerosOwn() {
        bothChosePassives();
        games.selectDeck(game, "player1", DECK, ana);
        games.selectDeck(game, "player2", DECK, bia);

        refused(() -> games.selectHeroPowers(game, "player1", null, ana));
        refused(() -> games.selectHeroPowers(game, "player1", List.of("p1_fireblast", "p2_fireblast", "p1_armor"), ana));
        refused(() -> games.selectHeroPowers(game, "player1", List.of("p1_hero_warrior", "p1_draw", "p1_armor"), ana));
        refused(() -> games.selectHeroPowers(game, "player1", List.of("p1_draw", "p1_draw", "p1_armor"), ana));
        refused(() -> games.selectHeroPowers(game, "player1", List.of("p2_draw", "p1_call", "p1_armor"), ana));
        assertThat(games.getGame(game).getPlayer1HeroPowersComplete()).isFalse();
        assertThatThrownBy(() -> HeroPower.requireChoosable("p1_hero_warrior")).isInstanceOf(IllegalArgumentException.class);

        games.selectHeroPowers(game, "player1", POWERS, ana);
        assertThat(games.getGame(game).getPlayer1HeroPowersComplete()).isTrue();
    }

    @Test
    void aPresetSavedUnderOlderRulesIsCheckedAgain() {
        Preset preset = new Preset();
        preset.setUserId(ana);
        preset.setSlot(1);
        preset.setName("Antigo");
        preset.setHero(Hero.MAGE);
        preset.setHeroPowers(POWERS);
        // Straight into the table, as an older version could have left it
        preset.setPassiveSkills(List.of("passive_hp_boost", "passive_hp_boost", "passive_atk_boost"));
        preset.setDeckCards(DECK);
        presetRepository.saveAndFlush(preset);
        refused(() -> games.usePreset(game, "player1", 1, null, ana));

        preset.setPassiveSkills(PASSIVES);
        preset.setDeckCards(fourCopies());
        presetRepository.saveAndFlush(preset);
        refused(() -> games.usePreset(game, "player1", 1, null, ana));

        assertThat(games.getGame(game).getPlayer1PassiveSkillsComplete()).isFalse();
        assertThat(games.getGame(game).getPlayer1DeckComplete()).isFalse();
    }

    private void bothChosePassives() {
        games.selectPassiveSkills(game, "player1", PASSIVES, ana);
        games.selectPassiveSkills(game, "player2", PASSIVES, bia);
    }

    private static void refused(ThrowingCallable attempt) {
        assertThatThrownBy(attempt).isInstanceOf(IllegalArgumentException.class);
    }

    /** Four of the same card among 15. */
    private static List<String> fourCopies() {
        List<String> deck = new ArrayList<>(DECK);
        for (int i = 0; i < 3; i++) deck.set(i + 1, deck.get(0));
        return deck;
    }

    private static List<String> replaced(List<String> deck, String card) {
        List<String> copy = new ArrayList<>(deck);
        copy.set(7, card);
        return copy;
    }

    private Long user() {
        User user = new User();
        user.setUsername("cheat_" + UUID.randomUUID().toString().substring(0, 12));
        user.setPassword("unused");
        return users.save(user).getId();
    }
}
