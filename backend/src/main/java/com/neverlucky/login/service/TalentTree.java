package com.neverlucky.login.service;

import com.neverlucky.login.model.Hero;

import java.util.*;

/**
 * The talent tree of each hero — mirrors frontend/src/utils/talents.js, which explains the rules:
 * TALENT_POINTS to spend; each row of a path is a crossroads of three talents, of two ranks of 1 point
 * or one rank of 2 (cost); a row opens with TIER_GATE points per row above it in the same path.
 * At the end of each path waits one of three powers, free, only one in the whole tree (capstone):
 * the talent's id is the power's. A build travels as ["w_u1a:2", "w_m1a:1"].
 */
final class TalentTree {

    private TalentTree() {}

    static final int TALENT_POINTS = 16;
    static final int PATH_POINTS = 10;
    static final int TIER_GATE = 2;
    static final int TIERS = 5;
    static final int CAPSTONE_TIER = TIERS + 1;

    enum Kind {
        HERO_HP, ARMOR, TURN_ARMOR, START_MANA, OPENING_CARDS, UNIT_HP, UNIT_ATK, MELEE_HP, MELEE_ATK,
        RANGED_ATK, SMALL_HP, SMALL_ATK, BIG_HP, BIG_ATK, TAUNT_HP, HEAL_BONUS,
        POWER_DAMAGE, POWER_BURN, POWER_HEAL, POWER_DISCOUNT, SPELL_DAMAGE, SPELL_BURN, SPELL_ARMOR, SPELL_HEAL, ALT_POWER,
        EFFECT_DAMAGE, SPELL_DISCOUNT, SMALL_DISCOUNT, MID_DISCOUNT, BIG_DISCOUNT, SPECIAL
    }

    record Talent(String id, int tier, String path, Map<Kind, Integer> gives, int max) {
        /** Points each rank takes: every row of a path is worth two, the power of its end nothing. */
        int cost() { return tier == CAPSTONE_TIER ? 0 : max == 1 ? 2 : 1; }

        /** Only one talent of a fork can be held: a row of a path, or all the powers of the ends together. */
        String fork() { return tier == CAPSTONE_TIER ? "capstone" : path + tier; }
    }

    private static Talent t(String id, int tier, String path, Map<Kind, Integer> gives, int max) {
        return new Talent(id, tier, path, gives, max);
    }

    private static final Map<Hero, List<Talent>> TREES = Map.of(
            Hero.WARRIOR, List.of(
                    t("w_d1a", 1, "magic", Map.of(Kind.POWER_DAMAGE, 1), 1),
                    t("w_d1b", 1, "magic", Map.of(Kind.EFFECT_DAMAGE, 1), 1),
                    t("w_d1c", 1, "magic", Map.of(Kind.SPELL_DAMAGE, 1), 1),
                    t("w_d2a", 2, "magic", Map.of(Kind.HERO_HP, 2), 2),
                    t("w_d2b", 2, "magic", Map.of(Kind.ARMOR, 2), 2),
                    t("w_d2c", 2, "magic", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("w_d3a", 3, "magic", Map.of(Kind.POWER_BURN, 1), 1),
                    t("w_d3b", 3, "magic", Map.of(Kind.SPELL_BURN, 1), 1),
                    t("w_d3c", 3, "magic", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("w_d4a", 4, "magic", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("w_d4b", 4, "magic", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("w_d4c", 4, "magic", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("w_d5a", 5, "magic", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("w_d5b", 5, "magic", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("w_d5c", 5, "magic", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("w_u1a", 1, "army", Map.of(Kind.MELEE_HP, 1), 1),
                    t("w_u1b", 1, "army", Map.of(Kind.SMALL_ATK, 1), 1),
                    t("w_u1c", 1, "army", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("w_u2a", 2, "army", Map.of(Kind.HERO_HP, 2), 2),
                    t("w_u2b", 2, "army", Map.of(Kind.ARMOR, 2), 2),
                    t("w_u2c", 2, "army", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("w_u3a", 3, "army", Map.of(Kind.SMALL_HP, 1), 1),
                    t("w_u3b", 3, "army", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("w_u3c", 3, "army", Map.of(Kind.RANGED_ATK, 1), 1),
                    t("w_u4a", 4, "army", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("w_u4b", 4, "army", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("w_u4c", 4, "army", Map.of(Kind.ALT_POWER, 1), 1),
                    t("w_u5a", 5, "army", Map.of(Kind.MELEE_ATK, 1), 1),
                    t("w_u5b", 5, "army", Map.of(Kind.BIG_HP, 2), 1),
                    t("w_u5c", 5, "army", Map.of(Kind.BIG_ATK, 1), 1),
                    t("w_m1a", 1, "mana", Map.of(Kind.START_MANA, 1), 1),
                    t("w_m1b", 1, "mana", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("w_m1c", 1, "mana", Map.of(Kind.SMALL_DISCOUNT, 1), 1),
                    t("w_m2a", 2, "mana", Map.of(Kind.HERO_HP, 2), 2),
                    t("w_m2b", 2, "mana", Map.of(Kind.ARMOR, 2), 2),
                    t("w_m2c", 2, "mana", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("w_m3a", 3, "mana", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("w_m3b", 3, "mana", Map.of(Kind.MID_DISCOUNT, 1), 1),
                    t("w_m3c", 3, "mana", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("w_m4a", 4, "mana", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("w_m4b", 4, "mana", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("w_m4c", 4, "mana", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("w_m5a", 5, "mana", Map.of(Kind.BIG_DISCOUNT, 1), 1),
                    t("w_m5b", 5, "mana", Map.of(Kind.UNIT_HP, 1), 1),
                    t("w_m5c", 5, "mana", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("hero_warrior_avalanche", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_warrior_headsman", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_warrior_shout", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_warrior_guard", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_warrior_line", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_warrior_banner", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_warrior_march", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_warrior_spoils", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_warrior_reserves", 6, "mana", Map.of(Kind.SPECIAL, 1), 1)),
            Hero.MAGE, List.of(
                    t("m_d1a", 1, "magic", Map.of(Kind.POWER_DAMAGE, 1), 1),
                    t("m_d1b", 1, "magic", Map.of(Kind.EFFECT_DAMAGE, 1), 1),
                    t("m_d1c", 1, "magic", Map.of(Kind.SPELL_DAMAGE, 1), 1),
                    t("m_d2a", 2, "magic", Map.of(Kind.HERO_HP, 2), 2),
                    t("m_d2b", 2, "magic", Map.of(Kind.ARMOR, 2), 2),
                    t("m_d2c", 2, "magic", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("m_d3a", 3, "magic", Map.of(Kind.POWER_BURN, 1), 1),
                    t("m_d3b", 3, "magic", Map.of(Kind.SPELL_BURN, 1), 1),
                    t("m_d3c", 3, "magic", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("m_d4a", 4, "magic", Map.of(Kind.ALT_POWER, 1), 1),
                    t("m_d4b", 4, "magic", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("m_d4c", 4, "magic", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("m_d5a", 5, "magic", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("m_d5b", 5, "magic", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("m_d5c", 5, "magic", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("m_u1a", 1, "army", Map.of(Kind.MELEE_HP, 1), 1),
                    t("m_u1b", 1, "army", Map.of(Kind.SMALL_ATK, 1), 1),
                    t("m_u1c", 1, "army", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("m_u2a", 2, "army", Map.of(Kind.HERO_HP, 2), 2),
                    t("m_u2b", 2, "army", Map.of(Kind.ARMOR, 2), 2),
                    t("m_u2c", 2, "army", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("m_u3a", 3, "army", Map.of(Kind.SMALL_HP, 1), 1),
                    t("m_u3b", 3, "army", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("m_u3c", 3, "army", Map.of(Kind.RANGED_ATK, 1), 1),
                    t("m_u4a", 4, "army", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("m_u4b", 4, "army", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("m_u4c", 4, "army", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("m_u5a", 5, "army", Map.of(Kind.MELEE_ATK, 1), 1),
                    t("m_u5b", 5, "army", Map.of(Kind.BIG_HP, 2), 1),
                    t("m_u5c", 5, "army", Map.of(Kind.BIG_ATK, 1), 1),
                    t("m_m1a", 1, "mana", Map.of(Kind.START_MANA, 1), 1),
                    t("m_m1b", 1, "mana", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("m_m1c", 1, "mana", Map.of(Kind.SMALL_DISCOUNT, 1), 1),
                    t("m_m2a", 2, "mana", Map.of(Kind.HERO_HP, 2), 2),
                    t("m_m2b", 2, "mana", Map.of(Kind.ARMOR, 2), 2),
                    t("m_m2c", 2, "mana", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("m_m3a", 3, "mana", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("m_m3b", 3, "mana", Map.of(Kind.MID_DISCOUNT, 1), 1),
                    t("m_m3c", 3, "mana", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("m_m4a", 4, "mana", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("m_m4b", 4, "mana", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("m_m4c", 4, "mana", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("m_m5a", 5, "mana", Map.of(Kind.BIG_DISCOUNT, 1), 1),
                    t("m_m5b", 5, "mana", Map.of(Kind.UNIT_HP, 1), 1),
                    t("m_m5c", 5, "mana", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("hero_mage_meteor", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_mage_sunray", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_mage_firerain", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_mage_servants", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_mage_blessing", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_mage_aegis", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_mage_prism", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_mage_winter", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_mage_flux", 6, "mana", Map.of(Kind.SPECIAL, 1), 1)),
            Hero.ARCHER, List.of(
                    t("a_d1a", 1, "magic", Map.of(Kind.POWER_DAMAGE, 1), 1),
                    t("a_d1b", 1, "magic", Map.of(Kind.EFFECT_DAMAGE, 1), 1),
                    t("a_d1c", 1, "magic", Map.of(Kind.SPELL_DAMAGE, 1), 1),
                    t("a_d2a", 2, "magic", Map.of(Kind.HERO_HP, 2), 2),
                    t("a_d2b", 2, "magic", Map.of(Kind.ARMOR, 2), 2),
                    t("a_d2c", 2, "magic", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("a_d3a", 3, "magic", Map.of(Kind.POWER_BURN, 1), 1),
                    t("a_d3b", 3, "magic", Map.of(Kind.SPELL_BURN, 1), 1),
                    t("a_d3c", 3, "magic", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("a_d4a", 4, "magic", Map.of(Kind.ALT_POWER, 1), 1),
                    t("a_d4b", 4, "magic", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("a_d4c", 4, "magic", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("a_d5a", 5, "magic", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("a_d5b", 5, "magic", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("a_d5c", 5, "magic", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("a_u1a", 1, "army", Map.of(Kind.MELEE_HP, 1), 1),
                    t("a_u1b", 1, "army", Map.of(Kind.SMALL_ATK, 1), 1),
                    t("a_u1c", 1, "army", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("a_u2a", 2, "army", Map.of(Kind.HERO_HP, 2), 2),
                    t("a_u2b", 2, "army", Map.of(Kind.ARMOR, 2), 2),
                    t("a_u2c", 2, "army", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("a_u3a", 3, "army", Map.of(Kind.SMALL_HP, 1), 1),
                    t("a_u3b", 3, "army", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("a_u3c", 3, "army", Map.of(Kind.RANGED_ATK, 1), 1),
                    t("a_u4a", 4, "army", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("a_u4b", 4, "army", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("a_u4c", 4, "army", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("a_u5a", 5, "army", Map.of(Kind.MELEE_ATK, 1), 1),
                    t("a_u5b", 5, "army", Map.of(Kind.BIG_HP, 2), 1),
                    t("a_u5c", 5, "army", Map.of(Kind.BIG_ATK, 1), 1),
                    t("a_m1a", 1, "mana", Map.of(Kind.START_MANA, 1), 1),
                    t("a_m1b", 1, "mana", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("a_m1c", 1, "mana", Map.of(Kind.SMALL_DISCOUNT, 1), 1),
                    t("a_m2a", 2, "mana", Map.of(Kind.HERO_HP, 2), 2),
                    t("a_m2b", 2, "mana", Map.of(Kind.ARMOR, 2), 2),
                    t("a_m2c", 2, "mana", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("a_m3a", 3, "mana", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("a_m3b", 3, "mana", Map.of(Kind.MID_DISCOUNT, 1), 1),
                    t("a_m3c", 3, "mana", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("a_m4a", 4, "mana", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("a_m4b", 4, "mana", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("a_m4c", 4, "mana", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("a_m5a", 5, "mana", Map.of(Kind.BIG_DISCOUNT, 1), 1),
                    t("a_m5b", 5, "mana", Map.of(Kind.UNIT_HP, 1), 1),
                    t("a_m5c", 5, "mana", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("hero_archer_volley", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_archer_fate", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_archer_bloodarrow", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_archer_pack", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_archer_aim", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_archer_shelter", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_archer_trap", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_archer_supplies", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_archer_ambush", 6, "mana", Map.of(Kind.SPECIAL, 1), 1)),
            Hero.PRIESTESS, List.of(
                    t("p_d1a", 1, "magic", Map.of(Kind.POWER_DAMAGE, 1), 1),
                    t("p_d1b", 1, "magic", Map.of(Kind.EFFECT_DAMAGE, 1), 1),
                    t("p_d1c", 1, "magic", Map.of(Kind.SPELL_DAMAGE, 1), 1),
                    t("p_d2a", 2, "magic", Map.of(Kind.HERO_HP, 2), 2),
                    t("p_d2b", 2, "magic", Map.of(Kind.ARMOR, 2), 2),
                    t("p_d2c", 2, "magic", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("p_d3a", 3, "magic", Map.of(Kind.POWER_BURN, 1), 1),
                    t("p_d3b", 3, "magic", Map.of(Kind.SPELL_BURN, 1), 1),
                    t("p_d3c", 3, "magic", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("p_d4a", 4, "magic", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("p_d4b", 4, "magic", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("p_d4c", 4, "magic", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("p_d5a", 5, "magic", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("p_d5b", 5, "magic", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("p_d5c", 5, "magic", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("p_u1a", 1, "army", Map.of(Kind.MELEE_HP, 1), 1),
                    t("p_u1b", 1, "army", Map.of(Kind.SMALL_ATK, 1), 1),
                    t("p_u1c", 1, "army", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("p_u2a", 2, "army", Map.of(Kind.HERO_HP, 2), 2),
                    t("p_u2b", 2, "army", Map.of(Kind.ARMOR, 2), 2),
                    t("p_u2c", 2, "army", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("p_u3a", 3, "army", Map.of(Kind.SMALL_HP, 1), 1),
                    t("p_u3b", 3, "army", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("p_u3c", 3, "army", Map.of(Kind.RANGED_ATK, 1), 1),
                    t("p_u4a", 4, "army", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("p_u4b", 4, "army", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("p_u4c", 4, "army", Map.of(Kind.ALT_POWER, 1), 1),
                    t("p_u5a", 5, "army", Map.of(Kind.MELEE_ATK, 1), 1),
                    t("p_u5b", 5, "army", Map.of(Kind.BIG_HP, 2), 1),
                    t("p_u5c", 5, "army", Map.of(Kind.BIG_ATK, 1), 1),
                    t("p_m1a", 1, "mana", Map.of(Kind.START_MANA, 1), 1),
                    t("p_m1b", 1, "mana", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("p_m1c", 1, "mana", Map.of(Kind.SMALL_DISCOUNT, 1), 1),
                    t("p_m2a", 2, "mana", Map.of(Kind.HERO_HP, 2), 2),
                    t("p_m2b", 2, "mana", Map.of(Kind.ARMOR, 2), 2),
                    t("p_m2c", 2, "mana", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("p_m3a", 3, "mana", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("p_m3b", 3, "mana", Map.of(Kind.MID_DISCOUNT, 1), 1),
                    t("p_m3c", 3, "mana", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("p_m4a", 4, "mana", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("p_m4b", 4, "mana", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("p_m4c", 4, "mana", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("p_m5a", 5, "mana", Map.of(Kind.BIG_DISCOUNT, 1), 1),
                    t("p_m5b", 5, "mana", Map.of(Kind.UNIT_HP, 1), 1),
                    t("p_m5c", 5, "mana", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("hero_priestess_judgment", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_priestess_penance", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_priestess_tithe", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_priestess_choir", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_priestess_sanctuary", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_priestess_anoint", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_priestess_vigil", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_priestess_rising", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_priestess_well", 6, "mana", Map.of(Kind.SPECIAL, 1), 1)),
            Hero.ENCHANTRESS, List.of(
                    t("e_d1a", 1, "magic", Map.of(Kind.POWER_DAMAGE, 1), 1),
                    t("e_d1b", 1, "magic", Map.of(Kind.EFFECT_DAMAGE, 1), 1),
                    t("e_d1c", 1, "magic", Map.of(Kind.SPELL_DAMAGE, 1), 1),
                    t("e_d2a", 2, "magic", Map.of(Kind.HERO_HP, 2), 2),
                    t("e_d2b", 2, "magic", Map.of(Kind.ARMOR, 2), 2),
                    t("e_d2c", 2, "magic", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("e_d3a", 3, "magic", Map.of(Kind.POWER_BURN, 1), 1),
                    t("e_d3b", 3, "magic", Map.of(Kind.SPELL_BURN, 1), 1),
                    t("e_d3c", 3, "magic", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("e_d4a", 4, "magic", Map.of(Kind.ALT_POWER, 1), 1),
                    t("e_d4b", 4, "magic", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("e_d4c", 4, "magic", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("e_d5a", 5, "magic", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("e_d5b", 5, "magic", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("e_d5c", 5, "magic", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("e_u1a", 1, "army", Map.of(Kind.MELEE_HP, 1), 1),
                    t("e_u1b", 1, "army", Map.of(Kind.SMALL_ATK, 1), 1),
                    t("e_u1c", 1, "army", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("e_u2a", 2, "army", Map.of(Kind.HERO_HP, 2), 2),
                    t("e_u2b", 2, "army", Map.of(Kind.ARMOR, 2), 2),
                    t("e_u2c", 2, "army", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("e_u3a", 3, "army", Map.of(Kind.SMALL_HP, 1), 1),
                    t("e_u3b", 3, "army", Map.of(Kind.HEAL_BONUS, 1), 1),
                    t("e_u3c", 3, "army", Map.of(Kind.RANGED_ATK, 1), 1),
                    t("e_u4a", 4, "army", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("e_u4b", 4, "army", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("e_u4c", 4, "army", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("e_u5a", 5, "army", Map.of(Kind.MELEE_ATK, 1), 1),
                    t("e_u5b", 5, "army", Map.of(Kind.BIG_HP, 2), 1),
                    t("e_u5c", 5, "army", Map.of(Kind.BIG_ATK, 1), 1),
                    t("e_m1a", 1, "mana", Map.of(Kind.START_MANA, 1), 1),
                    t("e_m1b", 1, "mana", Map.of(Kind.OPENING_CARDS, 1), 1),
                    t("e_m1c", 1, "mana", Map.of(Kind.SMALL_DISCOUNT, 1), 1),
                    t("e_m2a", 2, "mana", Map.of(Kind.HERO_HP, 2), 2),
                    t("e_m2b", 2, "mana", Map.of(Kind.ARMOR, 2), 2),
                    t("e_m2c", 2, "mana", Map.of(Kind.POWER_HEAL, 1), 1),
                    t("e_m3a", 3, "mana", Map.of(Kind.POWER_DISCOUNT, 1), 1),
                    t("e_m3b", 3, "mana", Map.of(Kind.MID_DISCOUNT, 1), 1),
                    t("e_m3c", 3, "mana", Map.of(Kind.SPELL_DISCOUNT, 1), 1),
                    t("e_m4a", 4, "mana", Map.of(Kind.TURN_ARMOR, 1), 1),
                    t("e_m4b", 4, "mana", Map.of(Kind.SPELL_ARMOR, 1), 1),
                    t("e_m4c", 4, "mana", Map.of(Kind.SPELL_HEAL, 1), 1),
                    t("e_m5a", 5, "mana", Map.of(Kind.BIG_DISCOUNT, 1), 1),
                    t("e_m5b", 5, "mana", Map.of(Kind.UNIT_HP, 1), 1),
                    t("e_m5c", 5, "mana", Map.of(Kind.TAUNT_HP, 1), 1),
                    t("hero_enchantress_crescendo", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_enchantress_highnote", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_enchantress_ballad", 6, "magic", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_enchantress_march", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_enchantress_duet", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_enchantress_audience", 6, "army", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_enchantress_pause", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_enchantress_farewell", 6, "mana", Map.of(Kind.SPECIAL, 1), 1),
                    t("hero_enchantress_medley", 6, "mana", Map.of(Kind.SPECIAL, 1), 1)));

    /** What the ranked bot brings in each of its styles (talents.js, builds). */
    private static final Map<Hero, List<List<String>>> BUILDS = Map.of(
            Hero.WARRIOR, List.of(
                    List.of("w_u1b:1", "w_u2a:2", "w_u3c:1", "w_u4a:1", "w_u5a:1", "w_m1a:1", "w_m2b:2", "w_m3b:1", "hero_warrior_banner:1"),
                    List.of("w_m1b:1", "w_m2a:2", "w_m3c:1", "w_m4a:1", "w_m5a:1", "w_u1a:1", "w_u2b:2", "w_u3b:1", "hero_warrior_reserves:1")),
            Hero.MAGE, List.of(
                    List.of("m_d1c:1", "m_d2a:2", "m_d3b:1", "m_d4b:1", "m_d5b:1", "m_m1a:1", "m_m2b:2", "m_m3b:1", "hero_mage_firerain:1"),
                    List.of("m_m1b:1", "m_m2a:2", "m_m3c:1", "m_m4b:1", "m_m5a:1", "m_d1c:1", "m_d2b:2", "m_d3a:1", "hero_mage_prism:1")),
            Hero.ARCHER, List.of(
                    List.of("a_u1b:1", "a_u2a:2", "a_u3c:1", "a_u4a:1", "a_u5a:1", "a_m1a:1", "a_m2b:2", "a_m3b:1", "hero_archer_pack:1"),
                    List.of("a_m1b:1", "a_m2a:2", "a_m3c:1", "a_m4a:1", "a_m5a:1", "a_d1b:1", "a_d2b:2", "a_d3a:1", "hero_archer_ambush:1")),
            Hero.PRIESTESS, List.of(
                    List.of("p_u1b:1", "p_u2a:2", "p_u3b:1", "p_u4a:1", "p_u5a:1", "p_m1a:1", "p_m2b:2", "p_m3b:1", "hero_priestess_choir:1"),
                    List.of("p_m1b:1", "p_m2a:2", "p_m3c:1", "p_m4a:1", "p_m5a:1", "p_u1a:1", "p_u2b:2", "p_u3b:1", "hero_priestess_vigil:1")),
            Hero.ENCHANTRESS, List.of(
                    List.of("e_u1b:1", "e_u2a:2", "e_u3a:1", "e_u4a:1", "e_u5a:1", "e_m1a:1", "e_m2b:2", "e_m3c:1", "hero_enchantress_march:1"),
                    List.of("e_m1b:1", "e_m2a:2", "e_m3c:1", "e_m4b:1", "e_m5a:1", "e_d1c:1", "e_d2b:2", "e_d3b:1", "hero_enchantress_medley:1")));

    private static Optional<Talent> talentOf(Hero hero, String id) {
        return TREES.getOrDefault(hero, List.of()).stream().filter(t -> t.id().equals(id)).findFirst();
    }

    static int costOf(Hero hero, String id) {
        return talentOf(hero, id).map(Talent::cost).orElse(0);
    }

    /** ["w_hide:3"] → {w_hide=3}; null for an entry that is not "id:rank". */
    static Map<String, Integer> decode(List<String> talents) {
        Map<String, Integer> build = new LinkedHashMap<>();
        for (String entry : talents == null ? List.<String>of() : talents) {
            String[] parts = String.valueOf(entry).split(":");
            if (parts.length != 2 || !parts[1].matches("\\d{1,2}") || build.containsKey(parts[0])) return null;
            build.put(parts[0], Integer.parseInt(parts[1]));
        }
        return build;
    }

    /** Whether the build follows every rule of the hero's tree (no hero: no talents). */
    static boolean valid(Hero hero, List<String> talents) {
        Map<String, Integer> build = decode(talents);
        if (build == null) return false;
        if (hero == null) return build.isEmpty();
        int total = 0;
        Set<String> taken = new HashSet<>();
        for (var entry : build.entrySet()) {
            Talent talent = talentOf(hero, entry.getKey()).orElse(null);
            int rank = entry.getValue();
            if (talent == null || rank < 1 || rank > talent.max()) return false;
            if (spentInPath(hero, build, talent.path(), talent.tier()) < (talent.tier() - 1) * TIER_GATE) return false;
            if (!taken.add(talent.fork())) return false;
            total += rank * talent.cost();
        }
        return total <= TALENT_POINTS;
    }

    /** Points spent in one path, in the rows before `tier`. */
    private static int spentInPath(Hero hero, Map<String, Integer> build, String path, int tier) {
        int sum = 0;
        for (var entry : build.entrySet())
            sum += talentOf(hero, entry.getKey()).filter(t -> t.path().equals(path) && t.tier() < tier)
                    .map(t -> entry.getValue() * t.cost()).orElse(0);
        return sum;
    }

    /** What a build adds, of one kind; nothing for a build that breaks the rules. */
    static int total(Hero hero, List<String> talents, Kind kind) {
        if (hero == null || talents == null || talents.isEmpty()) return 0;
        return sum(hero, talents).totals().getOrDefault(kind, 0);
    }

    // The rules ask for these numbers at every step, and the ranked bot tries thousands of steps a move
    private record Build(Hero hero, List<String> talents) {}
    private record Sum(Map<Kind, Integer> totals, String special) {}
    private static final Map<Build, Sum> SUMS = new java.util.concurrent.ConcurrentHashMap<>();

    private static Sum sum(Hero hero, List<String> talents) {
        Sum known = SUMS.get(new Build(hero, talents));
        if (known == null) {
            if (SUMS.size() > 2000) SUMS.clear(); // builds come from the players: it never grows for ever
            known = add(hero, talents);
            SUMS.put(new Build(hero, List.copyOf(talents)), known);
        }
        return known;
    }

    private static Sum add(Hero hero, List<String> talents) {
        Map<Kind, Integer> totals = new EnumMap<>(Kind.class);
        String special = null;
        if (!valid(hero, talents)) return new Sum(totals, special);
        for (var entry : decode(talents).entrySet()) {
            Talent talent = talentOf(hero, entry.getKey()).orElseThrow();
            talent.gives().forEach((kind, amount) -> totals.merge(kind, amount * entry.getValue(), Integer::sum));
            if (talent.gives().containsKey(Kind.SPECIAL)) special = talent.id();
        }
        return new Sum(totals, special);
    }

    /** The id of the power the hero brings: the one of the end of a path, else the other one from the fourth row, else its own. */
    static String signaturePower(Hero hero, List<String> talents) {
        if (hero == null) return null;
        if (talents != null && !talents.isEmpty() && sum(hero, talents).special() != null) return sum(hero, talents).special();
        return total(hero, talents, Kind.ALT_POWER) > 0 ? hero.altPowerId() : hero.powerId();
    }

    /** The build of the ranked bot in one of its styles (talents.js defaultBuild): 0 tempo, 1 value. */
    static List<String> defaultBuild(Hero hero, int style) {
        List<List<String>> builds = BUILDS.get(hero);
        return builds == null ? new ArrayList<>() : new ArrayList<>(builds.get(style));
    }
}
