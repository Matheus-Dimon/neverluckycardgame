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
 * Simple in-memory FIFO matchmaking queue.
 * On free-tier Render the process may restart — this is an accepted trade-off.
 * Future work: persist queue to Redis or DB for resilience.
 */
@Service
public class MatchmakingService {

    /**
     * Longest wait without a new join. Closing the last WebSocket session already removes
     * a player (see {@link #disconnected}); this only catches those who vanish without a
     * disconnect event, so it can be generous to whoever is really waiting.
     */
    static final Duration MAX_WAIT = Duration.ofMinutes(5);

    // userId → last join, in arrival order (re-inserting a key keeps its position)
    private final Map<Long, Instant> queue = new LinkedHashMap<>();

    private final GameService gameService;
    private final NotificationService notifications;
    private final UserRepository userRepository;
    private final Clock clock;

    public MatchmakingService(GameService gameService,
                               NotificationService notifications,
                               UserRepository userRepository,
                               Clock clock) {
        this.gameService  = gameService;
        this.notifications = notifications;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    /** Join the queue. If an opponent is already waiting, create a game immediately. */
    public synchronized QueueStatusDTO join(Long userId) {
        dropExpired();

        // Idempotent — don't add twice, just renew the wait
        if (queue.containsKey(userId)) {
            queue.put(userId, clock.instant());
            return QueueStatusDTO.waiting(queue.size());
        }

        if (!queue.isEmpty()) {
            Long opponentId = queue.keySet().iterator().next();
            queue.remove(opponentId);
            GameDTO game = gameService.createQueueGame(opponentId, userId);

            String p1Name = userRepository.findById(opponentId).map(u -> u.getUsername()).orElse("player1");
            String p2Name = userRepository.findById(userId).map(u -> u.getUsername()).orElse("player2");

            notifications.notifyUser(p1Name, "QUEUE_MATCHED",
                    Map.of("gameId", game.getId(), "playerKey", "player1"));
            notifications.notifyUser(p2Name, "QUEUE_MATCHED",
                    Map.of("gameId", game.getId(), "playerKey", "player2"));

            return QueueStatusDTO.matched(game.getId());
        }

        queue.put(userId, clock.instant());
        return QueueStatusDTO.waiting(queue.size());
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

    /** Current queue position/status. */
    public synchronized QueueStatusDTO status(Long userId) {
        dropExpired();
        if (!queue.containsKey(userId)) return QueueStatusDTO.notInQueue();
        int pos = 1;
        for (Long id : queue.keySet()) {
            if (id.equals(userId)) break;
            pos++;
        }
        return QueueStatusDTO.waiting(pos);
    }

    private void dropExpired() {
        Instant oldestAllowed = clock.instant().minus(MAX_WAIT);
        queue.values().removeIf(joinedAt -> !joinedAt.isAfter(oldestAllowed));
    }
}
