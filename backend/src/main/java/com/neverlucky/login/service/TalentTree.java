package com.neverlucky.login.service;

import com.neverlucky.login.model.Hero;

import java.util.*;

/**
 * The talent tree of each hero — mirrors frontend/src/utils/talents.js, which explains the rules:
 * TALENT_POINTS to spend, at most `max` in each talent, a row opens with TIER_GATE points per row
 * above it, talents with the same `fork` shut each other out, and the last row asks for PATH_GATE
 * points in the talent's own path. A build travels as ["w_hide:3", "w_ranks:2"].
 */
final class TalentTree {

    private TalentTree() {}

    static final int TALENT_POINTS = 14;
    static final int TIER_GATE = 3;
    static final int PATH_GATE = 5;
    static final int TIERS = 5;

    enum Kind {
        HERO_HP, ARMOR, TURN_ARMOR, START_MANA, OPENING_CARDS, UNIT_HP, UNIT_ATK, MELEE_HP, MELEE_ATK,
        RANGED_ATK, SMALL_HP, SMALL_ATK, BIG_HP, BIG_ATK, TAUNT_HP, HEAL_BONUS,
        POWER_DAMAGE, POWER_BURN, POWER_HEAL, POWER_DISCOUNT, SPELL_DAMAGE, SPELL_BURN, SPELL_ARMOR, SPELL_HEAL, ALT_POWER
    }

    record Talent(String id, int tier, String path, Map<Kind, Integer> gives, int max, String fork) {}

    private static Talent t(String id, int tier, String path, Map<Kind, Integer> gives, int max, String fork) {
        return new Talent(id, tier, path, gives, max, fork);
    }

    private static final Map<Hero, List<Talent>> TREES = Map.of(
            Hero.WARRIOR, List.of(
                    t("w_hide", 1, "guard", Map.of(Kind.HERO_HP, 3), 3, null),
                    t("w_plate", 1, "guard", Map.of(Kind.ARMOR, 3), 2, null),
                    t("w_scars", 1, "fury", Map.of(Kind.POWER_BURN, 1), 2, null),
                    t("w_blood", 1, "fury", Map.of(Kind.SMALL_ATK, 1), 1, null),
                    t("w_ranks", 1, "host", Map.of(Kind.MELEE_HP, 1), 2, null),
                    t("w_muster", 1, "host", Map.of(Kind.TAUNT_HP, 2), 1, null),
                    t("w_iron", 2, "guard", Map.of(Kind.ARMOR, 3), 1, null),
                    t("w_arm", 2, "fury", Map.of(Kind.POWER_DAMAGE, 1), 1, null),
                    t("w_edge", 2, "fury", Map.of(Kind.MELEE_ATK, 1), 1, null),
                    t("w_drill", 2, "host", Map.of(Kind.UNIT_HP, 1), 1, null),
                    t("w_tower", 2, "guard", Map.of(Kind.SPELL_ARMOR, 1), 2, "a"),
                    t("w_hunt", 2, "fury", Map.of(Kind.BIG_ATK, 1), 2, "a"),
                    t("w_veterans", 2, "host", Map.of(Kind.BIG_HP, 1), 2, "a"),
                    t("w_bulwark", 3, "guard", Map.of(Kind.HERO_HP, 4), 2, null),
                    t("w_wall", 3, "guard", Map.of(Kind.ARMOR, 4), 1, null),
                    t("w_wrath", 3, "fury", Map.of(Kind.UNIT_ATK, 1), 1, null),
                    t("w_levy", 3, "host", Map.of(Kind.SMALL_HP, 1), 2, null),
                    t("w_mend", 3, "guard", Map.of(Kind.TURN_ARMOR, 1), 1, "b"),
                    t("w_trophy", 3, "fury", Map.of(Kind.POWER_BURN, 1), 1, "b"),
                    t("w_supply", 3, "host", Map.of(Kind.HEAL_BONUS, 2), 1, "b"),
                    t("w_oath", 4, "guard", Map.of(Kind.HERO_HP, 6, Kind.ARMOR, 3), 1, "c"),
                    t("w_master", 4, "fury", Map.of(Kind.POWER_DAMAGE, 1), 1, "c"),
                    t("w_cry", 4, "host", Map.of(Kind.ALT_POWER, 1), 1, "c"),
                    t("w_colossus", 5, "guard", Map.of(Kind.TURN_ARMOR, 1, Kind.HERO_HP, 4), 1, "d"),
                    t("w_headsman", 5, "fury", Map.of(Kind.POWER_DISCOUNT, 1, Kind.MELEE_ATK, 1), 1, "d"),
                    t("w_warlord", 5, "host", Map.of(Kind.UNIT_HP, 1, Kind.MELEE_HP, 1), 1, "d")),
            Hero.MAGE, List.of(
                    t("m_ash", 1, "fire", Map.of(Kind.BIG_ATK, 1), 2, null),
                    t("m_cinder", 1, "fire", Map.of(Kind.SMALL_ATK, 1), 1, null),
                    t("m_mind", 1, "arcane", Map.of(Kind.SPELL_DAMAGE, 1), 1, null),
                    t("m_scroll", 1, "arcane", Map.of(Kind.SPELL_BURN, 1), 1, null),
                    t("m_ward", 1, "ward", Map.of(Kind.ARMOR, 3), 2, null),
                    t("m_vigor", 1, "ward", Map.of(Kind.HERO_HP, 3), 2, null),
                    t("m_burn", 2, "fire", Map.of(Kind.POWER_DAMAGE, 1), 1, null),
                    t("m_grace", 2, "ward", Map.of(Kind.POWER_HEAL, 1), 2, null),
                    t("m_aegis", 2, "ward", Map.of(Kind.HERO_HP, 3), 1, null),
                    t("m_pyre", 2, "fire", Map.of(Kind.RANGED_ATK, 1), 2, "a"),
                    t("m_veil", 2, "arcane", Map.of(Kind.POWER_BURN, 1), 2, "a"),
                    t("m_font", 2, "ward", Map.of(Kind.SPELL_HEAL, 1), 2, "a"),
                    t("m_deep", 3, "arcane", Map.of(Kind.SPELL_DAMAGE, 1), 1, null),
                    t("m_stone", 3, "ward", Map.of(Kind.HERO_HP, 4), 2, null),
                    t("m_scholars", 3, "fire", Map.of(Kind.MELEE_ATK, 1), 1, null),
                    t("m_fervor", 3, "fire", Map.of(Kind.UNIT_ATK, 1), 1, "b"),
                    t("m_library", 3, "arcane", Map.of(Kind.SPELL_BURN, 1), 1, "b"),
                    t("m_rune", 3, "ward", Map.of(Kind.TURN_ARMOR, 1), 1, "b"),
                    t("m_overload", 4, "fire", Map.of(Kind.POWER_DAMAGE, 1), 1, "c"),
                    t("m_frost", 4, "arcane", Map.of(Kind.ALT_POWER, 1), 1, "c"),
                    t("m_sanctum", 4, "ward", Map.of(Kind.HERO_HP, 5, Kind.ARMOR, 3), 1, "c"),
                    t("m_phoenix", 5, "fire", Map.of(Kind.POWER_DISCOUNT, 1, Kind.RANGED_ATK, 1), 1, "d"),
                    t("m_archmage", 5, "arcane", Map.of(Kind.SPELL_DAMAGE, 1, Kind.POWER_BURN, 1), 1, "d"),
                    t("m_eternal", 5, "ward", Map.of(Kind.TURN_ARMOR, 1, Kind.HERO_HP, 5), 1, "d")),
            Hero.ARCHER, List.of(
                    t("a_eye", 1, "marks", Map.of(Kind.RANGED_ATK, 1), 2, null),
                    t("a_pack", 1, "marks", Map.of(Kind.SMALL_ATK, 1), 1, null),
                    t("a_leech", 1, "hunt", Map.of(Kind.POWER_BURN, 1), 2, null),
                    t("a_trail", 1, "hunt", Map.of(Kind.SPELL_BURN, 1), 1, null),
                    t("a_light", 1, "wild", Map.of(Kind.HERO_HP, 3), 2, null),
                    t("a_hide", 1, "wild", Map.of(Kind.ARMOR, 2), 2, null),
                    t("a_barb", 2, "hunt", Map.of(Kind.POWER_DAMAGE, 1), 1, null),
                    t("a_balm", 2, "wild", Map.of(Kind.POWER_HEAL, 1), 1, null),
                    t("a_watch", 2, "wild", Map.of(Kind.ARMOR, 3), 2, null),
                    t("a_scouts", 2, "marks", Map.of(Kind.BIG_ATK, 1), 2, "a"),
                    t("a_snare", 2, "hunt", Map.of(Kind.SPELL_DAMAGE, 1), 1, "a"),
                    t("a_fence", 2, "wild", Map.of(Kind.SPELL_HEAL, 1), 2, "a"),
                    t("a_true", 3, "marks", Map.of(Kind.UNIT_ATK, 1), 1, null),
                    t("a_kit", 3, "marks", Map.of(Kind.MELEE_ATK, 1), 1, null),
                    t("a_survivor", 3, "wild", Map.of(Kind.HERO_HP, 4), 2, null),
                    t("a_beasts", 3, "marks", Map.of(Kind.BIG_ATK, 1, Kind.SMALL_ATK, 1), 1, "b"),
                    t("a_swift", 3, "hunt", Map.of(Kind.POWER_DAMAGE, 1), 1, "b"),
                    t("a_bark", 3, "wild", Map.of(Kind.TURN_ARMOR, 1), 1, "b"),
                    t("a_steel", 4, "marks", Map.of(Kind.MELEE_ATK, 1, Kind.BIG_ATK, 1), 1, "c"),
                    t("a_pierce", 4, "hunt", Map.of(Kind.ALT_POWER, 1), 1, "c"),
                    t("a_den", 4, "wild", Map.of(Kind.HERO_HP, 5, Kind.ARMOR, 3), 1, "c"),
                    t("a_legion", 5, "marks", Map.of(Kind.RANGED_ATK, 1, Kind.SMALL_ATK, 1), 1, "d"),
                    t("a_apex", 5, "hunt", Map.of(Kind.POWER_DISCOUNT, 1, Kind.POWER_BURN, 1), 1, "d"),
                    t("a_ancient", 5, "wild", Map.of(Kind.TURN_ARMOR, 1, Kind.HERO_HP, 6), 1, "d")));

    /** What the ranked bot brings (talents.js, build). */
    private static final Map<Hero, List<String>> BUILDS = Map.of(
            Hero.WARRIOR, List.of("w_ranks:2", "w_muster:1", "w_hide:1", "w_drill:1", "w_edge:1", "w_veterans:2", "w_wrath:1", "w_levy:2", "w_supply:1", "w_cry:1", "w_warlord:1"),
            Hero.MAGE, List.of("m_mind:1", "m_scroll:1", "m_vigor:2", "m_burn:1", "m_aegis:1", "m_veil:2", "m_deep:1", "m_stone:2", "m_library:1", "m_frost:1", "m_archmage:1"),
            Hero.ARCHER, List.of("a_eye:2", "a_pack:1", "a_light:2", "a_barb:1", "a_watch:1", "a_scouts:2", "a_true:1", "a_kit:1", "a_swift:1", "a_pierce:1", "a_legion:1"));

    private static Optional<Talent> talentOf(Hero hero, String id) {
        return TREES.getOrDefault(hero, List.of()).stream().filter(t -> t.id().equals(id)).findFirst();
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
            if (spentBefore(hero, build, talent.tier()) < (talent.tier() - 1) * TIER_GATE) return false;
            if (talent.tier() == TIERS && spentInPath(hero, build, talent.path()) < PATH_GATE) return false;
            if (talent.fork() != null && !taken.add(talent.fork())) return false;
            total += rank;
        }
        return total <= TALENT_POINTS;
    }

    /** Points spent in one path, the last row apart. */
    private static int spentInPath(Hero hero, Map<String, Integer> build, String path) {
        int sum = 0;
        for (var entry : build.entrySet())
            sum += talentOf(hero, entry.getKey()).filter(t -> t.path().equals(path) && t.tier() < TIERS).map(t -> entry.getValue()).orElse(0);
        return sum;
    }

    private static int spentBefore(Hero hero, Map<String, Integer> build, int tier) {
        int sum = 0;
        for (var entry : build.entrySet())
            sum += talentOf(hero, entry.getKey()).filter(t -> t.tier() < tier).map(t -> entry.getValue()).orElse(0);
        return sum;
    }

    /** What a build adds, of one kind; nothing for a build that breaks the rules. */
    static int total(Hero hero, List<String> talents, Kind kind) {
        if (hero == null || talents == null || talents.isEmpty()) return 0;
        Build build = new Build(hero, talents);
        Map<Kind, Integer> totals = TOTALS.get(build);
        if (totals == null) {
            if (TOTALS.size() > 2000) TOTALS.clear(); // builds come from the players: it never grows for ever
            totals = totals(hero, talents);
            TOTALS.put(new Build(hero, List.copyOf(talents)), totals);
        }
        return totals.getOrDefault(kind, 0);
    }

    // The rules ask for these numbers at every step, and the ranked bot tries thousands of steps a move
    private record Build(Hero hero, List<String> talents) {}
    private static final Map<Build, Map<Kind, Integer>> TOTALS = new java.util.concurrent.ConcurrentHashMap<>();

    private static Map<Kind, Integer> totals(Hero hero, List<String> talents) {
        Map<Kind, Integer> totals = new EnumMap<>(Kind.class);
        if (!valid(hero, talents)) return totals;
        for (var entry : decode(talents).entrySet()) {
            Talent talent = talentOf(hero, entry.getKey()).orElseThrow();
            talent.gives().forEach((kind, amount) -> totals.merge(kind, amount * entry.getValue(), Integer::sum));
        }
        return totals;
    }

    /** The id of the power the hero brings: its own, or the other one from the fourth row. */
    static String signaturePower(Hero hero, List<String> talents) {
        if (hero == null) return null;
        return total(hero, talents, Kind.ALT_POWER) > 0 ? hero.altPowerId() : hero.powerId();
    }

    /** The build of the ranked bot (talents.js defaultBuild). */
    static List<String> defaultBuild(Hero hero) {
        return new ArrayList<>(BUILDS.getOrDefault(hero, List.of()));
    }
}
