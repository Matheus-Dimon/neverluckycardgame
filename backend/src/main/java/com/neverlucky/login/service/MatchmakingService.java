package com.neverlucky.login.service;

import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.dto.QueueStatusDTO;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;

/**
 * Simple in-memory FIFO matchmaking queue.
 * On free-tier Render the process may restart — this is an accepted trade-off.
 * Future work: persist queue to Redis or DB for resilience.
 */
@Service
public class MatchmakingService {

    private final Deque<Long> queue = new ArrayDeque<>();

    private final GameService gameService;
    private final NotificationService notifications;
    private final UserRepository userRepository;

    public MatchmakingService(GameService gameService,
                               NotificationService notifications,
                               UserRepository userRepository) {
        this.gameService  = gameService;
        this.notifications = notifications;
        this.userRepository = userRepository;
    }

    /** Join the queue. If an opponent is already waiting, create a game immediately. */
    public synchronized QueueStatusDTO join(Long userId) {
        // Idempotent — don't add twice
        if (queue.contains(userId)) {
            return QueueStatusDTO.waiting(queue.size());
        }

        if (!queue.isEmpty()) {
            Long opponentId = queue.poll();
            GameDTO game = gameService.createQueueGame(opponentId, userId);

            String p1Name = userRepository.findById(opponentId).map(u -> u.getUsername()).orElse("player1");
            String p2Name = userRepository.findById(userId).map(u -> u.getUsername()).orElse("player2");

            notifications.notifyUser(p1Name, "QUEUE_MATCHED",
                    Map.of("gameId", game.getId(), "playerKey", "player1"));
            notifications.notifyUser(p2Name, "QUEUE_MATCHED",
                    Map.of("gameId", game.getId(), "playerKey", "player2"));

            return QueueStatusDTO.matched(game.getId());
        }

        queue.addLast(userId);
        return QueueStatusDTO.waiting(queue.size());
    }

    /** Leave the queue (no-op if not in queue). */
    public synchronized void leave(Long userId) {
        queue.remove(userId);
    }

    /** Current queue position/status without modifying the queue. */
    public synchronized QueueStatusDTO status(Long userId) {
        if (!queue.contains(userId)) return QueueStatusDTO.notInQueue();
        int pos = 1;
        for (Long id : queue) {
            if (id.equals(userId)) break;
            pos++;
        }
        return QueueStatusDTO.waiting(pos);
    }
}
