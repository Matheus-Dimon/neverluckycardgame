package com.neverlucky.login.config;

import com.neverlucky.login.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

/** The count of wrong passwords per account: temporary, cleared by a success or a new password, bounded. */
class LoginAttemptsTest {

    private final MutableClock clock = new MutableClock();
    private final LoginAttempts attempts = new LoginAttempts(clock);

    private void fail(String username, String address, int times) {
        for (int i = 0; i < times; i++) attempts.failed(username, address);
    }

    @Test
    void theLockEndsWithItsWindow() {
        fail("Ana", "1.1.1.1", LoginAttempts.PER_ADDRESS);
        assertThat(attempts.secondsBlocked("ana", "1.1.1.1")).isEqualTo(LoginAttempts.WINDOW_SECONDS);
        assertThat(attempts.secondsBlocked("ana", "2.2.2.2")).isZero();

        clock.advance(Duration.ofSeconds(LoginAttempts.WINDOW_SECONDS - 1));
        assertThat(attempts.secondsBlocked("ana", "1.1.1.1")).isEqualTo(1);
        clock.advance(Duration.ofSeconds(1));
        assertThat(attempts.secondsBlocked("ana", "1.1.1.1")).isZero();
    }

    @Test
    void theWholeAccountClosesOnlyAfterManyAddresses() {
        for (int address = 0; address < LoginAttempts.PER_ACCOUNT / LoginAttempts.PER_ADDRESS - 1; address++)
            fail("bia", "9.9.9." + address, LoginAttempts.PER_ADDRESS);
        assertThat(attempts.secondsBlocked("bia", "8.8.8.8")).isZero();

        fail("bia", "9.9.9.200", LoginAttempts.PER_ADDRESS);
        assertThat(attempts.secondsBlocked("bia", "8.8.8.8")).isPositive();
    }

    @Test
    void aNewPasswordOpensTheAccountFromEveryAddress() {
        for (int address = 0; address < 6; address++) fail("caio", "9.9.9." + address, LoginAttempts.PER_ADDRESS);
        fail("dora", "9.9.9.1", LoginAttempts.PER_ADDRESS);

        attempts.forget("CAIO");

        assertThat(attempts.secondsBlocked("caio", "9.9.9.1")).isZero();
        assertThat(attempts.secondsBlocked("caio", "8.8.8.8")).isZero();
        assertThat(attempts.secondsBlocked("dora", "9.9.9.1")).isPositive();
    }

    @Test
    void inventedNamesDoNotGrowTheMemoryWithoutEnd() {
        for (int i = 0; i < 25_000; i++) attempts.failed("nobody" + i, "9.9.9.9");
        assertThat(attempts.trackedKeys()).isLessThanOrEqualTo(2 * LoginAttempts.MAX_KEYS);
    }
}
