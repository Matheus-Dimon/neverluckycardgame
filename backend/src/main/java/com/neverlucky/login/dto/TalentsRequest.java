package com.neverlucky.login.dto;

import jakarta.validation.constraints.Size;

import java.util.List;

/** The talent tree of the preset's hero, which is kept on the player's device, not in the preset. */
public record TalentsRequest(@Size(max = 20) List<@Size(max = 20) String> talents) {}
