package com.neverlucky.login.season;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * The rewards of each season, kept in code like the cards: levels, and the cosmetic of each track.
 * Only looks: no card, hero, mana, damage, ranked point or anything a match reads. No draw: every
 * level says exactly what it gives. A new season is a new entry here plus SEASON_ID.
 *
 * Claims are kept by level and track: a reward swapped for another must move to a level:track no
 * one has claimed yet, or whoever claimed the old one never gets the new one (that is why the
 * free reward that was a card back sits at level 7, not 6).
 */
public record SeasonTrack(String id, String namePt, String nameEn, int levels, List<Reward> rewards) {

    public enum Track { FREE, PREMIUM }

    public record Reward(int level, Track track, String itemId) {}

    /** XP for one level, the same on every level. */
    public static final int XP_PER_LEVEL = 100;

    private static final Map<String, SeasonTrack> SEASONS = Map.of(
            "s1", new SeasonTrack("s1", "Temporada das Cinzas", "Season of Ashes", 20, List.of(
                    new Reward(1, Track.PREMIUM, "badge_passe_cinzas"),
                    new Reward(2, Track.FREE, "title_cinzas"),
                    new Reward(4, Track.PREMIUM, "frame_cinzas"),
                    new Reward(6, Track.PREMIUM, "skin_sacerdotisa_cinzas"),
                    new Reward(7, Track.FREE, "title_aticador"),
                    new Reward(8, Track.PREMIUM, "skin_guerreiro_cinzas"),
                    new Reward(10, Track.PREMIUM, "title_mestre_cinzas"),
                    new Reward(12, Track.FREE, "frame_ferro_velho"),
                    new Reward(13, Track.PREMIUM, "skin_mago_cinzas"),
                    new Reward(15, Track.PREMIUM, "skin_encantadora_cinzas"),
                    new Reward(16, Track.PREMIUM, "board_salao_cinzas"),
                    new Reward(18, Track.PREMIUM, "skin_arqueiro_cinzas"),
                    new Reward(20, Track.FREE, "badge_cinzas"),
                    new Reward(20, Track.PREMIUM, "frame_coroa_cinzas"))));

    public static Optional<SeasonTrack> of(String id) {
        return Optional.ofNullable(SEASONS.get(id));
    }

    /** The level reached with this much xp, from 0 to the last one. */
    public int levelOf(int xp) {
        return Math.min(levels, Math.max(0, xp) / XP_PER_LEVEL);
    }
}
