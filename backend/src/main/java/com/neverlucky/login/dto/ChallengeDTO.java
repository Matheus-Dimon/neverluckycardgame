package com.neverlucky.login.dto;

import java.util.List;

/**
 * A player's situation in the Challenge.
 *
 * @param saved    false while no level has been won in the account
 * @param level    the rival to face now
 * @param best     the highest level unlocked
 * @param score    sum of the best result at each level
 * @param position place in the ranking, or null without points
 * @param defeats  at this level since the last victory
 * @param worth    the most a victory at this level can give now
 * @param record   the best result so far at this level
 * @param gained   how much the last result added to the score; null when just reading
 */
public record ChallengeDTO(boolean saved, int level, int best, long score, Long position, int defeats,
                           int worth, int record, Long gained, List<Entry> ranking) {

    public record Entry(String username, Long score, Integer level) {}
}
