package com.neverlucky.login.portal;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The portal's news and polls: who reads, who votes, who writes. */
@SpringBootTest(properties = "admin.usernames=" + PortalTest.ADMIN)
class PortalTest {

    static final String ADMIN = "portalboss";

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private JwtUtil jwt;
    @Autowired private PortalPollVoteRepository votes;
    @Autowired private PortalNewsRepository news;
    @Autowired private ObjectMapper json;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        if (users.findByUsername(ADMIN) == null) register(ADMIN);
    }

    // ── votes ───────────────────────────────────────────────────────────

    @Test
    void anAccountVotesOnceAndMayChangeItsVote() throws Exception {
        JsonNode poll = createPoll(true, "Primeira?", "First?", "A", "B", "C");
        long id = poll.get("id").asLong();
        long a = poll.get("options").get(0).get("id").asLong(), b = poll.get("options").get(1).get("id").asLong();
        String player = register("voter");

        vote(player, id, a).andExpect(status().isOk())
                .andExpect(jsonPath("$.myOption").value(a)).andExpect(jsonPath("$.total").value(1));
        // The same vote again changes nothing
        vote(player, id, a).andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1));
        // Another option moves the vote: still one vote
        vote(player, id, b).andExpect(status().isOk())
                .andExpect(jsonPath("$.myOption").value(b)).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.options[0].votes").value(0)).andExpect(jsonPath("$.options[1].votes").value(1))
                .andExpect(jsonPath("$.options[1].percent").value(100));
        assertThat(votes.findAll().stream().filter(v -> v.getPollId() == id)).hasSize(1);

        // Read with the account, the poll says what it voted for; read without one, it does not
        read(get("/api/portal/poll").header("Authorization", bearer(player)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id)).andExpect(jsonPath("$.myOption").value(b));
        read(get("/api/portal/poll")).andExpect(status().isOk()).andExpect(jsonPath("$.myOption").doesNotExist())
                .andExpect(jsonPath("$.total").value(1));
    }

    @Test
    void withoutAnAccountThePollIsReadButNotVoted() throws Exception {
        JsonNode poll = createPoll(true, "Visitante?", "Visitor?", "Sim", "Não");
        long id = poll.get("id").asLong();
        long a = poll.get("options").get(0).get("id").asLong();

        read(put("/api/portal/poll/" + id + "/vote").contentType(MediaType.APPLICATION_JSON).content("{\"optionId\":" + a + "}"))
                .andExpect(status().is4xxClientError());
        read(get("/api/portal/poll")).andExpect(status().isOk()).andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.options[0].percent").value(0));
        assertThat(votes.findAll().stream().filter(v -> v.getPollId() == id)).isEmpty();
    }

    @Test
    void aVoteForAnotherPollsOptionOrAClosedPollIsRefused() throws Exception {
        JsonNode old = createPoll(true, "Velha?", "Old?", "X", "Y");
        JsonNode current = createPoll(true, "Nova?", "New?", "Z", "W"); // opening it closed the old one
        String player = register("picky");
        long foreign = old.get("options").get(0).get("id").asLong();

        vote(player, current.get("id").asLong(), foreign).andExpect(status().isBadRequest());
        vote(player, old.get("id").asLong(), foreign).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Poll closed"));
        read(get("/api/portal/poll")).andExpect(jsonPath("$.id").value(current.get("id").asLong()));
    }

    @Test
    void thePercentagesAlwaysAddUpTo100() {
        long[][] cases = { {1, 1, 1}, {2, 1}, {0, 0, 0}, {1, 0, 0, 0, 0}, {7, 3, 5, 1, 1}, {1, 1, 1, 1, 1, 1, 1}, {333, 333, 334} };
        for (long[] each : cases) {
            int[] percents = PortalService.percents(each);
            int sum = Arrays.stream(percents).sum();
            assertThat(sum).as(Arrays.toString(each)).isEqualTo(Arrays.stream(each).sum() == 0 ? 0 : 100);
            for (int i = 0; i < each.length; i++) {
                double exact = Arrays.stream(each).sum() == 0 ? 0 : 100.0 * each[i] / Arrays.stream(each).sum();
                assertThat(Math.abs(percents[i] - exact)).as(Arrays.toString(each)).isLessThan(1.0);
            }
        }
        assertThat(PortalService.percents(new long[] {1, 1, 1})).containsExactly(34, 33, 33);
    }

    // ── news ────────────────────────────────────────────────────────────

    @Test
    void onlyVisibleAndPublishedNewsAreShown() throws Exception {
        String shown = "Shown " + UUID.randomUUID(), hidden = "Hidden " + UUID.randomUUID(), later = "Later " + UUID.randomUUID();
        createNews(shown, true, Instant.now().minus(1, ChronoUnit.HOURS));
        createNews(hidden, false, Instant.now().minus(1, ChronoUnit.HOURS));
        createNews(later, true, Instant.now().plus(2, ChronoUnit.DAYS));

        String body = read(get("/api/portal/news")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(body).contains(shown).doesNotContain(hidden).doesNotContain(later);
        // The admins see every one
        String all = read(get("/api/admin/portal/news").header("Authorization", bearer(ADMIN))).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(all).contains(shown).contains(hidden).contains(later);
    }

    @Test
    void onlyAnAdminWritesNewsAndPolls() throws Exception {
        String player = register("notboss");
        long before = news.count();
        read(post("/api/admin/portal/news").header("Authorization", bearer(player)).contentType(MediaType.APPLICATION_JSON)
                .content(newsBody("Sneaky", true, Instant.now()))).andExpect(status().isForbidden());
        read(post("/api/admin/portal/polls").header("Authorization", bearer(player)).contentType(MediaType.APPLICATION_JSON)
                .content(pollBody(true, "Q?", "Q?", "A", "B"))).andExpect(status().isForbidden());
        read(get("/api/admin/portal/polls").header("Authorization", bearer(player))).andExpect(status().isForbidden());
        read(post("/api/admin/portal/news").contentType(MediaType.APPLICATION_JSON)
                .content(newsBody("Anonymous", true, Instant.now()))).andExpect(status().is4xxClientError());
        assertThat(news.count()).isEqualTo(before);

        // And a poll needs 2 to 8 options, with both languages
        read(post("/api/admin/portal/polls").header("Authorization", bearer(ADMIN)).contentType(MediaType.APPLICATION_JSON)
                .content(pollBody(true, "Q?", "Q?", "Only"))).andExpect(status().isBadRequest());
        read(post("/api/admin/portal/news").header("Authorization", bearer(ADMIN)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"titlePt\":\"Só português\",\"bodyPt\":\"Texto\"}")).andExpect(status().isBadRequest());
    }

    @Test
    void theFirstPollAndTheNewsComeWithTheMigration() throws Exception {
        String sql = Files.readString(Path.of("src/main/resources/db/migration/V22__portal_news_polls.sql"), StandardCharsets.UTF_8);
        assertThat(sql).contains("O que você quer ver primeiro no NeverLucky?")
                .contains("'Play Store'").contains("'Steam'").contains("'Novas cartas'").contains("'Modo torneio'").contains("'Skins lendárias'");
        for (String title : new String[] {"Bonecos 3D esculpidos", "Vozes dos heróis", "Calabouço", "Ranqueada com bots", "Visual por deck"}) {
            assertThat(sql).contains("'" + title + "'");
        }
        assertThat(sql).contains("UNIQUE (poll_id, user_id)");
    }

    // ── helpers ─────────────────────────────────────────────────────────

    private JsonNode createPoll(boolean active, String questionPt, String questionEn, String... labels) throws Exception {
        String body = read(post("/api/admin/portal/polls").header("Authorization", bearer(ADMIN)).contentType(MediaType.APPLICATION_JSON)
                .content(pollBody(active, questionPt, questionEn, labels))).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return json.readTree(body);
    }

    private void createNews(String title, boolean visible, Instant at) throws Exception {
        read(post("/api/admin/portal/news").header("Authorization", bearer(ADMIN)).contentType(MediaType.APPLICATION_JSON)
                .content(newsBody(title, visible, at))).andExpect(status().isOk());
    }

    private String newsBody(String title, boolean visible, Instant at) throws Exception {
        return json.writeValueAsString(new PortalService.NewsInput(title, title, "Corpo", "Body", at, visible));
    }

    private String pollBody(boolean active, String questionPt, String questionEn, String... labels) throws Exception {
        return json.writeValueAsString(new PortalService.PollInput(questionPt, questionEn,
                Arrays.stream(labels).map(label -> new PortalService.OptionInput(label, label)).toList(), active));
    }

    private ResultActions vote(String player, long pollId, long optionId) throws Exception {
        return read(put("/api/portal/poll/" + pollId + "/vote").header("Authorization", bearer(player))
                .contentType(MediaType.APPLICATION_JSON).content("{\"optionId\":" + optionId + "}"));
    }

    /** Every call from its own address, so the rate limit of the portal never mixes into these tests. */
    private ResultActions read(MockHttpServletRequestBuilder request) throws Exception {
        return http.perform(request.header("CF-Connecting-IP", "10.9." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250)));
    }

    private String bearer(String username) {
        return "Bearer " + jwt.generateToken(username);
    }

    private String register(String prefix) {
        String name = prefix.equals(ADMIN) ? ADMIN : prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        User user = new User();
        user.setUsername(name);
        user.setPassword("password-123");
        users.register(user);
        return name;
    }
}
