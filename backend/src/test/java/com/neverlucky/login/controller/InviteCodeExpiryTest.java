package com.neverlucky.login.controller;

import com.neverlucky.login.MutableClock;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.GameService;
import com.neverlucky.login.service.InviteCodeStore;
import com.neverlucky.login.service.MatchmakingService;
import com.neverlucky.login.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** An expired code must be indistinguishable from one that never existed. */
class InviteCodeExpiryTest {

    private final MutableClock clock = new MutableClock();
    private final GameService games = mock(GameService.class);
    private final UserService users = mock(UserService.class);
    private final GameController controller = new GameController(
            games, mock(MatchmakingService.class), users, new InviteCodeStore(clock));
    private final Authentication auth = new TestingAuthenticationToken("host", null);

    @BeforeEach
    void hostWithAGame() {
        User host = new User();
        host.setId(1L);
        when(users.findByUsername("host")).thenReturn(host);
        GameDTO game = new GameDTO();
        game.setId(42L);
        when(games.inviteFriend(1L, 1L)).thenReturn(game);
    }

    private String newCode() {
        return (String) controller.createInviteCode(auth).getBody().get("code");
    }

    @Test
    void codeInsideItsValidityJoinsTheGame() {
        String code = newCode();
        clock.advance(Duration.ofMinutes(9));

        assertThat(controller.joinByCode(code.toLowerCase(), auth).getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(games).acceptInvite(42L, 1L);
    }

    @Test
    void expiredCodeAnswersLikeAnUnknownOne() {
        String code = newCode();
        clock.advance(Duration.ofMinutes(10));

        ResponseEntity<?> expired = controller.joinByCode(code, auth);
        ResponseEntity<?> unknown = controller.joinByCode("NOPE00", auth);

        assertThat(expired.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(expired).isEqualTo(unknown);
        verify(games, never()).acceptInvite(any(), any());
    }
}
