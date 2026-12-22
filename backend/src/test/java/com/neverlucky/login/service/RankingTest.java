package com.neverlucky.login.service;

import com.neverlucky.login.dto.ChallengeDTO;
import com.neverlucky.login.dto.ChallengeResultRequest;
import com.neverlucky.login.dto.RankedDTO;
import com.neverlucky.login.model.Rank;
import com.neverlucky.login.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class RankingTest {

    @Autowired private UserService users;
    @Autowired private GameService games;
    @Autowired private RankedService ranked;
    @Autowired private ProgressService progress;
    @Autowired private FriendService friends;

    private Long player() {
        User user = new User();
        user.setUsername("r" + UUID.randomUUID().toString().substring(0, 12));
        user.setPassword("secret-123");
        return users.register(user).getId();
    }

    /** Only a friend can be invited to a friendly match. */
    private void befriend(Long a, Long b) {
        User one = users.findById(a).orElseThrow(), other = users.findById(b).orElseThrow();
        friends.acceptFriendRequest(friends.sendFriendRequest(one, other).orElseThrow().getId(), other);
    }

    @Test
    void aRankedMatchMovesPointsOnceAndAFriendlyOneNever() {
        Long ana = player(), bia = player();
        Long game = games.createQueueGame(ana, bia).getId();
        assertThat(ranked.activeGame(ana)).isEqualTo(game);

        assertThat(games.surrender(game, "player2", bia).getPlayer1RankChange()).isEqualTo(25);
        RankedDTO winner = ranked.profile(ana), loser = ranked.profile(bia);
        assertThat(winner.points()).isEqualTo(25);
        assertThat(winner.wins()).isEqualTo(1);
        assertThat(winner.activeGameId()).isNull();
        assertThat(loser.points()).isZero(); // never below zero
        assertThat(loser.losses()).isEqualTo(1);
        assertThat(winner.ranking()).extracting(RankedDTO.Entry::points).contains(25);

        befriend(ana, bia);
        Long friendly = games.inviteFriend(ana, bia).getId();
        games.acceptInvite(friendly, bia);
        games.surrender(friendly, "player1", ana);
        assertThat(ranked.profile(ana).points()).isEqualTo(25);
    }

    @Test
    void victoryCannotBeClaimedWhileTheOpponentHasTime() {
        Long ana = player(), bia = player();
        Long game = games.createQueueGame(ana, bia).getId();
        assertThatThrownBy(() -> games.claimVictory(game, "player1", ana)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void ranksFollowThePoints() {
        assertThat(Rank.of(0)).isEqualTo(Rank.NEVER_LUCKY);
        assertThat(Rank.of(299)).isEqualTo(Rank.NEVER_LUCKY);
        assertThat(Rank.of(300)).isEqualTo(Rank.LUCKY_NEVER);
        assertThat(Rank.of(1199)).isEqualTo(Rank.LUCKY);
        assertThat(Rank.of(5000)).isEqualTo(Rank.CHALLENGER);
    }

    @Test
    void theChallengeScoreIsTheBestResultOfEachLevel() {
        Long ana = player();
        assertThatThrownBy(() -> progress.record(ana, new ChallengeResultRequest(2, true, 30, 5)))
                .isInstanceOf(IllegalArgumentException.class);

        progress.record(ana, new ChallengeResultRequest(1, false, 0, 9));
        ChallengeDTO after = progress.record(ana, new ChallengeResultRequest(1, true, 30, 10));
        assertThat(after.gained()).isEqualTo((100 + 30 + 30) * 90 / 100); // one defeat: -10%
        assertThat(after.level()).isEqualTo(2);
        assertThat(after.position()).isPositive();

        assertThat(progress.record(ana, new ChallengeResultRequest(1, true, 1, 30)).gained()).isZero();
        assertThat(progress.record(ana, new ChallengeResultRequest(2, true, 50, 5)).gained()).isEqualTo(400);
        assertThat(progress.challenge(ana).score()).isEqualTo(544);
        assertThat(progress.challenge(ana).ranking()).extracting(ChallengeDTO.Entry::score).contains(544L);
    }

    @Test
    void theStoryNeverGoesBack() {
        Long ana = player();
        progress.finishChapter(ana, 3);
        assertThat(progress.finishChapter(ana, 1)).isEqualTo(3);
    }
}
