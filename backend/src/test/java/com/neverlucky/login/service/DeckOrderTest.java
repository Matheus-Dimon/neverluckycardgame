package com.neverlucky.login.service;

import com.neverlucky.login.dto.CardDTO;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.model.PlayerState;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/** The core rule of the game: no luck. Cards are drawn exactly in the order the player chose. */
@SpringBootTest
class DeckOrderTest {

    @Autowired private GameService games;
    @Autowired private UserRepository users;
    @Autowired private EntityManagerFactory entityManagerFactory;

    /**
     * H2 happens to return rows by id, so it cannot reproduce the shuffling seen on PostgreSQL.
     * This checks the cause instead: the query itself must ask for an order.
     */
    @Test
    void everyPileIsLoadedWithAnExplicitOrder() {
        for (String pile : List.of("deck", "hand", "meleeField", "rangedField", "graveyard"))
            assertThat(entityManagerFactory.unwrap(SessionFactoryImplementor.class).getMappingMetamodel()
                    .getCollectionDescriptor(PlayerState.class.getName() + "." + pile).hasOrdering()).as(pile).isTrue();
    }

    @Test
    void cardsAreDrawnInTheChosenOrder() {
        Long ana = user("order_ana"), bia = user("order_bia");
        Long game = games.createQueueGame(ana, bia).getId();
        List<String> chosen = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", 16 - i)).toList();
        List<String> passives = List.of("passive_hp_boost", "passive_atk_boost", "passive_hp_hero");
        List<String> powers = List.of("p1_armor", "p1_draw", "p1_call");
        for (String player : List.of("player1", "player2")) games.selectPassiveSkills(game, player, passives, ana);
        for (String player : List.of("player1", "player2")) games.selectDeck(game, player, chosen, ana);
        for (String player : List.of("player1", "player2")) games.selectHeroPowers(game, player, powers, ana);
        games.chooseTurn(game, "player1", true, ana);
        games.chooseTurn(game, "player2", false, ana);

        List<String> drawn = new ArrayList<>();
        GameDTO state = games.getGameForPlayer(game, ana);
        assertThat(hand(state)).containsExactlyInAnyOrderElementsOf(chosen.subList(0, 4));
        drawn.addAll(chosen.subList(0, 4));
        while (drawn.size() < chosen.size()) {
            games.endTurn(game, "player1", ana);
            List<String> fresh = new ArrayList<>(hand(games.endTurn(game, "player2", ana)));
            fresh.removeAll(drawn);
            assertThat(fresh).hasSize(1);
            drawn.addAll(fresh);
        }
        assertThat(drawn).isEqualTo(chosen);
    }

    private List<String> hand(GameDTO game) {
        return game.getPlayer1State().getHand().stream().map(CardDTO::getCardId).toList();
    }

    private Long user(String name) {
        User user = new User();
        user.setUsername(name);
        user.setPassword("unused");
        return users.save(user).getId();
    }
}
