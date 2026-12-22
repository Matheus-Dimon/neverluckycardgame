package com.neverlucky.login.controller;

import com.neverlucky.login.MutableClock;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.RankedStats;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.*;
import com.neverlucky.login.service.*;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

import java.time.Duration;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Password recovery, account deletion, reports and blocks. */
@SpringBootTest
class AccountTrustTest {

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private UserRepository userRepository;
    @Autowired private JwtUtil jwt;
    @Autowired private GameService games;
    @Autowired private FriendService friends;
    @Autowired private RankedStatsRepository rankedStats;
    @Autowired private PlayerReportRepository reports;
    @Autowired private PasswordResetTokenRepository resetTokens;
    @Autowired private TransactionTemplate transaction;
    @MockitoBean private EmailService email;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    // ── password recovery ───────────────────────────────────────────────────

    @Test
    void forgotPasswordAnswersTheSameWhetherTheEmailExistsOrNot() throws Exception {
        String known = account("known", "known-" + UUID.randomUUID() + "@mail.com");

        String withAccount = call(post("/api/auth/password/forgot"), "{\"email\":\"" + emailOf(known).toUpperCase() + "\"}")
                .andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
        String without = call(post("/api/auth/password/forgot"), "{\"email\":\"nobody-" + UUID.randomUUID() + "@mail.com\"}")
                .andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();

        assertThat(withAccount).isEqualTo(without);
        verify(email, times(1)).sendLater(eq(emailOf(known)), anyString(), anyString());
    }

    @Test
    void aResetLinkWorksOnceAndOnlyOnce() throws Exception {
        String name = account("reset", "reset-" + UUID.randomUUID() + "@mail.com");
        String token = requestLink(name);

        String body = "{\"token\":\"" + token + "\",\"password\":\"brand-new-pass\"}";
        call(post("/api/auth/password/reset"), body).andExpect(status().isOk());
        assertThat(users.authenticate(name, "brand-new-pass")).isTrue();
        assertThat(users.authenticate(name, "old-password-1")).isFalse();

        call(post("/api/auth/password/reset"), "{\"token\":\"" + token + "\",\"password\":\"another-pass-2\"}")
                .andExpect(status().isBadRequest());
        assertThat(users.authenticate(name, "brand-new-pass")).as("the second use changed nothing").isTrue();
    }

    @Test
    void aNewLinkCancelsTheOlderOne() throws Exception {
        String name = account("twice", "twice-" + UUID.randomUUID() + "@mail.com");
        String first = requestLink(name);
        requestLink(name);

        call(post("/api/auth/password/reset"), "{\"token\":\"" + first + "\",\"password\":\"brand-new-pass\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void anExpiredLinkIsRefused() {
        MutableClock clock = new MutableClock();
        EmailService mail = mock(EmailService.class);
        PasswordResetService service = new PasswordResetService(userRepository, resetTokens, mail, clock, "https://game.example", event -> {});
        String address = "expire-" + UUID.randomUUID() + "@mail.com";
        String name = account("expire", address);

        transaction.executeWithoutResult(tx -> service.requestReset(address));
        String token = tokenIn(mail, address);
        clock.advance(Duration.ofMinutes(30));

        assertThatThrownBy(() -> transaction.executeWithoutResult(tx -> service.reset(token, "brand-new-pass")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(users.authenticate(name, "old-password-1")).isTrue();
    }

    @Test
    void aNewPasswordOpensAnAccountClosedByWrongOnes() throws Exception {
        String name = account("locked", "locked-" + UUID.randomUUID() + "@mail.com");
        for (int i = 0; i < 5; i++) assertThat(loginFrom("3.3.3.3", name, "wrong-" + i)).isEqualTo(401);
        assertThat(loginFrom("3.3.3.3", name, "old-password-1")).isEqualTo(429);

        String token = requestLink(name);
        call(post("/api/auth/password/reset"), "{\"token\":\"" + token + "\",\"password\":\"brand-new-pass\"}")
                .andExpect(status().isOk());

        assertThat(loginFrom("3.3.3.3", name, "brand-new-pass")).isEqualTo(200);
    }

    @Test
    void aWrongTokenIsRefused() throws Exception {
        call(post("/api/auth/password/reset"), "{\"token\":\"made-up\",\"password\":\"brand-new-pass\"}")
                .andExpect(status().isBadRequest());
    }

    // ── registration ────────────────────────────────────────────────────────

    @Test
    void registrationChecksTheEmailAndKeepsDeletedNamesFree() throws Exception {
        String address = "dup-" + UUID.randomUUID() + "@mail.com";
        account("dup", address);
        String fresh = "n" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);

        call(post("/api/auth/register"), "{\"username\":\"" + fresh + "\",\"password\":\"password-1\",\"email\":\"" + address + "\"}")
                .andExpect(status().isConflict());
        call(post("/api/auth/register"), "{\"username\":\"" + fresh + "\",\"password\":\"password-1\",\"email\":\"not-an-email\"}")
                .andExpect(status().isBadRequest());
        call(post("/api/auth/register"), "{\"username\":\"deleted_99999\",\"password\":\"password-1\"}")
                .andExpect(status().isBadRequest());
        call(post("/api/auth/register"), "{\"username\":\"" + fresh + "\",\"password\":\"password-1\"}")
                .andExpect(status().isCreated());
    }

    // ── deleting the account ────────────────────────────────────────────────

    @Test
    void deletingTheAccountRemovesPersonalDataAndAccess() throws Exception {
        String address = "gone-" + UUID.randomUUID() + "@mail.com";
        String name = account("gone", address);
        String other = account("stays", null);
        User me = users.findByUsername(name), them = users.findByUsername(other);
        friends.acceptFriendRequest(friends.sendFriendRequest(them, me).orElseThrow().getId(), me);
        RankedStats stats = new RankedStats();
        stats.setUserId(me.getId());
        rankedStats.save(stats);
        Long match = games.createQueueGame(me.getId(), them.getId()).getId();
        String token = jwt.generateToken(name);

        call(post("/api/account/delete").header("Authorization", "Bearer " + token),
                "{\"password\":\"wrong-password\",\"confirmUsername\":\"" + name + "\"}").andExpect(status().isForbidden());
        call(post("/api/account/delete").header("Authorization", "Bearer " + token),
                "{\"password\":\"old-password-1\",\"confirmUsername\":\"someone\"}").andExpect(status().isBadRequest());
        call(post("/api/account/delete").header("Authorization", "Bearer " + token),
                "{\"password\":\"old-password-1\",\"confirmUsername\":\"" + name + "\"}").andExpect(status().isOk());

        User deleted = userRepository.findById(me.getId()).orElseThrow();
        assertThat(deleted.getUsername()).isEqualTo("deleted_" + me.getId());
        assertThat(deleted.getEmail()).isNull();
        assertThat(deleted.getDeletedAt()).isNotNull();
        assertThat(users.authenticate(name, "old-password-1")).isFalse();
        assertThat(friends.getFriends(them)).isEmpty();
        assertThat(rankedStats.findById(me.getId())).isEmpty();

        // The opponent keeps the match, which ended with their victory
        var kept = games.getGame(match);
        assertThat(kept.getPlayer1Id()).isEqualTo(me.getId());
        assertThat(kept.getWinner()).isEqualTo("player2");

        // The old session no longer opens anything
        http.perform(get("/api/account").header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
        // And the e-mail can no longer bring the account back
        reset(email);
        call(post("/api/auth/password/forgot"), "{\"email\":\"" + address + "\"}").andExpect(status().isAccepted());
        verify(email, never()).sendLater(anyString(), anyString(), anyString());
    }

    // ── reports and blocks ──────────────────────────────────────────────────

    @Test
    void aBlockStopsFriendRequestsAndInvitesBothWays() throws Exception {
        String me = account("blocker", null), them = account("blocked", null);
        User other = users.findByUsername(them);
        String myToken = "Bearer " + jwt.generateToken(me), theirToken = "Bearer " + jwt.generateToken(them);

        http.perform(post("/api/players/" + them + "/block").header("Authorization", myToken)).andExpect(status().isOk());

        http.perform(post("/api/friends/request/" + users.findByUsername(me).getId()).header("Authorization", theirToken))
                .andExpect(status().isConflict());
        http.perform(post("/api/game/invite/" + other.getId()).header("Authorization", myToken))
                .andExpect(status().isConflict());

        http.perform(delete("/api/players/" + them + "/block").header("Authorization", myToken)).andExpect(status().isOk());
        http.perform(post("/api/friends/request/" + users.findByUsername(me).getId()).header("Authorization", theirToken))
                .andExpect(status().isOk());
    }

    @Test
    void aReportIsKeptForTheOwner() throws Exception {
        String me = account("reporter", null), them = account("reported", null);
        long before = reports.count();

        http.perform(post("/api/players/" + them + "/report").header("Authorization", "Bearer " + jwt.generateToken(me))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"OFFENSIVE_NAME\",\"details\":\"rude\"}"))
                .andExpect(status().isOk());
        http.perform(post("/api/players/" + me + "/report").header("Authorization", "Bearer " + jwt.generateToken(me))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"OTHER\"}"))
                .andExpect(status().isBadRequest());

        assertThat(reports.count()).isEqualTo(before + 1);
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    /** Each call from its own address, so the auth rate limit of one IP never gets in the way. */
    private ResultActions call(MockHttpServletRequestBuilder request, String json) throws Exception {
        return http.perform(request.header("CF-Connecting-IP", "10.9." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250))
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private int loginFrom(String ip, String username, String password) throws Exception {
        return http.perform(post("/api/auth/login").header("CF-Connecting-IP", ip).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andReturn().getResponse().getStatus();
    }

    private String account(String prefix, String address) {
        String name = prefix + UUID.randomUUID().toString().substring(0, 8);
        User user = new User();
        user.setUsername(name);
        user.setPassword("old-password-1");
        user.setEmail(address);
        users.register(user);
        return name;
    }

    private String emailOf(String name) {
        return users.findByUsername(name).getEmail();
    }

    private String requestLink(String name) throws Exception {
        reset(email);
        call(post("/api/auth/password/forgot"), "{\"email\":\"" + emailOf(name) + "\"}").andExpect(status().isAccepted());
        return tokenIn(email, emailOf(name));
    }

    private static String tokenIn(EmailService mail, String address) {
        ArgumentCaptor<String> text = ArgumentCaptor.forClass(String.class);
        verify(mail).sendLater(eq(address), anyString(), text.capture());
        Matcher m = Pattern.compile("token=([A-Za-z0-9_-]+)").matcher(text.getValue());
        assertThat(m.find()).isTrue();
        return m.group(1);
    }
}
