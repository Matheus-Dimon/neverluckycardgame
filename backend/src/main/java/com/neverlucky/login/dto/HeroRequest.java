package com.neverlucky.login.dto;

import com.neverlucky.login.model.Hero;
import jakarta.validation.constraints.NotNull;

public record HeroRequest(@NotNull(message = "hero is required") Hero hero) {}
