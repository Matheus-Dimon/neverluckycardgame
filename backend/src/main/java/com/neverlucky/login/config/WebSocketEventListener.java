package com.neverlucky.login.config;

import com.neverlucky.login.service.MatchmakingService;
import com.neverlucky.login.service.PresenceService;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.simp.user.SimpUser;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;

@Component
public class WebSocketEventListener {

    private final PresenceService presenceService;
    private final MatchmakingService matchmaking;
    private final SimpUserRegistry sessions;

    public WebSocketEventListener(PresenceService presenceService,
                                  MatchmakingService matchmaking,
                                  SimpUserRegistry sessions) {
        this.presenceService = presenceService;
        this.matchmaking = matchmaking;
        this.sessions = sessions;
    }

    @EventListener
    public void handleConnect(SessionConnectedEvent event) {
        StompHeaderAccessor sha = StompHeaderAccessor.wrap(event.getMessage());
        Principal user = sha.getUser();
        if (user != null) {
            presenceService.markOnline(user.getName());
        }
    }

    @EventListener
    public void handleDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor sha = StompHeaderAccessor.wrap(event.getMessage());
        Principal user = sha.getUser();
        if (user != null) {
            if (!hasAnotherSession(user.getName(), event.getSessionId())) {
                matchmaking.disconnected(user.getName());
            }
            presenceService.markOffline(user.getName());
        }
    }

    /** The registry may or may not have dropped the closing session yet, so ignore it explicitly. */
    private boolean hasAnotherSession(String username, String closingSessionId) {
        SimpUser user = sessions.getUser(username);
        return user != null && user.getSessions().stream()
                .anyMatch(session -> !session.getId().equals(closingSessionId));
    }
}
