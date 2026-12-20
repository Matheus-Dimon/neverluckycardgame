package com.neverlucky.login.season;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * The season on the calendar: whether the pass exists at all (SEASON_PASS_ENABLED, off by default),
 * which track (SEASON_ID), when it starts and ends, and the price of the paid track.
 */
@Component
public class SeasonConfig {

    static final ZoneId BRAZIL = ZoneId.of("America/Sao_Paulo");

    private final boolean enabled;
    private final String id;
    private final Instant start;
    private final Instant end;
    private final int priceBrlCents;
    private final int priceUsdCents;

    public SeasonConfig(@Value("${season.enabled:false}") boolean enabled,
                        @Value("${season.id:s1}") String id,
                        @Value("${season.start:}") String start,
                        @Value("${season.end:}") String end,
                        @Value("${season.pass-price-brl-cents:1490}") int priceBrlCents,
                        @Value("${season.pass-price-usd-cents:1490}") int priceUsdCents) {
        this.id = id == null || id.isBlank() ? "s1" : id.trim();
        this.start = instant(start);
        this.end = instant(end);
        // A season needs both dates: without them it never opens, whatever the flag says
        this.enabled = enabled && this.start != null && this.end != null && this.start.isBefore(this.end)
                && SeasonTrack.of(this.id).isPresent();
        this.priceBrlCents = priceBrlCents;
        this.priceUsdCents = priceUsdCents;
    }

    /** "2027-01-31" (start of that day in Brasília) or a full instant; empty is none. */
    public static Instant instant(String text) {
        if (text == null || text.isBlank()) return null;
        String value = text.trim();
        return value.length() == 10 ? LocalDate.parse(value).atStartOfDay(BRAZIL).toInstant() : Instant.parse(value);
    }

    public boolean enabled() { return enabled; }
    public String id() { return id; }
    public Instant start() { return start; }
    public Instant end() { return end; }
    public int priceBrlCents() { return priceBrlCents; }
    public int priceUsdCents() { return priceUsdCents; }

    /** Playing counts and the pass is sold only between start and end. */
    public boolean runningAt(Instant now) {
        return enabled && !now.isBefore(start) && now.isBefore(end);
    }

    public boolean endedAt(Instant now) {
        return enabled && !now.isBefore(end);
    }

    /** The product that sells this season's paid track. */
    public String passProductId() {
        return passProductOf(id);
    }

    public static String passProductOf(String seasonId) {
        return "passe_" + seasonId;
    }

    /** The season of a pass product, or null when the id is not one. */
    public static String seasonOfProduct(String productId) {
        return productId != null && productId.startsWith("passe_") ? productId.substring("passe_".length()) : null;
    }
}
