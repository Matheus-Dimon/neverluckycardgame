package com.neverlucky.login.config;

import com.neverlucky.login.model.User;
import com.neverlucky.login.service.NotificationService;
import com.neverlucky.login.service.UserService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.lang.reflect.Type;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * The WebSocket through a real server, as the screens use it: only the game's sites open it, only a
 * logged-in player connects, and nobody can put a message in another player's queue.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class WebSocketAccessTest {

    private static final String SITE = "https://neverluckycardgame.vercel.app";

    @LocalServerPort private int port;
    @Autowired private UserService users;
    @Autowired private JwtUtil jwt;
    @Autowired private NotificationService notifications;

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

    private String registered() {
        String name = "ws" + UUID.randomUUID().toString().substring(0, 10);
        User user = new User();
        user.setUsername(name);
        user.setPassword("senha-forte-1");
        users.register(user);
        return name;
    }

    private CompletableFuture<StompSession> connect(String origin, String token) {
        WebSocketHttpHeaders handshake = new WebSocketHttpHeaders();
        if (origin != null) handshake.setOrigin(origin);
        StompHeaders login = new StompHeaders();
        if (token != null) login.add("Authorization", "Bearer " + token);
        // The raw WebSocket of the SockJS endpoint: the same handler and checks as the browser's
        return stomp.connectAsync("ws://localhost:" + port + "/ws/websocket", handshake, login,
                new StompSessionHandlerAdapter() {});
    }

    private static StompSession open(CompletableFuture<StompSession> connecting) throws Exception {
        return connecting.get(10, TimeUnit.SECONDS);
    }

    @Test
    void aConnectionWithoutALoginIsRefused() {
        assertThatThrownBy(() -> open(connect(SITE, null))).isInstanceOf(ExecutionException.class);
        assertThatThrownBy(() -> open(connect(SITE, "not-a-token"))).isInstanceOf(ExecutionException.class);
    }

    @Test
    void onlyTheGamesSitesOpenTheSocket() throws Exception {
        String token = jwt.generateToken(registered());

        assertThatThrownBy(() -> open(connect("https://evil.example", token))).isInstanceOf(ExecutionException.class);
        // A Vercel project that only begins with the game's name (anybody can make one)
        assertThatThrownBy(() -> open(connect("https://neverluckycardgame-evil.vercel.app", token))).isInstanceOf(ExecutionException.class);
        assertThat(open(connect(SITE, token)).isConnected()).isTrue();
        assertThat(open(connect("https://localhost", token)).isConnected()).isTrue(); // the Android app
    }

    @Test
    void nobodyPostsIntoAnotherPlayersQueue() throws Exception {
        String victim = registered();
        StompSession victimSession = open(connect(SITE, jwt.generateToken(victim)));
        BlockingQueue<Map<?, ?>> received = new LinkedBlockingQueue<>();
        victimSession.subscribe("/user/queue/notifications", new StompFrameHandler() {
            @Override public Type getPayloadType(StompHeaders headers) { return Map.class; }
            @Override public void handleFrame(StompHeaders headers, Object payload) { received.add((Map<?, ?>) payload); }
        });
        // The subscription is in place once the server's own notifications arrive
        Map<?, ?> first = null;
        for (int i = 0; i < 50 && first == null; i++) {
            notifications.notifyUser(victim, "PING", Map.of("n", i));
            first = received.poll(200, TimeUnit.MILLISECONDS);
        }
        assertThat(first).isNotNull();
        Thread.sleep(300);
        received.clear();

        StompSession attacker = open(connect(SITE, jwt.generateToken(registered())));
        attacker.send("/user/" + victim + "/queue/notifications",
                Map.of("type", "GAME_STATE_UPDATE", "payload", Map.of("forged", true)));
        Thread.sleep(700);
        notifications.notifyUser(victim, "REAL", Map.of("n", 1));

        Map<?, ?> next = received.poll(5, TimeUnit.SECONDS);
        assertThat(next).isNotNull();
        assertThat(next.get("type")).isEqualTo("REAL");
        assertThat(received.poll(500, TimeUnit.MILLISECONDS)).isNull();
    }
}
