package com.neverlucky.login.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** What the Dungeon's screens send. */
public final class RogueRequests {
    private RogueRequests() {}

    public record Start(@NotBlank @Size(max = 16) String hero) {}

    /** How a floor ended: life left and rounds taken, as in the Challenge. */
    public record Result(@NotNull Long runId, @NotNull @Min(1) @Max(1_000) Integer floor, @NotNull Boolean won,
                         @NotNull @Min(0) @Max(1_000) Integer life, @NotNull @Min(1) @Max(1_000) Integer rounds) {}
}
