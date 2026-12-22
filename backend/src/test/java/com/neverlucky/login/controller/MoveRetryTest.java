package com.neverlucky.login.controller;

import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.model.Game.Turn;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.GameService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A move sent again after the connection dropped is never made twice. */
@SpringBootTest
class MoveRetryTest {

    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private GameService games;
    @Autowired private UserRepository users;
    @Autowired private JwtUtil jwt;

    private MockMvc http;
    private User ana, bia;
    private Long game;

    @BeforeEach
    void playing() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        ana = user();
        bia = user();
        game = games.createQueueGame(ana.getId(), bia.getId()).getId();
        for (String p : List.of("player1", "player2")) {
            games.selectPassiveSkills(game, p, List.of("passive_hp_boost", "passive_atk_boost", "passive_hp_hero"), ana.getId());
            games.selectDeck(game, p, DECK, ana.getId()); // 15 different cards: only turns are played here
            games.selectHeroPowers(game, p, List.of("p1_armor", "p1_draw", "p1_call"), ana.getId());
        }
        games.chooseTurn(game, "player2", false, bia.getId());
        games.chooseTurn(game, "player1", true, ana.getId()); // Ana starts
    }

    @Test
    void theSameEndOfTurnTwiceEndsOneTurn() throws Exception {
        GameDTO before = games.getGameForPlayer(game, ana.getId());
        assertThat(before.getTurn()).isEqualTo(Turn.PLAYER1);
        String moveId = UUID.randomUUID().toString();

        endTurn(ana, moveId).andExpect(status().isOk());
        endTurn(ana, moveId).andExpect(status().isOk()); // the retry: answered, not refused, not made

        GameDTO after = games.getGameForPlayer(game, ana.getId());
        assertThat(after.getTurn()).isEqualTo(Turn.PLAYER2);
        assertThat(after.getTurnCount()).as("a round, not a turn: the same round").isEqualTo(before.getTurnCount());
        assertThat(after.getRevision()).isEqualTo(before.getRevision() + 1);
    }

    @Test
    void aNewMoveIsStillCheckedByTheRules() throws Exception {
        endTurn(ana, UUID.randomUUID().toString()).andExpect(status().isOk());
        endTurn(ana, UUID.randomUUID().toString()).andExpect(status().isForbidden()); // not her turn any more
        endTurn(ana, null).andExpect(status().isForbidden()); // an old client, without ids
    }

    @Test
    void aRefusedMoveIsNotRemembered() throws Exception {
        String moveId = UUID.randomUUID().toString();
        endTurn(bia, moveId).andExpect(status().isForbidden()); // not Bia's turn yet
        endTurn(ana, UUID.randomUUID().toString()).andExpect(status().isOk());
        endTurn(bia, moveId).andExpect(status().isOk()); // now it is, and the same id is made
        assertThat(games.getGameForPlayer(game, ana.getId()).getTurn()).isEqualTo(Turn.PLAYER1);
    }

    private org.springframework.test.web.servlet.ResultActions endTurn(User who, String moveId) throws Exception {
        var request = post("/api/game/" + game + "/end-turn").header("Authorization", "Bearer " + jwt.generateToken(who.getUsername()));
        if (moveId != null) request.header("X-Move-Id", moveId);
        return http.perform(request);
    }

    private User user() {
        User user = new User();
        user.setUsername("move_" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
        user.setPassword("unused");
        return users.save(user);
    }
}
