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
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Simple in-memory rate limiter for auth endpoints.
 * Allows up to MAX_ATTEMPTS per IP within WINDOW_SECONDS.
 * Good enough for a single-instance deployment; replace with
 * Bucket4j + Redis for multi-instance scenarios.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_ATTEMPTS = 10;
    private static final long WINDOW_SECONDS = 60;

    // IP -> [attempt count, window start epoch seconds]
    private final ConcurrentHashMap<String, long[]> attempts = new ConcurrentHashMap<>();
    private final AtomicLong nextSweep = new AtomicLong();
    private final Clock clock;

    public RateLimitFilter(Clock clock) {
        this.clock = clock;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return !path.equals("/api/auth/login") && !path.equals("/api/auth/register");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain
    ) throws ServletException, IOException {

        String ip = getClientIp(request);
        long now = clock.instant().getEpochSecond();
        forgetExpired(now);

        long[] state = attempts.compute(ip, (k, v) -> {
            if (v == null || expired(v, now)) {
                return new long[]{1, now};
            }
            v[0]++;
            return v;
        });

        if (state[0] > MAX_ATTEMPTS) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(
                "{\"status\":429,\"title\":\"Too Many Requests\"," +
                "\"detail\":\"Too many login attempts. Try again in a minute.\"}"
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
