package com.neverlucky.login.config;

import com.neverlucky.login.model.User;
import com.neverlucky.login.service.EmailService;
import com.neverlucky.login.service.UserService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

/**
 * A new password ends every session opened before it, on the site, in the app and on the WebSocket;
 * the sessions of an account whose password never changed (tokens from before this rule) go on.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class PasswordChangeEndsSessionsTest {

    private static final String SITE = "https://neverluckycardgame.vercel.app";

    @LocalServerPort private int port;
    @Value("${app.jwt.secret}") private String secret;
    @Autowired private UserService users;
    @MockitoBean private EmailService email;

    private final HttpClient http = HttpClient.newHttpClient();
    private WebSocketStompClient stomp;

    @BeforeEach
    void client() {
        stomp = new WebSocketStompClient(new StandardWebSocketClient());
        stomp.setMessageConverter(new MappingJackson2MessageConverter());
    }

    @AfterEach
    void stop() {
        stomp.stop();
    }

    @Test
    void aNewPasswordEndsTheSessionsOpenedBeforeIt() throws Exception {
        String address = "ends-" + UUID.randomUUID() + "@mail.com";
        String name = account(address);
        String token = login(name, "old-password-1");
        String older = tokenAsTheServerIssuedBefore(name);
        assertThat(status("GET", "/api/auth/me", token, null)).isEqualTo(200);
        assertThat(status("GET", "/api/auth/me", older, null)).as("a session from before this rule goes on").isEqualTo(200);
        StompSession socket = open(connect(token));
        assertThat(socket.isConnected()).isTrue();

        assertThat(status("POST", "/api/auth/password/forgot", null, "{\"email\":\"" + address + "\"}")).isEqualTo(202);
        assertThat(status("POST", "/api/auth/password/reset", null,
                "{\"token\":\"" + linkToken(address) + "\",\"password\":\"brand-new-pass\"}")).isEqualTo(200);

        assertThat(status("GET", "/api/auth/me", token, null)).isEqualTo(401);
        assertThat(status("GET", "/api/auth/me", older, null)).isEqualTo(401);
        assertThat(status("GET", "/api/account", token, null)).isEqualTo(403);
        for (int i = 0; i < 50 && socket.isConnected(); i++) Thread.sleep(100);
        assertThat(socket.isConnected()).as("the open WebSocket is closed").isFalse();
        assertThatThrownBy(() -> open(connect(token))).isInstanceOf(ExecutionException.class);

        String fresh = login(name, "brand-new-pass");
        assertThat(status("GET", "/api/auth/me", fresh, null)).isEqualTo(200);
        assertThat(open(connect(fresh)).isConnected()).isTrue();
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private String account(String address) {
        User user = new User();
        user.setUsername("ends" + UUID.randomUUID().toString().substring(0, 8));
        user.setPassword("old-password-1");
        user.setEmail(address);
        users.register(user);
        return user.getUsername();
    }

    /** The token the login screen receives. */
    private String login(String name, String password) throws Exception {
        String body = call("POST", "/api/auth/login", null,
                "{\"username\":\"" + name + "\",\"password\":\"" + password + "\"}").body();
        Matcher m = Pattern.compile("\"token\":\"([^\"]+)\"").matcher(body);
        assertThat(m.find()).as(body).isTrue();
        return m.group(1);
    }

    /** Signed the same way, with only the name and the dates: the tokens the server issued until now. */
    private String tokenAsTheServerIssuedBefore(String name) {
        return Jwts.builder().setSubject(name).setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + 3_600_000))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
    }

    private String linkToken(String address) {
        ArgumentCaptor<String> text = ArgumentCaptor.forClass(String.class);
        verify(email).sendLater(eq(address), anyString(), text.capture());
        Matcher m = Pattern.compile("token=([A-Za-z0-9_-]+)").matcher(text.getValue());
        assertThat(m.find()).isTrue();
        return m.group(1);
    }

    private int status(String method, String path, String token, String json) throws Exception {
        return call(method, path, token, json).statusCode();
    }

    private HttpResponse<String> call(String method, String path, String token, String json) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .method(method, json == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(json));
        if (json != null) request.header("Content-Type", "application/json");
        if (token != null) request.header("Authorization", "Bearer " + token);
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private CompletableFuture<StompSession> connect(String token) {
        WebSocketHttpHeaders handshake = new WebSocketHttpHeaders();
        handshake.setOrigin(SITE);
        StompHeaders login = new StompHeaders();
        login.add("Authorization", "Bearer " + token);
        return stomp.connectAsync("ws://localhost:" + port + "/ws/websocket", handshake, login,
                new StompSessionHandlerAdapter() {});
    }

    private static StompSession open(CompletableFuture<StompSession> connecting) throws Exception {
        return connecting.get(10, TimeUnit.SECONDS);
    }
}
