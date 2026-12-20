package com.neverlucky.login.service;

import com.neverlucky.login.MutableClock;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.dto.QueueStatusDTO.State;
import com.neverlucky.login.model.Rank;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;


import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MatchmakingServiceTest {

    private static final long ANA = 1, BIA = 2;

    private final MutableClock clock = new MutableClock();
    private final GameService games = mock(GameService.class);
    private final UserRepository users = mock(UserRepository.class);
    private final RankedService ranked = mock(RankedService.class);
    private final PresetService presets = mock(PresetService.class);
    private final MatchmakingService matchmaking =
            new MatchmakingService(games, mock(NotificationService.class), users, ranked, presets, clock);

    @BeforeEach
    void setUp() {
        GameDTO game = new GameDTO();
        game.setId(42L);
        when(games.createQueueGame(any(), any())).thenReturn(game);
        User ana = new User();
        ana.setId(ANA);
        when(users.findByUsername("ana")).thenReturn(ana);
        when(ranked.rankOf(any())).thenReturn(Rank.NEVER_LUCKY);
        when(presets.hasReady(any())).thenReturn(true);
        when(ranked.activeGame(any())).thenReturn(null); // a mock would answer 0
    }

    @Test
    void whoIsStillWaitingIsPairedFirstComeFirstServed() {
        assertThat(matchmaking.join(ANA).getState()).isEqualTo(State.WAITING);
        clock.advance(MatchmakingService.MAX_WAIT.minusSeconds(1));
        assertThat(matchmaking.status(ANA).getPosition()).isEqualTo(1);

        assertThat(matchmaking.join(BIA).getState()).isEqualTo(State.MATCHED);
        verify(games).createQueueGame(ANA, BIA);
        assertThat(matchmaking.status(ANA).getState()).isEqualTo(State.NOT_IN_QUEUE);
    }

    @Test
    void withoutAFinishedDeckNobodyEntersTheQueueButAnUnfinishedMatchIsStillOpen() {
        when(presets.hasReady(ANA)).thenReturn(false);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> matchmaking.join(ANA)).isInstanceOf(IllegalStateException.class);
        assertThat(matchmaking.status(ANA).getState()).isEqualTo(State.NOT_IN_QUEUE);

        when(ranked.activeGame(ANA)).thenReturn(7L);
        assertThat(matchmaking.join(ANA).getState()).isEqualTo(State.MATCHED);
    }

    @Test
    void whoFindsNobodyPlaysABot() {
        BotService bots = mock(BotService.class);
        when(bots.pick()).thenReturn(99L);
        matchmaking.setBots(bots);

        matchmaking.join(ANA);
        clock.advance(MatchmakingService.BOT_AFTER.minusSeconds(1));
        assertThat(matchmaking.status(ANA).getState()).isEqualTo(State.WAITING);
        verify(bots, never()).pick();

        clock.advance(java.time.Duration.ofSeconds(1));
        assertThat(matchmaking.status(ANA).getState()).isEqualTo(State.MATCHED);
        verify(games).createQueueGame(99L, ANA);
    }

    @Test
    void expiredWaitIsNeverPaired() {
        matchmaking.join(ANA);
        clock.advance(MatchmakingService.MAX_WAIT);

        assertThat(matchmaking.join(BIA).getState()).isEqualTo(State.WAITING);
        assertThat(matchmaking.status(ANA).getState()).isEqualTo(State.NOT_IN_QUEUE);
        assertThat(matchmaking.status(BIA).getPosition()).isEqualTo(1);
        verify(games, never()).createQueueGame(any(), any());
    }

    @Test
    void joiningAgainRenewsTheWaitWithoutDuplicating() {
        matchmaking.join(ANA);
        clock.advance(MatchmakingService.MAX_WAIT.minusSeconds(1));
        assertThat(matchmaking.join(ANA).getPosition()).isEqualTo(1);
        clock.advance(MatchmakingService.MAX_WAIT.minusSeconds(1));

        assertThat(matchmaking.join(BIA).getState()).isEqualTo(State.MATCHED);
        verify(games).createQueueGame(ANA, BIA);
    }

    @Test
    void distantRanksAreOnlyPairedAfterAWait() {
        when(ranked.rankOf(BIA)).thenReturn(Rank.LUCKY);
        matchmaking.join(ANA);
        assertThat(matchmaking.join(BIA).getState()).isEqualTo(State.WAITING);

        clock.advance(MatchmakingService.WIDEN_EVERY.multipliedBy(2));
        assertThat(matchmaking.status(ANA).getState()).isEqualTo(State.MATCHED);
    }

    @Test
    void whoLeftARankedMatchGoesBackToIt() {
        when(ranked.activeGame(ANA)).thenReturn(7L);
        assertThat(matchmaking.join(ANA).getGameId()).isEqualTo(7L);
        assertThat(matchmaking.join(BIA).getState()).isEqualTo(State.WAITING);
    }

    @Test
    void disconnectedPlayerIsNotPairedAsAGhost() {
        matchmaking.join(ANA);
        matchmaking.disconnected("ana");

        assertThat(matchmaking.join(BIA).getState()).isEqualTo(State.WAITING);
        verify(games, never()).createQueueGame(any(), any());
    }
}
