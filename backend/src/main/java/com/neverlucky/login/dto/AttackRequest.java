package com.neverlucky.login.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class AttackRequest {

    @NotBlank(message = "attackerId is required")
    private String attackerId;

    // null when attacking the hero
    private String targetId;

    @NotNull(message = "targetIsHero is required")
    private Boolean targetIsHero;

    public String getAttackerId() { return attackerId; }
    public void setAttackerId(String attackerId) { this.attackerId = attackerId; }

    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }

    public Boolean getTargetIsHero() { return targetIsHero; }
    public void setTargetIsHero(Boolean targetIsHero) { this.targetIsHero = targetIsHero; }
}
