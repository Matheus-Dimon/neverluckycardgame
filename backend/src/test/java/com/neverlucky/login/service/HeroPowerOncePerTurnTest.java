package com.neverlucky.login.service;

import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Each hero power works once per turn, no matter how much mana is left. */
@SpringBootTest
class HeroPowerOncePerTurnTest {

    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();

    @Autowired private GameService games;
    @Autowired private UserRepository users;

    private Long ana, game;

    @BeforeEach
    void gameInProgress() {
        ana = user();
        game = games.createQueueGame(ana, user()).getId();
        for (String player : List.of("player1", "player2"))
            games.selectPassiveSkills(game, player, List.of("passive_hp_boost", "passive_atk_boost", "passive_hp_hero"), ana);
        for (String player : List.of("player1", "player2"))
            games.selectDeck(game, player, DECK, ana); // 15 different cards: only powers are used here
        for (String player : List.of("player1", "player2"))
            games.selectHeroPowers(game, player, List.of("p1_armor", "p1_mana_boost", "p1_call"), ana);
        games.chooseTurn(game, "player1", true, ana);
        games.chooseTurn(game, "player2", false, ana);
    }

    @Test
    void samePowerIsRefusedTheSecondTime() {
        assertThat(use("p1_armor").getPlayer1State().getArmor()).isEqualTo(5);

        assertThatThrownBy(() -> use("p1_armor")).isInstanceOf(IllegalStateException.class);
        assertThat(games.getGame(game).getPlayer1State().getArmor()).isEqualTo(5);
    }

    @Test
    void usingOnePowerLeavesTheOtherAvailable() {
        use("p1_armor");

        assertThat(use("p1_mana_boost").getPlayer1State().getUsedHeroPowers())
                .containsExactly("p1_armor", "p1_mana_boost");
        assertThatThrownBy(() -> use("p1_mana_boost")).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void powersComeBackOnTheNextTurn() {
        use("p1_armor");
        games.endTurn(game, "player1", ana);
        games.endTurn(game, "player2", ana);

        assertThat(games.getGame(game).getPlayer1State().getUsedHeroPowers()).isEmpty();
        assertThat(use("p1_armor").getPlayer1State().getArmor()).isEqualTo(10);
    }

    private GameDTO use(String power) {
        return games.useHeroPower(game, "player1", power, null, null, null, ana);
    }

    private Long user() {
        User user = new User();
        user.setUsername("power_" + UUID.randomUUID());
        user.setPassword("unused");
        return users.save(user).getId();
    }
}
