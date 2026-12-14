package com.neverlucky.login.dto;

import jakarta.validation.constraints.NotNull;

/** @param first whether the player wants to make the first move of the match */
public record TurnChoiceRequest(@NotNull(message = "first is required") Boolean first) {}
