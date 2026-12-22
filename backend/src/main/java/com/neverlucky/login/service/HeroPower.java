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
            // 18 December 2026: a 2/2 soldier, 2 damage to the hero that heals 2, +2/+2 to one ally
            Map.entry("call",           new HeroPower(2, 1, false)),
            Map.entry("siphon",         new HeroPower(2, 2, false)),
            Map.entry("empower",        new HeroPower(2, 2, true)),
            // Each one belongs to a hero (see Hero.powerId) and cannot be chosen
            Map.entry("hero_warrior",   new HeroPower(2, 6, true)),
            Map.entry("hero_mage",      new HeroPower(3, 3, false)),
            Map.entry("hero_archer",    new HeroPower(2, 3, true)),
            // The heroes' other abilities (Hero.altPowerId), from the fourth row of the talent tree
            Map.entry("hero_warrior_cry",   new HeroPower(3, 1, false)),
            Map.entry("hero_mage_frost",    new HeroPower(2, 3, true)),
            Map.entry("hero_archer_pierce", new HeroPower(2, 4, true)));

    /** The powers whose damage the talents' powerDamage raises (talents.js DAMAGING_POWERS). */
    private static final java.util.Set<String> DAMAGING = java.util.Set.of(
            "fireblast", "damage_all", "siphon", "hero_warrior", "hero_mage", "hero_archer",
            "hero_mage_frost", "hero_archer_pierce");

    static boolean dealsDamage(String powerId) {
        return DAMAGING.contains(nameOf(powerId));
    }

    /** "p1_fireblast" and "p2_fireblast" are the same power. */
    static String nameOf(String powerId) {
        return powerId.startsWith("p1_") || powerId.startsWith("p2_") ? powerId.substring(3) : powerId;
    }

    static HeroPower of(String powerId) {
        HeroPower power = BY_NAME.get(nameOf(powerId));
        if (power == null) throw new IllegalArgumentException("Unknown hero power: " + powerId);
        return power;
    }

    static void requireChoosable(String powerId) {
        of(powerId);
        // "p1_hero_warrior" is the warrior's own power too: the side's prefix must not hide it
        if (nameOf(powerId).startsWith("hero_")) throw new IllegalArgumentException("This power belongs to a hero");
    }
}
