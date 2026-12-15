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
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Simple in-memory rate limiter for the paths anyone can call (or that cost money or e-mails).
 * Each IP has its own count per group of paths within WINDOW_SECONDS.
 * Good enough for a single-instance deployment; replace with
 * Bucket4j + Redis for multi-instance scenarios.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_SECONDS = 60;

    /** How many requests one IP may make to each group in a window. */
    static final Map<String, Integer> LIMITS = Map.of(
            "auth", 10,          // login, register, forgot and reset password
            "analytics", 120,    // product events, sent in bursts while playing
            "orders", 40,        // creating orders and asking about them (the checkout asks every 5 s)
            "webhook", 120,      // payment provider notifications
            "rewards", 20);      // rewarded ads

    // group|IP -> [attempt count, window start epoch seconds]
    private final ConcurrentHashMap<String, long[]> attempts = new ConcurrentHashMap<>();
    private final AtomicLong nextSweep = new AtomicLong();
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
        String key = group + "|" + getClientIp(request);
        long now = clock.instant().getEpochSecond();
        forgetExpired(now);

        long[] state = attempts.compute(key, (k, v) -> {
            if (v == null || expired(v, now)) {
                return new long[]{1, now};
            }
            v[0]++;
            return v;
        });

        if (state[0] > LIMITS.get(group)) {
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

    private static boolean expired(long[] state, long now) {
        return now - state[1] >= WINDOW_SECONDS;
    }

    /**
     * Drop IPs whose window is over. They would start a fresh window anyway, so this
     * never loosens the limit. Runs at most once per window to keep requests cheap.
     */
    private void forgetExpired(long now) {
        long due = nextSweep.get();
        if (now >= due && nextSweep.compareAndSet(due, now + WINDOW_SECONDS)) {
            attempts.values().removeIf(state -> expired(state, now));
        }
    }

    int trackedIps() {
        return attempts.size();
    }

    private String getClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
