package com.neverlucky.login.service;

import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Cost and value of each hero power — mirrors HERO_POWER_OPTIONS and HEROES in
 * frontend/src/utils/constants.js. Both factions have the same powers.
 *
 * effect and then: only the powers of the ends of the talent paths (HEROES.specials) — their own
 * effect, and what comes with it. The others are told apart by name (MatchRules.applyHeroPower).
 */
record HeroPower(int cost, int amount, boolean needsTarget, String effect, List<Step> then) {

    /** What comes with the power of the end of a path, after its own effect. */
    record Step(String effect, int amount) {}

    private HeroPower(int cost, int amount, boolean needsTarget) {
        this(cost, amount, needsTarget, null, List.of());
    }

    private static HeroPower special(int cost, String effect, int amount, boolean needsTarget, Step... then) {
        return new HeroPower(cost, amount, needsTarget, effect, List.of(then));
    }

    private static Step step(String effect, int amount) {
        return new Step(effect, amount);
    }

    /** The effects the talents' powerDamage raises (talents.js DAMAGING_POWERS). */
    private static final Set<String> DAMAGE_EFFECTS = Set.of("damage", "smite", "double_shot", "damage_all_enemies", "frost", "drain", "face");

    static boolean isDamage(String effect) {
        return DAMAGE_EFFECTS.contains(effect);
    }

    private static final Map<String, HeroPower> BY_NAME = Map.ofEntries(
            Map.entry("fireblast",      new HeroPower(2, 4, true)),
            Map.entry("divine_healing", new HeroPower(1, 4, true)),
            Map.entry("armor",          new HeroPower(1, 5, false)),
            Map.entry("draw",           new HeroPower(1, 1, false)),
            Map.entry("charge",         new HeroPower(3, 1, false)),
            Map.entry("damage_all",     new HeroPower(1, 1, false)),
            Map.entry("mana_boost",     new HeroPower(0, 1, false)),
            Map.entry("resurrect",      new HeroPower(1, 1, false)),
            Map.entry("storage",        new HeroPower(3, 1, false)),
            // 18 December 2026: a 2/2 soldier, 2 damage to the hero that heals 2, +2/+2 to one ally
            Map.entry("call",           new HeroPower(2, 1, false)),
            Map.entry("siphon",         new HeroPower(2, 2, false)),
            Map.entry("empower",        new HeroPower(2, 2, true)),
            // Each one belongs to a hero (see Hero.powerId) and cannot be chosen
            Map.entry("hero_warrior",   new HeroPower(2, 6, true)),
            Map.entry("hero_mage",      new HeroPower(4, 3, false)),
            Map.entry("hero_archer",    new HeroPower(2, 3, true)),
            Map.entry("hero_priestess", new HeroPower(2, 6, true)),
            Map.entry("hero_enchantress", new HeroPower(2, 3, true)),
            // The heroes' other abilities (Hero.altPowerId), from the fourth row of the talent tree
            Map.entry("hero_warrior_cry",   new HeroPower(3, 1, false)),
            Map.entry("hero_mage_frost",    new HeroPower(3, 3, true)),
            Map.entry("hero_archer_pierce", new HeroPower(2, 4, true)),
            Map.entry("hero_priestess_light", new HeroPower(3, 2, false)),
            Map.entry("hero_enchantress_lullaby", new HeroPower(3, 1, false)),
            // The ends of the paths, as constants.js writes them
            Map.entry("hero_warrior_avalanche", special(4, "damage_all_enemies", 2, false, step("armor", 4))),
            Map.entry("hero_warrior_headsman",  special(3, "smite", 8, true, step("draw", 1))),
            Map.entry("hero_warrior_shout",     special(3, "face", 4, false, step("damage_all_enemies", 1))),
            Map.entry("hero_warrior_guard",     special(4, "summon", 2, false, step("armor", 3))),
            Map.entry("hero_warrior_line",      special(3, "fortify", 2, false, step("armor", 3))),
            Map.entry("hero_warrior_banner",    special(5, "buff_all", 1, false, step("ready", 1))),
            Map.entry("hero_warrior_march",     special(2, "ready", 1, false, step("armor", 2))),
            Map.entry("hero_warrior_spoils",    special(2, "draw", 2, false, step("mana_boost", 1))),
            Map.entry("hero_warrior_reserves",  special(3, "heal", 3, false, step("draw", 2))),
            Map.entry("hero_mage_meteor",       special(6, "damage_all_enemies", 4, false)),
            Map.entry("hero_mage_sunray",       special(5, "damage", 6, true)),
            Map.entry("hero_mage_firerain",     special(5, "damage_all_enemies", 2, false, step("face", 3))),
            Map.entry("hero_mage_servants",     special(6, "summon", 2, false, step("buff_all", 1))),
            Map.entry("hero_mage_blessing",     special(5, "buff_all", 1, false, step("heal", 4))),
            Map.entry("hero_mage_aegis",        special(4, "fortify", 2, false, step("draw", 1))),
            Map.entry("hero_mage_prism",        special(3, "damage", 3, true, step("draw", 1))),
            Map.entry("hero_mage_winter",       special(4, "frost", 2, true, step("draw", 1))),
            Map.entry("hero_mage_flux",         special(3, "draw", 2, false)),
            Map.entry("hero_archer_volley",     special(4, "double_shot", 5, true)),
            Map.entry("hero_archer_fate",       special(5, "destroy", 1, true)),
            Map.entry("hero_archer_bloodarrow", special(3, "drain", 4, false)),
            Map.entry("hero_archer_pack",       special(5, "summon", 2, false, step("ready", 1))),
            Map.entry("hero_archer_aim",        special(4, "ready", 1, false, step("draw", 1))),
            Map.entry("hero_archer_shelter",    special(3, "fortify", 2, false, step("heal", 4))),
            Map.entry("hero_archer_trap",       special(3, "freeze_strongest", 1, false, step("damage_all_enemies", 1))),
            Map.entry("hero_archer_supplies",   special(3, "heal", 6, false, step("draw", 1))),
            Map.entry("hero_archer_ambush",     special(3, "smite", 3, true, step("summon", 1))),
            Map.entry("hero_priestess_judgment", special(5, "damage_all_enemies", 2, false, step("heal", 4))),
            Map.entry("hero_priestess_penance", special(4, "damage", 5, true, step("heal", 2))),
            Map.entry("hero_priestess_tithe", special(3, "face", 3, false, step("draw", 1))),
            Map.entry("hero_priestess_choir", special(5, "summon", 2, false, step("heal_all", 1))),
            Map.entry("hero_priestess_sanctuary", special(4, "buff_all", 1, false, step("heal_all", 1))),
            Map.entry("hero_priestess_anoint", special(3, "empower", 3, true, step("heal", 2))),
            Map.entry("hero_priestess_vigil", special(3, "heal", 5, false, step("draw", 1))),
            Map.entry("hero_priestess_rising", special(6, "raise", 1, false, step("heal", 2))),
            Map.entry("hero_priestess_well", special(2, "heal_all", 1, false, step("mana_boost", 1))),
            Map.entry("hero_enchantress_crescendo", special(5, "damage_all_enemies", 2, false, step("weaken_all", 1))),
            Map.entry("hero_enchantress_highnote", special(3, "smite", 5, true, step("weaken_all", 1))),
            Map.entry("hero_enchantress_ballad", special(4, "drain", 3, false, step("draw", 1))),
            Map.entry("hero_enchantress_march", special(4, "buff_all", 1, false, step("weaken_all", 1))),
            Map.entry("hero_enchantress_duet", special(4, "charm", 4, true, step("summon", 1))),
            Map.entry("hero_enchantress_audience", special(5, "summon", 2, false, step("freeze_strongest", 1))),
            Map.entry("hero_enchantress_pause", special(3, "silence", 1, true, step("draw", 1))),
            Map.entry("hero_enchantress_farewell", special(5, "bounce", 1, true, step("draw", 1))),
            Map.entry("hero_enchantress_medley", special(3, "draw", 2, false, step("weaken_all", 1))));

    /** The powers whose damage the talents' powerDamage raises (talents.js DAMAGING_POWERS). */
    private static final java.util.Set<String> DAMAGING = java.util.Set.of(
            "fireblast", "damage_all", "siphon", "hero_warrior", "hero_mage", "hero_archer",
            "hero_mage_frost", "hero_archer_pierce");

    static boolean dealsDamage(String powerId) {
        return DAMAGING.contains(nameOf(powerId));
    }

    /** What a special can bring to the enemy hero, with `extra` damage from the talents; 0 for the others. */
    int reach(int extra) {
        if (effect == null) return 0;
        int total = toHero(effect, amount, extra);
        for (Step step : then) total += toHero(step.effect(), step.amount(), extra);
        return total;
    }

    private static int toHero(String effect, int amount, int extra) {
        return switch (effect) {
            case "damage", "double_shot", "face", "drain" -> amount + extra;
            default -> 0;
        };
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
