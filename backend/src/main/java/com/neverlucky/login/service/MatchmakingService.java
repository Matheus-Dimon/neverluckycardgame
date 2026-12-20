package com.neverlucky.login.service;

import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.dto.QueueStatusDTO;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * The ranked queue, kept in memory: if the server restarts, the screens still searching join again.
 *
 * Players of the same rank are paired at once. The longer somebody waits, the further the rank of
 * the opponent may be, so that a small number of players online never leaves anyone without a match.
 * The screens ask for their status every few seconds, which is when the waiting ones are compared.
 * Whoever finds nobody for BOT_AFTER plays against a bot (BotService), at its best.
 */
@Service
public class MatchmakingService {

    /** Longest silence: a screen that stopped asking is no longer there to play. */
    static final Duration MAX_WAIT = Duration.ofSeconds(90);
    /** Each time this passes, the opponent may be one more rank away... */
    static final Duration WIDEN_EVERY = Duration.ofSeconds(12);
    /** Waiting this long without an opponent, the player faces a bot. */
    static final Duration BOT_AFTER = Duration.ofSeconds(30);

    private static final class Waiting {
        final int rank;
        final Instant since;
        Instant seen;

        Waiting(int rank, Instant now) {
            this.rank = rank;
            this.since = now;
            this.seen = now;
        }
    }

    // In order of arrival
    private final Map<Long, Waiting> queue = new LinkedHashMap<>();

    private final GameService gameService;
    private final NotificationService notifications;
    private final UserRepository userRepository;
    private final RankedService ranked;
    private final PresetService presets;
    private final Clock clock;

    // Optional: without it (tests that build this service by hand) nobody plays a bot
    private BotService bots;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    void setBots(BotService bots) {
        this.bots = bots;
    }

    public MatchmakingService(GameService gameService,
                               NotificationService notifications,
                               UserRepository userRepository,
                               RankedService ranked,
                               PresetService presets,
                               Clock clock) {
        this.gameService  = gameService;
        this.notifications = notifications;
        this.userRepository = userRepository;
        this.ranked = ranked;
        this.presets = presets;
        this.clock = clock;
    }

    /** Join the queue. Somebody who left a ranked match halfway goes back to it instead. */
    public synchronized QueueStatusDTO join(Long userId) {
        if (!queue.containsKey(userId)) {
            Long unfinished = ranked.activeGame(userId);
            if (unfinished != null) return QueueStatusDTO.matched(unfinished);
            // Decks are not built during a ranked match
            if (!presets.hasReady(userId)) throw new IllegalStateException("Save a finished deck before joining the ranked queue");
            queue.put(userId, new Waiting(ranked.rankOf(userId).ordinal(), clock.instant()));
        }
        return search(userId);
    }

    /** Leave the queue (no-op if not in queue). */
    public synchronized void leave(Long userId) {
        queue.remove(userId);
    }

    /** Leave the queue when the player can no longer be told about a match. */
    public synchronized void disconnected(String username) {
        if (queue.isEmpty()) return;
        User user = userRepository.findByUsername(username);
        if (user != null) queue.remove(user.getId());
    }

    /** Where the player is, looking once more for an opponent. */
    public synchronized QueueStatusDTO status(Long userId) {
        dropSilent();
        if (queue.containsKey(userId)) return search(userId);
        // Paired by the opponent's request: the notice may have been lost on the way
        Long game = ranked.activeGame(userId);
        return game != null ? QueueStatusDTO.matched(game) : QueueStatusDTO.notInQueue();
    }

    private QueueStatusDTO search(Long userId) {
        Waiting me = queue.get(userId);
        me.seen = clock.instant();
        dropSilent();

        Long opponent = null;
        int closest = Integer.MAX_VALUE;
        int position = 0, index = 0;
        for (Map.Entry<Long, Waiting> entry : queue.entrySet()) {
            index++;
            if (entry.getKey().equals(userId)) {
                position = index;
                continue;
            }
            Waiting other = entry.getValue();
            int distance = Math.abs(other.rank - me.rank);
            if (distance < closest && distance <= Math.max(reach(me), reach(other))) {
                opponent = entry.getKey();
                closest = distance;
            }
        }
        if (opponent == null && bots != null && !clock.instant().isBefore(me.since.plus(BOT_AFTER)))
            opponent = bots.pick();
        return opponent == null ? QueueStatusDTO.waiting(position) : pair(opponent, userId);
    }

    /** How many ranks away an opponent can be by now. */
    private long reach(Waiting player) {
        return Duration.between(player.since, clock.instant()).dividedBy(WIDEN_EVERY);
    }

    private QueueStatusDTO pair(Long player1, Long player2) {
        GameDTO game = gameService.createQueueGame(player1, player2);
        queue.remove(player1);
        queue.remove(player2);
        for (Long player : new Long[] {player1, player2}) {
            userRepository.findById(player).ifPresent(user -> notifications.notifyUser(
                    user.getUsername(), "QUEUE_MATCHED", Map.of("gameId", game.getId())));
        }
        return QueueStatusDTO.matched(game.getId());
    }

    private void dropSilent() {
        Instant oldestAllowed = clock.instant().minus(MAX_WAIT);
        queue.values().removeIf(player -> !player.seen.isAfter(oldestAllowed));
    }
}
