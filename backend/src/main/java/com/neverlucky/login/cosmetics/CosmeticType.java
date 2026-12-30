package com.neverlucky.login.cosmetics;

/**
 * Kinds of cosmetic. Each one has one slot, except hero skins and hero weapons: one per hero. CARD_BACK is no longer
 * sold or worn; it stays so that rows already stored still read.
 * EMOTE has no slot either: all the ones a player has are at hand in the match (EmoteService).
 * DECK_SLOTS is not worn at all: owning one gives the account more places to save a deck (PresetService).
 */
public enum CosmeticType {
    CARD_BACK, CARD_FRAME, HERO_SKIN, HERO_WEAPON, BOARD, VICTORY_ANIMATION, EMOTE, TITLE, BADGE, DECK_SLOTS
}
