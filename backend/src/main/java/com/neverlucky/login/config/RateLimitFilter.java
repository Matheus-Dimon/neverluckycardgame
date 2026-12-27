package com.neverlucky.login.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Clock;
import java.util.Map;

/**
 * Simple in-memory rate limiter for the paths anyone can call (or that cost money or e-mails).
 * Each caller (ClientIp: the address Cloudflare saw, never X-Forwarded-For) has its own count per
 * group of paths within WINDOW_SECONDS, and at most MAX_KEYS callers are remembered at once.
 * Good enough for a single-instance deployment; replace with
 * Bucket4j + Redis for multi-instance scenarios.
 *
 * Wrong passwords are also counted per account, apart from this: see LoginAttempts.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_SECONDS = 60;
    /** The most group|caller counts kept at once: past it, the one used longest ago is forgotten. */
    static final int MAX_KEYS = 10_000;

    /** How many requests one IP may make to each group in a window. */
    static final Map<String, Integer> LIMITS = Map.of(
            "auth", 10,          // login, register, forgot and reset password
            "analytics", 120,    // product events, sent in bursts while playing
            "orders", 40,        // creating orders and asking about them (the checkout asks every 5 s)
            "webhook", 120,      // payment provider notifications
            "rewards", 20,       // rewarded ads
            "portal", 60);       // the portal's news, poll and votes, open to anyone

    private final WindowCounter attempts = new WindowCounter(WINDOW_SECONDS, MAX_KEYS);
    private final Clock clock;

    public RateLimitFilter(Clock clock) {
        this.clock = clock;
    }

    /** The group a path is limited in, or null if it is not limited here. */
    static String groupOf(String path) {
        if (path.equals("/api/auth/login") || path.equals("/api/auth/register")
                || path.startsWith("/api/auth/password/")) return "auth";
        if (path.equals("/api/analytics/events")) return "analytics";
        if (path.startsWith("/api/shop/orders")) return "orders";
        if (path.startsWith("/api/payments/webhook")) return "webhook";
        if (path.startsWith("/api/rewards/")) return "rewards";
        if (path.startsWith("/api/portal/") || path.startsWith("/api/admin/portal/")) return "portal";
        return null;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return groupOf(request.getServletPath()) == null;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain
    ) throws ServletException, IOException {

        String group = groupOf(request.getServletPath());
        long count = attempts.add(group + "|" + ClientIp.of(request), clock.instant().getEpochSecond());

        if (count > LIMITS.get(group)) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(
                "{\"status\":429,\"title\":\"Too Many Requests\"," +
                "\"detail\":\"Too many attempts. Try again in a minute.\"}"
            );
            return;
        }

        chain.doFilter(request, response);
    }

    int trackedIps() {
        return attempts.size();
    }
}
