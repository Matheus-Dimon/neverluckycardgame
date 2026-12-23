package com.neverlucky.login.dto;

import jakarta.validation.constraints.Size;

import java.util.List;

/** A hero's talent tree, as ["w_hide:3", ...]: to save it in the account, or beside a preset (which does not hold it). */
public record TalentsRequest(@Size(max = 20) List<@Size(max = 32) String> talents) {}
