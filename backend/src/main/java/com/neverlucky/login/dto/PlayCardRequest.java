package com.neverlucky.login.dto;

import jakarta.validation.constraints.NotBlank;

public class PlayCardRequest {

    @NotBlank(message = "cardId is required")
    private String cardId;

    // Optional: only for battlecry effects that require a target
    private String targetId;
    private Boolean targetIsHero;

    public String getCardId() { return cardId; }
    public void setCardId(String cardId) { this.cardId = cardId; }

    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }

    public Boolean getTargetIsHero() { return targetIsHero; }
    public void setTargetIsHero(Boolean targetIsHero) { this.targetIsHero = targetIsHero; }
}
