package com.neverlucky.login.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Progress made on a device before it was kept in the account. */
public record ChallengeImportRequest(@NotNull @Min(1) @Max(100) Integer level,
                                     @NotNull @Min(1) @Max(100) Integer best) {}
