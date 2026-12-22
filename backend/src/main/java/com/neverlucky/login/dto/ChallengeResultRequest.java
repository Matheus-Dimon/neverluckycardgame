package com.neverlucky.login.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * How a match of the Challenge ended. The same ranges as the Dungeon (RogueRequests.Result), far
 * above what a match reaches: without a ceiling, rounds near 2^31 overflowed the score into millions.
 *
 * @param life   what the player had left
 * @param rounds how many the match took
 */
public record ChallengeResultRequest(
        @NotNull @Min(1) @Max(10_000) Integer level,
        @NotNull Boolean won,
        @NotNull @Min(0) @Max(1_000) Integer life,
        @NotNull @Min(1) @Max(1_000) Integer rounds) {}
