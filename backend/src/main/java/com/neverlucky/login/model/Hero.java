package com.neverlucky.login.model;

/** Who the player fights as. Each hero brings a power of their own, besides the two chosen ones. */
public enum Hero {
    WARRIOR, MAGE, ARCHER;

    /** Id of the hero's power: mirrors HEROES in frontend/src/utils/constants.js. */
    public String powerId() { return "hero_" + name().toLowerCase(); }
}
