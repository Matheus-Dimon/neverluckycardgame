package com.neverlucky.login.dto;

import com.neverlucky.login.model.Hero;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** talents: the hero's talent tree, as ["w_hide:3", ...]; none when it is left out. */
public record HeroRequest(@NotNull(message = "hero is required") Hero hero, List<@Size(max = 32) String> talents) {}
