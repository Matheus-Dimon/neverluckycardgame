package com.neverlucky.login.model;

/** Who the player fights as. Each hero brings a power of their own, besides the two chosen ones. */
public enum Hero {
    WARRIOR, MAGE, ARCHER, PRIESTESS, ENCHANTRESS;

    /** Id of the hero's power: mirrors HEROES in frontend/src/utils/constants.js. */
    public String powerId() { return "hero_" + name().toLowerCase(); }

    /** The hero's other ability, which the fourth row of the talent tree swaps in (TalentTree). */
    public String altPowerId() {
        return switch (this) {
            case WARRIOR -> "hero_warrior_cry";
            case MAGE -> "hero_mage_frost";
            case ARCHER -> "hero_archer_pierce";
            case PRIESTESS -> "hero_priestess_light";
            case ENCHANTRESS -> "hero_enchantress_lullaby";
        };
    }
}
