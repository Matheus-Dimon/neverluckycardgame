package com.neverlucky.login.service;

import com.neverlucky.login.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class InviteCodeStoreTest {

    private final MutableClock clock = new MutableClock();
    private final InviteCodeStore codes = new InviteCodeStore(clock);

    @Test
    void codeWorksOnceUntilTheLastSecond() {
        codes.put("ABC123", 7L);
        clock.advance(InviteCodeStore.TTL.minusSeconds(1));

        assertThat(codes.take("ABC123")).isEqualTo(7L);
        assertThat(codes.take("ABC123")).isNull();
    }

    @Test
    void expiredCodeBehavesAsUnknown() {
        codes.put("ABC123", 7L);
        clock.advance(InviteCodeStore.TTL);

        assertThat(codes.take("ABC123")).isNull();
    }

    @Test
    void unusedCodesDoNotAccumulate() {
        for (int i = 0; i < 100; i++) codes.put("OLD" + i, (long) i);
        clock.advance(Duration.ofMinutes(5));
        codes.put("RECENT", 200L);
        clock.advance(Duration.ofMinutes(5));
        codes.put("NEW", 201L);

        assertThat(codes.size()).isEqualTo(2);
        assertThat(codes.take("RECENT")).isEqualTo(200L);
    }
}
