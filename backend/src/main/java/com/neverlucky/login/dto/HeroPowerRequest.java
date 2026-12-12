package com.neverlucky.login.dto;

import jakarta.validation.constraints.NotBlank;

public class HeroPowerRequest {

    @NotBlank(message = "powerId is required")
    private String powerId;

    // Only required for targeting powers (fireblast, divine_healing)
    private String targetId;
    private Boolean targetIsHero;

    public String getPowerId() { return powerId; }
    public void setPowerId(String powerId) { this.powerId = powerId; }

    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }

    public Boolean getTargetIsHero() { return targetIsHero; }
    public void setTargetIsHero(Boolean targetIsHero) { this.targetIsHero = targetIsHero; }
}
