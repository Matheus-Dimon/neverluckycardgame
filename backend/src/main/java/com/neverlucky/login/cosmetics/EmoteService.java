package com.neverlucky.login.cosmetics;

import com.neverlucky.login.dto.GameSeats;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.ModerationService;
import com.neverlucky.login.service.NotificationService;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Emotes in an online match: told to the other player and to nobody else, never stored and never read
 * by the rules. Only what the player has, and one every few seconds. Who blocked the other sees none.
 */
@Service
public class EmoteService {

    static final Duration WAIT = Duration.ofSeconds(4);
    private static final int REMEMBERED = 5000;

    private final CosmeticCatalog catalog;
    private final CosmeticService cosmetics;
    private final UserRepository users;
    private final ModerationService moderation;
    private final NotificationService notifications;
    private final Clock clock;
    private final Map<Long, Instant> last = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<Long, Instant> eldest) {
            return size() > REMEMBERED;
        }
    };

    public EmoteService(CosmeticCatalog catalog, CosmeticService cosmetics, UserRepository users,
                        ModerationService moderation, NotificationService notifications, Clock clock) {
        this.catalog = catalog;
        this.cosmetics = cosmetics;
        this.users = users;
        this.moderation = moderation;
        this.notifications = notifications;
        this.clock = clock;
    }

    /** Returns false when the player asked again too soon. */
    public boolean send(Long gameId, GameSeats game, User from, String itemId) {
        CosmeticItem item = catalog.find(itemId).filter(i -> i.type() == CosmeticType.EMOTE)
                .orElseThrow(() -> new IllegalArgumentException("Unknown item"));
        if (!cosmetics.owns(from.getId(), item.id())) throw new SecurityException("Item not owned");
        Instant now = clock.instant();
        synchronized (last) {
            Instant before = last.get(from.getId());
            if (before != null && now.isBefore(before.plus(WAIT))) return false;
            last.put(from.getId(), now);
        }
        Long otherId = from.getId().equals(game.player1Id()) ? game.player2Id() : game.player1Id();
        User other = otherId == null ? null : users.findById(otherId).orElse(null);
        if (other != null && !moderation.isBlockedEitherWay(from.getId(), other.getId())) {
            notifications.notifyUser(other.getUsername(), "EMOTE", Map.of("gameId", gameId, "itemId", item.id()));
        }
        return true;
    }
}
