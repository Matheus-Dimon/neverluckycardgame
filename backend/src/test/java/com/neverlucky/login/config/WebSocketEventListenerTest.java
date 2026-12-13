package com.neverlucky.login.config;

import com.neverlucky.login.service.MatchmakingService;
import com.neverlucky.login.service.PresenceService;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.simp.user.SimpSession;
import org.springframework.messaging.simp.user.SimpUser;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Set;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WebSocketEventListenerTest {

    private final PresenceService presence = mock(PresenceService.class);
    private final MatchmakingService matchmaking = mock(MatchmakingService.class);
    private final SimpUserRegistry registry = mock(SimpUserRegistry.class);
    private final WebSocketEventListener listener =
            new WebSocketEventListener(presence, matchmaking, registry);

    private void anaHasSessions(String... ids) {
        SimpUser ana = mock(SimpUser.class);
        Set<SimpSession> open = new java.util.HashSet<>();
        for (String id : ids) {
            SimpSession session = mock(SimpSession.class);
            when(session.getId()).thenReturn(id);
            open.add(session);
        }
        when(ana.getSessions()).thenReturn(open);
        when(registry.getUser("ana")).thenReturn(ana);
    }

    private void anaCloses(String sessionId) {
        StompHeaderAccessor headers = StompHeaderAccessor.create(StompCommand.DISCONNECT);
        headers.setSessionId(sessionId);
        headers.setUser(new TestingAuthenticationToken("ana", null));
        listener.handleDisconnect(new SessionDisconnectEvent(this,
                MessageBuilder.createMessage(new byte[0], headers.getMessageHeaders()),
                sessionId, CloseStatus.NORMAL));
    }

    @Test
    void closingTheLastSessionLeavesTheQueue() {
        anaHasSessions("tab1"); // registry still lists the closing session
        anaCloses("tab1");

        verify(matchmaking).disconnected("ana");
        verify(presence).markOffline("ana");
    }

    @Test
    void closingOneOfTwoTabsKeepsThePlaceInTheQueue() {
        anaHasSessions("tab1", "tab2");
        anaCloses("tab1");

        verify(matchmaking, never()).disconnected("ana");
    }
}
