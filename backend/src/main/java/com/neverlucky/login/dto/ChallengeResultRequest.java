package com.neverlucky.login.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * How a match of the Challenge ended.
 *
 * @param life   what the player had left
 * @param rounds how many the match took
 */
public record ChallengeResultRequest(
        @NotNull @Min(1) @Max(10_000) Integer level,
        @NotNull Boolean won,
        @NotNull @Min(0) Integer life,
        @NotNull @Min(1) Integer rounds) {}
