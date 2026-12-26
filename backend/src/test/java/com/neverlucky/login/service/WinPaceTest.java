package com.neverlucky.login.service;

import com.neverlucky.login.model.PlayerProgress;
import com.neverlucky.login.repository.PlayerProgressRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

class WinPaceTest {

    private static final Instant NOW = Instant.parse("2026-12-25T12:00:00Z");

    private static WinPace at(Instant now) {
        return new WinPace(mock(PlayerProgressRepository.class), Clock.fixed(now, ZoneOffset.UTC));
    }

    /** From level 18 on a win cost more than AHEAD, and was refused for ever: the results after it never got through. */
    @Test
    void aWinAtAnyLevelIsTakenFromWhoWaited() {
        for (int level : new int[] {1, 17, 18, 40, 10_000}) {
            assertThatCode(() -> at(NOW).take(new PlayerProgress(), level)).as("level " + level).doesNotThrowAnyException();
        }
    }

    @Test
    void highLevelsStillComeNoFasterThanTheyCanBePlayed() {
        PlayerProgress mine = new PlayerProgress();
        at(NOW).take(mine, 30);
        assertThatThrownBy(() -> at(NOW.plusSeconds(60)).take(mine, 31)).isInstanceOf(TooManyRequestsException.class);
        assertThatCode(() -> at(NOW.plus(WinPace.AHEAD)).take(mine, 31)).doesNotThrowAnyException();
    }
}
