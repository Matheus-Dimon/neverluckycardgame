package com.neverlucky.login.service;

import com.neverlucky.login.model.Hero;

import java.util.*;

/**
 * The talent tree of each hero — mirrors frontend/src/utils/talents.js, which explains the rules:
 * TALENT_POINTS to spend, at most `max` in each talent, a row opens with TIER_GATE points per row
 * above it, and the last row is a choice of one. A build travels as ["w_hide:3", "w_ranks:2"].
 */
final class TalentTree {

    private TalentTree() {}

    static final int TALENT_POINTS = 10;
    static final int TIER_GATE = 3;

    enum Kind { HERO_HP, ARMOR, UNIT_HP, UNIT_ATK, MELEE_HP, MELEE_ATK, RANGED_ATK, HEAL_BONUS, POWER_DAMAGE, SPELL_DAMAGE, ALT_POWER }

    record Talent(String id, int tier, Kind kind, int per, int max, boolean choice) {}

    private static Talent t(String id, int tier, Kind kind, int per, int max) { return new Talent(id, tier, kind, per, max, false); }
    private static Talent choice(String id, Kind kind) { return new Talent(id, 4, kind, 1, 1, true); }

    private static final Map<Hero, List<Talent>> TREES = Map.of(
            Hero.WARRIOR, List.of(
                    t("w_hide", 1, Kind.HERO_HP, 3, 3),
                    t("w_ranks", 1, Kind.MELEE_HP, 1, 2),
                    t("w_plate", 1, Kind.ARMOR, 3, 2),
                    t("w_arm", 2, Kind.POWER_DAMAGE, 1, 1),
                    t("w_edge", 2, Kind.MELEE_ATK, 1, 1),
                    t("w_drill", 2, Kind.UNIT_HP, 1, 1),
                    t("w_iron", 2, Kind.ARMOR, 3, 1),
                    t("w_bulwark", 3, Kind.HERO_HP, 4, 2),
                    t("w_wrath", 3, Kind.UNIT_ATK, 1, 1),
                    t("w_wall", 3, Kind.ARMOR, 4, 1),
                    choice("w_cry", Kind.ALT_POWER),
                    choice("w_master", Kind.POWER_DAMAGE)),
            Hero.MAGE, List.of(
                    t("m_mind", 1, Kind.SPELL_DAMAGE, 1, 1),
                    t("m_ward", 1, Kind.ARMOR, 3, 2),
                    t("m_vigor", 1, Kind.HERO_HP, 3, 2),
                    t("m_burn", 2, Kind.POWER_DAMAGE, 1, 1),
                    t("m_grace", 2, Kind.HEAL_BONUS, 1, 2),
                    t("m_aegis", 2, Kind.UNIT_HP, 1, 1),
                    t("m_deep", 3, Kind.SPELL_DAMAGE, 1, 1),
                    t("m_stone", 3, Kind.HERO_HP, 4, 2),
                    t("m_scholars", 3, Kind.RANGED_ATK, 1, 1),
                    choice("m_frost", Kind.ALT_POWER),
                    choice("m_overload", Kind.POWER_DAMAGE)),
            Hero.ARCHER, List.of(
                    t("a_eye", 1, Kind.RANGED_ATK, 1, 2),
                    t("a_light", 1, Kind.HERO_HP, 3, 2),
                    t("a_hide", 1, Kind.MELEE_HP, 1, 2),
                    t("a_barb", 2, Kind.POWER_DAMAGE, 1, 1),
                    t("a_balm", 2, Kind.HEAL_BONUS, 1, 1),
                    t("a_watch", 2, Kind.ARMOR, 3, 2),
                    t("a_true", 3, Kind.UNIT_ATK, 1, 1),
                    t("a_survivor", 3, Kind.HERO_HP, 4, 2),
                    t("a_kit", 3, Kind.UNIT_HP, 1, 1),
                    choice("a_pierce", Kind.ALT_POWER),
                    choice("a_steel", Kind.POWER_DAMAGE)));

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
        int total = 0, choices = 0;
        for (var entry : build.entrySet()) {
            Talent talent = talentOf(hero, entry.getKey()).orElse(null);
            int rank = entry.getValue();
            if (talent == null || rank < 1 || rank > talent.max()) return false;
            if (spentBefore(hero, build, talent.tier()) < (talent.tier() - 1) * TIER_GATE) return false;
            if (talent.choice()) choices++;
            total += rank;
        }
        return total <= TALENT_POINTS && choices <= 1;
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
            totals.merge(talent.kind(), talent.per() * entry.getValue(), Integer::sum);
        }
        return totals;
    }

    /** The id of the power the hero brings: its own, or the other one from the last row. */
    static String signaturePower(Hero hero, List<String> talents) {
        if (hero == null) return null;
        return total(hero, talents, Kind.ALT_POWER) > 0 ? hero.altPowerId() : hero.powerId();
    }

    /**
     * The build of the ranked bot (talents.js defaultBuild): three points in each of the first rows,
     * in the order of the tree, then the hero's other ability.
     */
    static List<String> defaultBuild(Hero hero) {
        List<String> build = new ArrayList<>();
        List<Talent> tree = TREES.getOrDefault(hero, List.of());
        for (int tier = 1; tier < 4; tier++) {
            int left = TIER_GATE;
            for (Talent talent : tree) {
                if (talent.tier() != tier) continue;
                int take = Math.min(left, talent.max());
                if (take > 0) build.add(talent.id() + ":" + take);
                left -= take;
            }
        }
        tree.stream().filter(t -> t.kind() == Kind.ALT_POWER).findFirst().ifPresent(t -> build.add(t.id() + ":1"));
        return build;
    }
}
