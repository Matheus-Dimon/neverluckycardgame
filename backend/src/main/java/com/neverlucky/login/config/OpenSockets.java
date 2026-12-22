package com.neverlucky.login.config;

import com.neverlucky.login.service.PasswordChanged;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.messaging.simp.user.SimpSession;
import org.springframework.messaging.simp.user.SimpUser;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.WebSocketHandlerDecorator;
import org.springframework.web.socket.handler.WebSocketHandlerDecoratorFactory;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The WebSocket connections open now (WebSocketConfig adds this to the endpoint), to close those of
 * an account whose password changed: they were opened with a token that no longer counts
 * (TokenAuthentication), and the client's next CONNECT with it is refused.
 */
@Component
public class OpenSockets implements WebSocketHandlerDecoratorFactory {

    private static final Logger log = LoggerFactory.getLogger(OpenSockets.class);

    private final Map<String, WebSocketSession> open = new ConcurrentHashMap<>();
    /** Looked up when needed: it is built with the WebSocket configuration, which uses this class. */
    private final ObjectProvider<SimpUserRegistry> registry;

    public OpenSockets(ObjectProvider<SimpUserRegistry> registry) {
        this.registry = registry;
    }

    @Override
    public WebSocketHandler decorate(WebSocketHandler handler) {
        return new WebSocketHandlerDecorator(handler) {
            @Override
            public void afterConnectionEstablished(WebSocketSession session) throws Exception {
                open.put(session.getId(), session);
                super.afterConnectionEstablished(session);
            }

            @Override
            public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
                open.remove(session.getId());
                super.afterConnectionClosed(session, status);
            }
        };
    }

    /** Closes every connection of this player; each one ends as if the network had dropped it. */
    public void closeAllOf(String username) {
        SimpUserRegistry users = registry.getIfAvailable();
        SimpUser user = users == null ? null : users.getUser(username);
        if (user == null) return;
        for (SimpSession session : user.getSessions()) {
            WebSocketSession socket = open.get(session.getId());
            if (socket == null) continue;
            try {
                socket.close(CloseStatus.POLICY_VIOLATION.withReason("Session ended"));
            } catch (IOException | RuntimeException e) {
                log.debug("Could not close WebSocket session {}", session.getId(), e);
            }
        }
    }

    /** After the new password is saved, so that a client reconnecting at once is already refused. */
    @TransactionalEventListener(fallbackExecution = true)
    public void passwordChanged(PasswordChanged event) {
        closeAllOf(event.username());
    }

    int size() {
        return open.size();
    }
}
