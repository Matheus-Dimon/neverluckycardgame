package com.neverlucky.login.config;

import com.neverlucky.login.MutableClock;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimitFilterTest {

    private final MutableClock clock = new MutableClock();
    private final RateLimitFilter filter = new RateLimitFilter(clock);

    private int login(String ip) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/login");
        request.setServletPath("/api/auth/login");
        request.setRemoteAddr(ip);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    private void useAllAttempts(String ip) throws Exception {
        for (int i = 0; i < 10; i++) assertThat(login(ip)).isEqualTo(200);
    }

    /** Through a proxy at `proxy`: what the caller wrote in X-Forwarded-For and what Cloudflare said. */
    private int login(String proxy, String forwardedFor, String cloudflare) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/login");
        request.setServletPath("/api/auth/login");
        request.setRemoteAddr(proxy);
        if (forwardedFor != null) request.addHeader("X-Forwarded-For", forwardedFor);
        if (cloudflare != null) request.addHeader("CF-Connecting-IP", cloudflare);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    @Test
    void aForgedForwardedForGivesNoNewLimit() throws Exception {
        for (int i = 0; i < 10; i++) assertThat(login("1.1.1.1", "9.9.9." + i, null)).isEqualTo(200);
        assertThat(login("1.1.1.1", "9.9.9.200", null)).isEqualTo(429);
        assertThat(login("1.1.1.1", "9.9.9.201, 8.8.8.8", null)).isEqualTo(429);
    }

    @Test
    void cloudflareSaysWhoTheCallerIs() throws Exception {
        // Every request comes from the same proxy; only the address Cloudflare saw tells callers apart
        for (int i = 0; i < 10; i++) assertThat(login("10.0.0.1", "7.7.7.7", "2.2.2.2")).isEqualTo(200);
        assertThat(login("10.0.0.1", "6.6.6.6", "2.2.2.2")).isEqualTo(429);
        assertThat(login("10.0.0.1", null, "3.3.3.3")).isEqualTo(200);
        // Something that is not an address is not taken for one
        for (int i = 0; i < 10; i++) login("10.0.0.2", null, "evil.example");
        assertThat(login("10.0.0.2", null, "other.example")).isEqualTo(429);
    }

    @Test
    void anIpv6LineIsOneCaller() throws Exception {
        for (int i = 0; i < 10; i++) assertThat(login("10.0.0.1", null, "2001:db8:1:2::" + Integer.toHexString(i + 1))).isEqualTo(200);
        assertThat(login("10.0.0.1", null, "2001:db8:1:2:ffff::9")).isEqualTo(429);
        assertThat(login("10.0.0.1", null, "2001:db8:1:3::1")).isEqualTo(200);
    }

    @Test
    void theCountersHaveACeiling() throws Exception {
        for (int i = 0; i < 30_000; i++) login("10." + (i >> 16 & 255) + "." + (i >> 8 & 255) + "." + (i & 255));
        assertThat(filter.trackedIps()).isLessThanOrEqualTo(10_000);
        // A key in use goes only after every key used before it: here, a caller still blocked
        useAllAttempts("1.1.1.1");
        for (int i = 0; i < 9_000; i++) login("11." + (i >> 16 & 255) + "." + (i >> 8 & 255) + "." + (i & 255));
        assertThat(login("1.1.1.1")).isEqualTo(429);
    }

    @Test
    void limitHoldsUntilTheWindowEnds() throws Exception {
        useAllAttempts("1.1.1.1");
        assertThat(login("1.1.1.1")).isEqualTo(429);

        clock.advance(Duration.ofSeconds(59));
        assertThat(login("1.1.1.1")).isEqualTo(429);

        clock.advance(Duration.ofSeconds(1));
        assertThat(login("1.1.1.1")).isEqualTo(200);
    }

    @Test
    void forgetsIpsWhoseWindowIsOver() throws Exception {
        for (int i = 0; i < 200; i++) login("10.0.0." + i);
        assertThat(filter.trackedIps()).isEqualTo(200);

        clock.advance(Duration.ofSeconds(60));
        login("1.1.1.1");
        assertThat(filter.trackedIps()).isEqualTo(1);
    }

    @Test
    void cleanupDoesNotPardonABlockedIp() throws Exception {
        login("2.2.2.2");
        clock.advance(Duration.ofSeconds(30));
        useAllAttempts("1.1.1.1");

        clock.advance(Duration.ofSeconds(30)); // sweeps 2.2.2.2; 1.1.1.1 is halfway through its window
        login("3.3.3.3");

        assertThat(filter.trackedIps()).isEqualTo(2);
        assertThat(login("1.1.1.1")).isEqualTo(429);
    }
}
