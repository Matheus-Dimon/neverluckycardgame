package com.neverlucky.login.service;

import com.neverlucky.login.dto.RankedDTO;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.Rank;
import com.neverlucky.login.model.RankedStats;
import com.neverlucky.login.repository.GameRepository;
import com.neverlucky.login.repository.RankedStatsRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;

/** Points and ranks of the ranked queue. */
@Service
@Transactional
public class RankedService {

    private static final int RANKING_SIZE = 50;
    private static final int STAKES = 50;        // won by beating somebody of the same level: half of it
    private static final int MIN_CHANGE = 10;
    private static final double LOSS_FACTOR = 0.8; // playing a lot pays off, even at 50% of victories

    private final RankedStatsRepository stats;
    private final GameRepository games;

    public RankedService(RankedStatsRepository stats, GameRepository games) {
        this.stats = stats;
        this.games = games;
    }

    @Transactional(readOnly = true)
    public RankedDTO profile(Long userId) {
        RankedStats mine = find(userId);
        boolean played = mine.getWins() + mine.getLosses() > 0;
        return new RankedDTO(mine.getPoints(), mine.getWins(), mine.getLosses(), Rank.of(mine.getPoints()),
                played ? stats.countByPointsGreaterThan(mine.getPoints()) + 1 : null,
                activeGame(userId),
                Arrays.stream(Rank.values()).map(r -> new RankedDTO.Tier(r, r.from())).toList(),
                stats.ranking(PageRequest.of(0, RANKING_SIZE)).stream()
                        .map(r -> new RankedDTO.Entry(r.getUsername(), r.getPoints(), r.getWins(),
                                r.getLosses(), Rank.of(r.getPoints())))
                        .toList());
    }

    @Transactional(readOnly = true)
    public Rank rankOf(Long userId) {
        return Rank.of(find(userId).getPoints());
    }

    /** The ranked match the player has not finished yet, or null. */
    @Transactional(readOnly = true)
    public Long activeGame(Long userId) {
        return games.findActiveRanked(userId).stream().findFirst().orElse(null);
    }

    /** The hero of that player in that match; null: not chosen yet, or not theirs. */
    @Transactional(readOnly = true)
    public Hero heroIn(Long gameId, Long userId) {
        return games.findHeroes(gameId, userId).stream().findFirst().orElse(null);
    }

    /** Gives and takes the points of a ranked match that has just ended. */
    public void settle(Game game) {
        if (!Boolean.TRUE.equals(game.getRanked()) || game.getPlayer1RankChange() != null) return;
        boolean player1Won = "player1".equals(game.getWinner());
        RankedStats p1 = find(game.getPlayer1().getId());
        RankedStats p2 = find(game.getPlayer2().getId());
        // A bot plays at the level of its opponent and keeps no points: it is never in the ranking
        if (game.getPlayer1().isBot()) p1 = standIn(p2);
        if (game.getPlayer2().isBot()) p2 = standIn(p1);
        RankedStats winner = player1Won ? p1 : p2, loser = player1Won ? p2 : p1;

        int won = change(winner.getPoints(), loser.getPoints());
        int lost = Math.min(loser.getPoints(), (int) Math.round(won * LOSS_FACTOR));
        winner.setPoints(winner.getPoints() + won);
        winner.setWins(winner.getWins() + 1);
        loser.setPoints(loser.getPoints() - lost);
        loser.setLosses(loser.getLosses() + 1);
        if (winner.getUserId() != null) stats.save(winner);
        if (loser.getUserId() != null) stats.save(loser);

        game.setPlayer1RankChange(player1Won ? won : -lost);
        game.setPlayer2RankChange(player1Won ? -lost : won);
    }

    /** More for beating somebody above, less for somebody below (as in Elo). */
    static int change(int winner, int loser) {
        double expected = 1 / (1 + Math.pow(10, (loser - winner) / 400.0));
        return Math.max(MIN_CHANGE, (int) Math.round(STAKES * (1 - expected)));
    }

    /** Stats with the points of that player, for the bot playing against them; never saved. */
    private static RankedStats standIn(RankedStats opponent) {
        RankedStats bot = new RankedStats();
        bot.setPoints(opponent.getPoints());
        return bot;
    }

    private RankedStats find(Long userId) {
        return stats.findById(userId).orElseGet(() -> {
            RankedStats fresh = new RankedStats();
            fresh.setUserId(userId);
            return fresh;
        });
    }
}
