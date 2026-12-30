package com.neverlucky.login.cosmetics;

import com.neverlucky.login.model.Hero;

/**
 * One item of the catalog. Prices are in cents. hero: for a skin or a weapon, the hero it is for.
 * origin: where it comes from (SHOP items are sold alone; the others come with a pack, the pass,
 * the supporter plan or an event; FREE ones are everyone's). active: false takes it out of the shop, never from its owners.
 */
public record CosmeticItem(
        String id,
        CosmeticType type,
        String namePt, String nameEn,
        String descriptionPt, String descriptionEn,
        String rarity,
        int priceBrlCents, int priceUsdCents,
        boolean active,
        Origin origin,
        Hero hero) {

    public enum Origin { SHOP, PASS, FOUNDER, SUPPORTER, EVENT, FREE }

    /** Where it is equipped. */
    public String slot() {
        return type == CosmeticType.HERO_SKIN || type == CosmeticType.HERO_WEAPON ? type.name() + ":" + hero : type.name();
    }

    public boolean soldAlone() {
        return active && origin == Origin.SHOP && priceBrlCents > 0;
    }

    /** Everyone has it, without a grant. */
    public boolean free() {
        return active && origin == Origin.FREE;
    }

    /** Card backs left the game (no card is ever seen face down): one may be owned, never worn. Emotes are used, not worn, and deck slots are only had. */
    public boolean wearable() {
        return type != CosmeticType.CARD_BACK && type != CosmeticType.EMOTE && type != CosmeticType.DECK_SLOTS;
    }
}
