package com.neverlucky.login.service;

import java.util.Map;

/**
 * Cost and value of each hero power — mirrors HERO_POWER_OPTIONS in
 * frontend/src/utils/constants.js. Both factions have the same powers.
 */
record HeroPower(int cost, int amount, boolean needsTarget) {

    private static final Map<String, HeroPower> BY_NAME = Map.of(
            "fireblast",      new HeroPower(1, 5, true),
            "divine_healing", new HeroPower(1, 5, true),
            "armor",          new HeroPower(0, 4, false),
            "draw",           new HeroPower(2, 2, false),
            "charge",         new HeroPower(0, 1, false),
            "damage_all",     new HeroPower(1, 2, false),
            "mana_boost",     new HeroPower(0, 2, false),
            "resurrect",      new HeroPower(1, 1, false));

    /** "p1_fireblast" and "p2_fireblast" are the same power. */
    static String nameOf(String powerId) {
        return powerId.replaceFirst("^p[12]_", "");
    }

    static HeroPower of(String powerId) {
        HeroPower power = BY_NAME.get(nameOf(powerId));
        if (power == null) throw new IllegalArgumentException("Unknown hero power: " + powerId);
        return power;
    }
}
