package com.neverlucky.login.service;

import com.neverlucky.login.model.PlayerProgress;
import com.neverlucky.login.repository.PlayerProgressRepository;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * How fast the wins against the computer may come. The Challenge and the Dungeon are played in the
 * browser and the server only hears how each match ended, so a script could send one win per request.
 *
 * Each win costs the least time a match at that level could take (MATCH, plus PER_LEVEL for each
 * level above the first, as the rivals get longer to beat, up to AHEAD: a win that cost more would
 * never be accepted, however long the player waited), and the wins counted may run ahead of
 * the clock by AHEAD at most: the matches kept in the device while the server slept arrive together
 * and pass, but nobody climbs faster than the matches can be played. The wins of both modes share
 * this pace; a defeat costs nothing. Only one instant per player is kept
 * (PlayerProgress.winsPacedUntil).
 */
@Component
public class WinPace {

    static final Duration MATCH = Duration.ofSeconds(60);
    static final Duration PER_LEVEL = Duration.ofSeconds(15);
    static final Duration AHEAD = Duration.ofMinutes(5);

    private final PlayerProgressRepository progress;
    private final Clock clock;

    public WinPace(PlayerProgressRepository progress, Clock clock) {
        this.progress = progress;
        this.clock = clock;
    }

    /** A win at this level (or floor) of a player whose progress is not locked yet. */
    public void take(Long userId, int level) {
        take(progress.lockById(userId).orElseGet(() -> {
            PlayerProgress fresh = new PlayerProgress();
            fresh.setUserId(userId);
            return fresh;
        }), level);
    }

    /** A win at this level, counted in `mine` (locked by the caller), or refused with 429 if it comes too soon. */
    public void take(PlayerProgress mine, int level) {
        Instant now = clock.instant();
        Instant from = mine.getWinsPacedUntil() == null || mine.getWinsPacedUntil().isBefore(now)
                ? now : mine.getWinsPacedUntil();
        Instant until = from.plus(cost(level));
        if (until.isAfter(now.plus(AHEAD))) throw new TooManyRequestsException("Too many wins in a short time");
        mine.setWinsPacedUntil(until);
        progress.save(mine);
    }

    static Duration cost(int level) {
        Duration whole = MATCH.plus(PER_LEVEL.multipliedBy(Math.max(0, level - 1)));
        return whole.compareTo(AHEAD) > 0 ? AHEAD : whole;
    }
}
