package com.neverlucky.login.cosmetics;

/**
 * Kinds of cosmetic. Each one has one slot, except hero skins: one per hero. CARD_BACK is no longer
 * sold or worn; it stays so that rows already stored still read.
 */
public enum CosmeticType {
    CARD_BACK, CARD_FRAME, HERO_SKIN, BOARD, VICTORY_ANIMATION, EMOTE, TITLE, BADGE
}
