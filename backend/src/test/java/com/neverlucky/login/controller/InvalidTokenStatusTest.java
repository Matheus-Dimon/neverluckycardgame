package com.neverlucky.login.controller;

import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.UserService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/**
 * What the server answers today to a token it does not take (bad, expired, signed by another key,
 * of an account that is not there, from before the last new password), on each kind of route.
 * The screens rely on it: only /api/auth/me says 401, and the session kept on the device ends only
 * then (frontend/src/utils/api.js, verifySession). A protected route says 403, as Spring Security
 * does without a login form; a public route answers as if there were no token.
 */
@SpringBootTest
class InvalidTokenStatusTest {

    private static final List<String> PROTECTED = List.of("/api/game/active", "/api/friends/list", "/api/progress/ranked");
    private static final List<String> PUBLIC = List.of("/health", "/api/cosmetics/catalog");

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private UserRepository userRepository;
    @Autowired private JwtUtil jwt;
    @Autowired private TransactionTemplate transaction;
    @Value("${app.jwt.secret}") private String secret;

    private MockMvc http;
    private String name;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        name = "t" + UUID.randomUUID().toString().substring(0, 12);
        User user = new User();
        user.setUsername(name);
        user.setPassword("secret-123");
        users.register(user);
    }

    /** One of each token the server refuses, by what is wrong with it. */
    private Map<String, String> refused() {
        Map<String, String> tokens = new LinkedHashMap<>();
        tokens.put("not a token", "not-a-token");
        tokens.put("expired", signed(name, secret, -60_000));
        tokens.put("signed by another key", signed(name, "another-key-with-more-than-32-characters!", 3_600_000));
        tokens.put("of an account that is not there", jwt.generateToken("nobody-" + name));
        String beforeNewPassword = jwt.generateToken(name, 0);
        Long id = users.findByUsername(name).getId();
        transaction.executeWithoutResult(tx -> userRepository.endSessions(id));
        tokens.put("from before the last new password", beforeNewPassword);
        return tokens;
    }

    private static String signed(String subject, String key, long expiresInMillis) {
        long now = System.currentTimeMillis();
        return Jwts.builder().setSubject(subject).setIssuedAt(new Date(now - 120_000))
                .setExpiration(new Date(now + expiresInMillis))
                .signWith(Keys.hmacShaKeyFor(key.getBytes(StandardCharsets.UTF_8))).compact();
    }

    private int status(String path, String token) throws Exception {
        var request = get(path);
        if (token != null) request.header("Authorization", "Bearer " + token);
        return http.perform(request).andReturn().getResponse().getStatus();
    }

    @Test
    void theAccountCheckSays401() throws Exception {
        for (Map.Entry<String, String> token : refused().entrySet()) {
            assertThat(status("/api/auth/me", token.getValue())).as(token.getKey()).isEqualTo(401);
        }
        assertThat(status("/api/auth/me", null)).as("no token").isEqualTo(401);
    }

    @Test
    void aProtectedRouteSays403() throws Exception {
        for (Map.Entry<String, String> token : refused().entrySet()) {
            for (String path : PROTECTED) {
                assertThat(status(path, token.getValue())).as(token.getKey() + " on " + path).isEqualTo(403);
            }
        }
        for (String path : PROTECTED) assertThat(status(path, null)).as("no token on " + path).isEqualTo(403);
    }

    @Test
    void aPublicRouteAnswersAsWithoutAToken() throws Exception {
        for (Map.Entry<String, String> token : refused().entrySet()) {
            for (String path : PUBLIC) {
                assertThat(status(path, token.getValue())).as(token.getKey() + " on " + path).isEqualTo(200);
            }
        }
    }

    @Test
    void aGoodTokenOpensAllOfThem() throws Exception {
        String token = jwt.generateToken(name, users.findByUsername(name).getTokenVersion());
        assertThat(status("/api/auth/me", token)).isEqualTo(200);
        for (String path : PROTECTED) assertThat(status(path, token)).as(path).isEqualTo(200);
    }
}
