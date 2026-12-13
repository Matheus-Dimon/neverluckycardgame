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
