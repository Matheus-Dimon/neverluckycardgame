package com.neverlucky.login.config;

import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * Who a login token belongs to, for the HTTP calls (JwtRequestFilter) and the WebSocket
 * (WebSocketAuthInterceptor): signed by us, not expired, of an account that still has that name, and
 * issued after its last new password (User.tokenVersion).
 */
@Component
public class TokenAuthentication {

    private final JwtUtil jwtUtil;
    private final UserService userService;

    public TokenAuthentication(JwtUtil jwtUtil, UserService userService) {
        this.jwtUtil = jwtUtil;
        this.userService = userService;
    }

    /** The logged-in player, or null if the token opens nothing. The account read here goes with it (SignedInAccount). */
    public UsernamePasswordAuthenticationToken of(String token) {
        String username;
        try {
            username = jwtUtil.extractUsername(token);
        } catch (RuntimeException badToken) { // malformed, expired or signed with another key
            return null;
        }
        if (username == null) return null;
        User user = userService.findByUsername(username);
        // A deleted account (its name changed), or a session opened before the last new password
        if (user == null || !jwtUtil.validateToken(token, user.getUsername(), user.getTokenVersion())) return null;
        SignedInAccount signedIn = new SignedInAccount(user);
        return new UsernamePasswordAuthenticationToken(signedIn, null, signedIn.getAuthorities());
    }
}
