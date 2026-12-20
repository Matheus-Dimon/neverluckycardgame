package com.neverlucky.login.cosmetics;

import com.neverlucky.login.MutableClock;
import com.neverlucky.login.dto.GameSeats;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.*;
import com.neverlucky.login.service.ModerationService;
import com.neverlucky.login.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/** An emote reaches the other player, only if it is owned, and not more than one every few seconds. */
class EmoteServiceTest {

    private static final GameSeats SEATS = new GameSeats(1L, 2L, Game.Turn.PLAYER1);

    private final MutableClock clock = new MutableClock();
    private final UserCosmeticRepository owned = mock(UserCosmeticRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final ModerationService moderation = mock(ModerationService.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private EmoteService emotes;
    private User ana;

    @BeforeEach
    void setUp() {
        CosmeticCatalog catalog = new CosmeticCatalog();
        CosmeticService cosmetics = new CosmeticService(catalog, owned, mock(EquippedCosmeticRepository.class),
                mock(CosmeticAuditRepository.class), mock(CosmeticTrialRepository.class), clock);
        emotes = new EmoteService(catalog, cosmetics, users, moderation, notifications, clock);
        ana = user(1L, "ana");
        User bia = user(2L, "bia");
        when(users.findById(2L)).thenReturn(Optional.of(bia));
    }

    private static User user(Long id, String name) {
        User user = new User();
        user.setId(id);
        user.setUsername(name);
        return user;
    }

    @Test
    void aFreeOneNeedsNoGrantAndReachesTheOther() {
        assertThat(emotes.send(9L, SEATS, ana, "emote_aceno")).isTrue();
        verify(notifications).notifyUser("bia", "EMOTE", Map.of("gameId", 9L, "itemId", "emote_aceno"));
    }

    @Test
    void aPaidOneOnlyWhenOwned() {
        assertThatThrownBy(() -> emotes.send(9L, SEATS, ana, "emote_ritual")).isInstanceOf(SecurityException.class);
        verifyNoInteractions(notifications);
        when(owned.existsByUserIdAndItemIdAndRevokedAtIsNull(1L, "emote_ritual")).thenReturn(true);
        assertThat(emotes.send(9L, SEATS, ana, "emote_ritual")).isTrue();
    }

    @Test
    void nothingElseOfTheCatalogIsAnEmote() {
        assertThatThrownBy(() -> emotes.send(9L, SEATS, ana, "frame_bronze")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> emotes.send(9L, SEATS, ana, null)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void oneAtATimeAndNoneToWhoBlocked() {
        assertThat(emotes.send(9L, SEATS, ana, "emote_aceno")).isTrue();
        assertThat(emotes.send(9L, SEATS, ana, "emote_aplauso")).isFalse();
        clock.advance(Duration.ofSeconds(5));
        when(moderation.isBlockedEitherWay(1L, 2L)).thenReturn(true);
        assertThat(emotes.send(9L, SEATS, ana, "emote_aplauso")).isTrue();
        verify(notifications, times(1)).notifyUser(any(), any(), any());
    }
}
