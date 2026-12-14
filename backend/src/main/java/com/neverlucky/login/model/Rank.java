package com.neverlucky.login.model;

/** The ranks of the ranked queue, from the lowest to the highest, and the points each one takes. */
public enum Rank {
    NEVER_LUCKY(0), LUCKY_NEVER(300), LUCKY(700), CHALLENGER(1200);

    private final int from;

    Rank(int from) { this.from = from; }

    public int from() { return from; }

    /** The next rank up, or null at the top. */
    public Rank next() { return ordinal() + 1 < values().length ? values()[ordinal() + 1] : null; }

    public static Rank of(int points) {
        Rank rank = NEVER_LUCKY;
        for (Rank r : values()) if (points >= r.from) rank = r;
        return rank;
    }
}
