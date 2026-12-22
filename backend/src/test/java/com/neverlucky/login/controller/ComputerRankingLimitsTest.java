package com.neverlucky.login.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.MutableClock;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.Duration;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * The Challenge and the Dungeon are played in the browser and the server is told how they ended:
 * what it is told must be possible, and the wins come no faster than they could be played.
 */
@SpringBootTest
class ComputerRankingLimitsTest {

    @TestConfiguration
    static class TestClock {
        @Bean
        @Primary
        MutableClock testClock() {
            return new MutableClock();
        }
    }

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private JwtUtil jwt;
    @Autowired private ObjectMapper json;
    @Autowired private MutableClock clock;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    private String player() {
        User user = new User();
        user.setUsername("cpu" + UUID.randomUUID().toString().substring(0, 10));
        user.setPassword("senha-forte-1");
        return users.register(user).getUsername();
    }

    private MockHttpServletResponse send(String player, String path, String body) throws Exception {
        return http.perform(post(path).header("Authorization", "Bearer " + jwt.generateToken(player))
                .contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse();
    }

    private MockHttpServletResponse challenge(String player, int level, boolean won, int life, int rounds) throws Exception {
        return send(player, "/api/progress/challenge/result",
                "{\"level\":" + level + ",\"won\":" + won + ",\"life\":" + life + ",\"rounds\":" + rounds + "}");
    }

    private JsonNode body(MockHttpServletResponse response) throws Exception {
        return json.readTree(response.getContentAsString());
    }

    @Test
    void lifeAndRoundsOutOfRangeAreRefused() throws Exception {
        String me = player();

        // So many rounds that the score went around the int and came back as millions of points
        assertThat(challenge(me, 1, true, 30, 823_741_829).getStatus()).isEqualTo(400);
        assertThat(challenge(me, 1, true, 5_000, 5).getStatus()).isEqualTo(400);
        assertThat(challenge(me, 1, true, 30, 1_001).getStatus()).isEqualTo(400);

        MockHttpServletResponse fair = challenge(me, 1, true, 30, 5);
        assertThat(fair.getStatus()).isEqualTo(200);
        assertThat(body(fair).get("gained").asLong()).isEqualTo(180); // 100 + 30 of life + 50 of speed
    }

    @Test
    void theImportStopsAtTheLastRival() throws Exception {
        JsonNode far = body(send(player(), "/api/progress/challenge/import", "{\"level\":100,\"best\":100}"));
        assertThat(far.get("best").asInt()).isEqualTo(10);
        assertThat(far.get("level").asInt()).isEqualTo(10);

        JsonNode near = body(send(player(), "/api/progress/challenge/import", "{\"level\":3,\"best\":4}"));
        assertThat(near.get("best").asInt()).isEqualTo(4);
        assertThat(near.get("level").asInt()).isEqualTo(3);
    }

    @Test
    void challengeWinsComeNoFasterThanTheyCanBePlayed() throws Exception {
        String me = player();
        // A few in a row pass: results kept in the device while the server slept arrive together
        for (int level = 1; level <= 3; level++)
            assertThat(challenge(me, level, true, 30, 6).getStatus()).as("level " + level).isEqualTo(200);

        assertThat(challenge(me, 4, true, 30, 6).getStatus()).isEqualTo(429);
        assertThat(challenge(me, 4, false, 0, 6).getStatus()).as("a defeat is always taken").isEqualTo(200);

        clock.advance(Duration.ofMinutes(1));
        assertThat(challenge(me, 4, true, 30, 6).getStatus()).isEqualTo(200);
    }

    @Test
    void theDungeonFollowsTheSamePace() throws Exception {
        String me = player();
        long run = body(send(me, "/api/rogue/start", "{\"hero\":\"MAGE\"}")).get("run").get("id").asLong();
        for (int floor = 1; floor <= 3; floor++)
            assertThat(send(me, "/api/rogue/result", "{\"runId\":" + run + ",\"floor\":" + floor
                    + ",\"won\":true,\"life\":30,\"rounds\":6}").getStatus()).as("floor " + floor).isEqualTo(200);

        assertThat(send(me, "/api/rogue/result", "{\"runId\":" + run + ",\"floor\":4,\"won\":true,\"life\":30,\"rounds\":6}")
                .getStatus()).isEqualTo(429);
    }
}
