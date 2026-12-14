package com.neverlucky.login.dto;

import com.neverlucky.login.model.Rank;

import java.util.List;

/**
 * A player's situation in the ranked queue.
 *
 * @param position     place in the ranking, or null before the first match
 * @param activeGameId a ranked match still being played, or null
 */
public record RankedDTO(int points, int wins, int losses, Rank rank, Long position, Long activeGameId,
                        List<Tier> ranks, List<Entry> ranking) {

    /** @param from points it takes to get there */
    public record Tier(Rank rank, int from) {}

    public record Entry(String username, int points, int wins, int losses, Rank rank) {}
}
