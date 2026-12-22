package com.neverlucky.login.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.FriendService;
import com.neverlucky.login.service.GameService;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** A match invite goes only to a friend, once, and nobody can flood the others with them. */
@SpringBootTest
class InviteRulesTest {

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private FriendService friends;
    @Autowired private GameService games;
    @Autowired private JwtUtil jwt;
    @Autowired private ObjectMapper json;
    @Autowired @Qualifier("requestMappingHandlerMapping") private RequestMappingHandlerMapping mappings;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    private User player() {
        User user = new User();
        user.setUsername("inv" + UUID.randomUUID().toString().substring(0, 10));
        user.setPassword("senha-forte-1");
        return users.register(user);
    }

    private User friendOf(User me) {
        User other = player();
        friends.acceptFriendRequest(friends.sendFriendRequest(me, other).orElseThrow().getId(), other);
        return other;
    }

    private MockHttpServletResponse invite(User from, User to) throws Exception {
        return http.perform(post("/api/game/invite/" + to.getId())
                .header("Authorization", "Bearer " + jwt.generateToken(from.getUsername()))).andReturn().getResponse();
    }

    private long gameId(MockHttpServletResponse response) throws Exception {
        return json.readTree(response.getContentAsString()).get("id").asLong();
    }

    @Test
    void onlyAFriendIsInvited() throws Exception {
        User me = player(), stranger = player();

        assertThat(invite(me, stranger).getStatus()).isEqualTo(403);
        assertThat(games.getPendingInvites(stranger.getId())).isEmpty();
        assertThat(invite(me, friendOf(me)).getStatus()).isEqualTo(200);
    }

    @Test
    void nobodyInvitesThemselves() throws Exception {
        User me = player();
        assertThat(invite(me, me).getStatus()).isEqualTo(400);
    }

    @Test
    void theSameFriendInvitedAgainGetsTheSameInvite() throws Exception {
        User me = player(), friend = friendOf(me);

        MockHttpServletResponse first = invite(me, friend), again = invite(me, friend);

        assertThat(again.getStatus()).isEqualTo(200);
        assertThat(gameId(again)).isEqualTo(gameId(first));
        assertThat(games.getPendingInvites(friend.getId())).hasSize(1);
    }

    @Test
    void atMostFiveInvitesWaitAtOnce() throws Exception {
        User me = player();
        for (int i = 0; i < 5; i++) assertThat(invite(me, friendOf(me)).getStatus()).isEqualTo(200);

        User sixth = friendOf(me);
        assertThat(invite(me, sixth).getStatus()).isEqualTo(429);
        assertThat(games.getPendingInvites(sixth.getId())).isEmpty();
    }

    @Test
    void atMostTenInvitesInTenMinutes() throws Exception {
        User me = player();
        for (int round = 0; round < 2; round++) {
            for (int i = 0; i < 5; i++) {
                User friend = friendOf(me);
                MockHttpServletResponse sent = invite(me, friend);
                assertThat(sent.getStatus()).isEqualTo(200);
                games.declineInvite(gameId(sent), friend.getId()); // answered: no longer waiting
            }
        }

        assertThat(invite(me, friendOf(me)).getStatus()).isEqualTo(429);
    }

    /**
     * The invite by code is gone. It made a match where the host was the one invited, so whoever came
     * with the code was refused, and no screen called it. POST /invite/code now falls on
     * /invite/{friendId}, which takes only a number.
     */
    @Test
    void theInviteByCodeIsGone() throws Exception {
        List<String> routes = mappings.getHandlerMethods().keySet().stream()
                .flatMap(route -> route.getPatternValues().stream()).toList();
        assertThat(routes).contains("/api/game/invite/{friendId}") // the routes of the game, read right
                .noneMatch(route -> route.contains("/invite/code"));

        User me = player();
        http.perform(post("/api/game/invite/code").header("Authorization", "Bearer " + jwt.generateToken(me.getUsername())));
        assertThat(games.getPendingInvites(me.getId())).as("no match where the host invites themselves").isEmpty();
    }
}
