package com.neverlucky.login.dto;

import java.util.List;

/**
 * A player's situation in the Dungeon.
 *
 * @param run      the run going on, or null
 * @param best     the best run's score (0 without one)
 * @param bestFloor the floors the best run cleared
 * @param position place in the ranking, or null without points
 * @param gained   what the last floor added; null when just reading
 */
public record RogueDTO(Run run, int best, int bestFloor, Long position, Integer gained, List<Entry> ranking) {

    public record Run(Long id, String hero, int floor, int score, boolean finished) {}

    /** floor: the floors cleared by that run. */
    public record Entry(String username, int score, int floor, String hero) {}
}
