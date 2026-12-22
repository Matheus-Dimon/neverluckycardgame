package com.neverlucky.login.config;

import com.neverlucky.login.service.UserService;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;

/**
 * What a client may do on the WebSocket. The server only talks: each player hears their own
 * notifications on /user/queue/notifications (NotificationService), and the client never sends.
 *
 * - CONNECT needs a valid login token, or it is refused: an ERROR frame, and the server closes.
 * - SUBSCRIBE: only to the player's own notifications.
 * - SEND (and ACK, NACK, transactions): never. Otherwise anyone could post a fake match state
 *   straight into another player's queue (/user/{name}/queue/notifications).
 * - UNSUBSCRIBE, DISCONNECT and heart-beats pass.
 *
 * The message of the ERROR frame tells the screens why (useWebSocket.js stops on UNAUTHORIZED).
 */
@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    /** The one destination the screens subscribe to (useWebSocket.js). */
    static final String NOTIFICATIONS = "/user/queue/notifications";
    static final String UNAUTHORIZED = "UNAUTHORIZED";
    static final String FORBIDDEN = "FORBIDDEN";

    private final JwtUtil jwtUtil;
    private final UserService userService;

    public WebSocketAuthInterceptor(JwtUtil jwtUtil, UserService userService) {
        this.jwtUtil = jwtUtil;
        this.userService = userService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        // Only the STOMP handler writes to this channel, and it always adds the accessor
        if (accessor == null) return message;

        StompCommand command = accessor.getCommand();
        if (command == null) {
            // A heart-beat is the only frame without a command
            if (accessor.getMessageType() == SimpMessageType.HEARTBEAT) return message;
            throw refused(message, FORBIDDEN);
        }
        switch (command) {
            case CONNECT, STOMP -> accessor.setUser(authenticate(accessor.getFirstNativeHeader("Authorization"), message));
            case SUBSCRIBE -> {
                if (accessor.getUser() == null || !NOTIFICATIONS.equals(accessor.getDestination()))
                    throw refused(message, FORBIDDEN);
            }
            case UNSUBSCRIBE, DISCONNECT -> { }
            default -> throw refused(message, FORBIDDEN); // SEND, ACK, NACK, BEGIN, COMMIT, ABORT
        }
        return message;
    }

    /** The player of a valid token. A server error is not a refusal: it goes up, and the client tries again later. */
    private UsernamePasswordAuthenticationToken authenticate(String header, Message<?> message) {
        if (header == null || !header.startsWith("Bearer ")) throw refused(message, UNAUTHORIZED);
        String token = header.substring(7);
        String username;
        try {
            username = jwtUtil.extractUsername(token);
        } catch (RuntimeException badToken) { // malformed, expired or signed with another key
            throw refused(message, UNAUTHORIZED);
        }
        UserDetails userDetails;
        try {
            userDetails = userService.loadUserByUsername(username);
        } catch (UsernameNotFoundException deleted) { // a deleted account: its name changed
            throw refused(message, UNAUTHORIZED);
        }
        if (!jwtUtil.validateToken(token, userDetails.getUsername())) throw refused(message, UNAUTHORIZED);
        return new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
    }

    private static MessageDeliveryException refused(Message<?> message, String why) {
        return new MessageDeliveryException(message, why);
    }
}
