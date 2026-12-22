package com.neverlucky.login.config;

import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.test.util.ReflectionTestUtils;

import java.security.Principal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** The client only listens: it logs in, hears its own notifications and leaves. */
class WebSocketAuthInterceptorTest {

    /** The message of the ERROR frame: useWebSocket.js stops reconnecting on the first one. */
    private static final String UNAUTHORIZED = "UNAUTHORIZED";
    private static final String FORBIDDEN = "FORBIDDEN";

    private final MessageChannel channel = mock(MessageChannel.class);
    private final UserService users = mock(UserService.class);
    private JwtUtil jwt;
    private WebSocketAuthInterceptor interceptor;

    @BeforeEach
    void setUp() {
        jwt = new JwtUtil();
        ReflectionTestUtils.setField(jwt, "jwtSecret", "unit-test-secret-with-more-than-32-chars");
        jwt.init();
        interceptor = new WebSocketAuthInterceptor(new TokenAuthentication(jwt, users));
        when(users.findByUsername("ana")).thenReturn(account("ana", 0));
        when(users.findByUsername("bia")).thenReturn(account("bia", 1)); // changed her password once
        // "gone": a deleted account (its name changed) is found by nobody
    }

    private static User account(String name, int tokenVersion) {
        User user = new User();
        user.setUsername(name);
        user.setPassword("hash");
        ReflectionTestUtils.setField(user, "tokenVersion", tokenVersion);
        return user;
    }

    private static Message<byte[]> frame(StompCommand command, String destination, String authorization, Principal user) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(command);
        accessor.setSessionId("s1");
        if (destination != null) accessor.setDestination(destination);
        if (authorization != null) accessor.setNativeHeader("Authorization", authorization);
        if (user != null) accessor.setUser(user);
        accessor.setLeaveMutable(true);
        return MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders());
    }

    private static Principal ana() {
        return () -> "ana";
    }

    private Message<?> send(Message<byte[]> message) {
        return interceptor.preSend(message, channel);
    }

    @Test
    void aValidTokenLogsIn() {
        Message<?> out = send(frame(StompCommand.CONNECT, null, "Bearer " + jwt.generateToken("ana"), null));

        assertThat(StompHeaderAccessor.wrap(out).getUser()).isNotNull();
        assertThat(StompHeaderAccessor.wrap(out).getUser().getName()).isEqualTo("ana");
    }

    @Test
    void aConnectionWithoutAValidTokenIsRefused() {
        assertThatThrownBy(() -> send(frame(StompCommand.CONNECT, null, null, null)))
                .isInstanceOf(MessagingException.class).hasMessage(UNAUTHORIZED);
        assertThatThrownBy(() -> send(frame(StompCommand.CONNECT, null, "Bearer not-a-token", null)))
                .isInstanceOf(MessagingException.class).hasMessage(UNAUTHORIZED);
        assertThatThrownBy(() -> send(frame(StompCommand.STOMP, null, "Basic abc", null)))
                .isInstanceOf(MessagingException.class).hasMessage(UNAUTHORIZED);
        // A deleted account (its name changed) has no user any more
        assertThatThrownBy(() -> send(frame(StompCommand.CONNECT, null, "Bearer " + jwt.generateToken("gone"), null)))
                .isInstanceOf(MessagingException.class).hasMessage(UNAUTHORIZED);
    }

    @Test
    void aSessionFromBeforeTheLastNewPasswordIsRefused() {
        assertThatThrownBy(() -> send(frame(StompCommand.CONNECT, null, "Bearer " + jwt.generateToken("bia"), null)))
                .isInstanceOf(MessagingException.class).hasMessage(UNAUTHORIZED);

        Message<?> out = send(frame(StompCommand.CONNECT, null, "Bearer " + jwt.generateToken("bia", 1), null));
        assertThat(StompHeaderAccessor.wrap(out).getUser().getName()).isEqualTo("bia");
    }

    @Test
    void theClientNeverSends() {
        // Straight into another player's queue: a fake match state on their screen
        assertThatThrownBy(() -> send(frame(StompCommand.SEND, "/user/bia/queue/notifications", null, ana())))
                .isInstanceOf(MessagingException.class).hasMessage(FORBIDDEN);
        assertThatThrownBy(() -> send(frame(StompCommand.SEND, "/app/anything", null, ana())))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> send(frame(StompCommand.SEND, "/topic/anything", null, ana())))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> send(frame(StompCommand.ACK, null, null, ana())))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> send(frame(StompCommand.BEGIN, null, null, ana())))
                .isInstanceOf(MessagingException.class);
    }

    @Test
    void theClientSubscribesOnlyToItsOwnNotifications() {
        Message<byte[]> own = frame(StompCommand.SUBSCRIBE, "/user/queue/notifications", null, ana());
        assertThat(send(own)).isSameAs(own);

        assertThatThrownBy(() -> send(frame(StompCommand.SUBSCRIBE, "/user/bia/queue/notifications", null, ana())))
                .isInstanceOf(MessagingException.class).hasMessage(FORBIDDEN);
        assertThatThrownBy(() -> send(frame(StompCommand.SUBSCRIBE, "/queue/notifications-users1", null, ana())))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> send(frame(StompCommand.SUBSCRIBE, "/topic/anything", null, ana())))
                .isInstanceOf(MessagingException.class);
        // Without a login there is nothing to hear
        assertThatThrownBy(() -> send(frame(StompCommand.SUBSCRIBE, "/user/queue/notifications", null, null)))
                .isInstanceOf(MessagingException.class);
    }

    @Test
    void leavingAndHeartBeatsPass() {
        Message<byte[]> unsubscribe = frame(StompCommand.UNSUBSCRIBE, null, null, ana());
        Message<byte[]> disconnect = frame(StompCommand.DISCONNECT, null, null, null);
        StompHeaderAccessor beat = StompHeaderAccessor.createForHeartbeat();
        Message<byte[]> heartBeat = MessageBuilder.createMessage(new byte[0], beat.getMessageHeaders());

        assertThat(send(unsubscribe)).isSameAs(unsubscribe);
        assertThat(send(disconnect)).isSameAs(disconnect);
        assertThat(send(heartBeat)).isSameAs(heartBeat);
    }
}
