package com.neverlucky.login.service;

import java.util.Map;

/**
 * Cost and value of each hero power — mirrors HERO_POWER_OPTIONS and HEROES in
 * frontend/src/utils/constants.js. Both factions have the same powers.
 */
record HeroPower(int cost, int amount, boolean needsTarget) {

    private static final Map<String, HeroPower> BY_NAME = Map.ofEntries(
            Map.entry("fireblast",      new HeroPower(2, 4, true)),
            Map.entry("divine_healing", new HeroPower(1, 4, true)),
            Map.entry("armor",          new HeroPower(1, 5, false)),
            Map.entry("draw",           new HeroPower(1, 1, false)),
            Map.entry("charge",         new HeroPower(2, 1, false)),
            Map.entry("damage_all",     new HeroPower(1, 1, false)),
            Map.entry("mana_boost",     new HeroPower(0, 1, false)),
            Map.entry("resurrect",      new HeroPower(1, 1, false)),
            Map.entry("storage",        new HeroPower(2, 2, false)),
            // Each one belongs to a hero (see Hero.powerId) and cannot be chosen
            Map.entry("hero_warrior",   new HeroPower(2, 6, true)),
            Map.entry("hero_mage",      new HeroPower(3, 3, false)),
            Map.entry("hero_archer",    new HeroPower(2, 3, true)));

    /** "p1_fireblast" and "p2_fireblast" are the same power. */
    static String nameOf(String powerId) {
        return powerId.replaceFirst("^p[12]_", "");
    }

    static HeroPower of(String powerId) {
        HeroPower power = BY_NAME.get(nameOf(powerId));
        if (power == null) throw new IllegalArgumentException("Unknown hero power: " + powerId);
        return power;
    }

    static void requireChoosable(String powerId) {
        of(powerId);
        if (powerId.startsWith("hero_")) throw new IllegalArgumentException("This power belongs to a hero");
    }
}
