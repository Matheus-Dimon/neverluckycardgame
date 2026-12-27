package com.neverlucky.login.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.dto.AnalyticsEventRequest;
import com.neverlucky.login.model.AnalyticsEvent;
import com.neverlucky.login.repository.AnalyticsEventRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/**
 * Keeps the product events of the "internal" analytics provider, only when ANALYTICS_ENABLED=true.
 * The same list of events and properties is in frontend/src/utils/analyticsCore.js; anything else is
 * refused, so no personal data can slip in through a property.
 */
@Service
public class AnalyticsService {

    static final Map<String, List<String>> EVENTS = Map.ofEntries(
            Map.entry("signup", List.of()),
            Map.entry("login", List.of()),
            Map.entry("tutorial_started", List.of()),
            Map.entry("tutorial_completed", List.of()),
            Map.entry("first_match", List.of("mode")),
            Map.entry("second_match", List.of("mode")),
            Map.entry("match_completed", List.of("mode", "result")),
            Map.entry("ranked_queue_joined", List.of()),
            Map.entry("ranked_queue_left", List.of()),
            Map.entry("returned_another_day", List.of("daysAway")),
            // Where someone came from: the network and the post of the link that was opened
            Map.entry("campaign_arrival", List.of("source", "post")),
            Map.entry("ad_banner_shown", List.of("placement", "variant")),
            Map.entry("ad_banner_clicked", List.of("placement", "variant")),
            Map.entry("rewarded_ad_completed", List.of("placement")),
            // The banner experiment: which group this browser is in (once a day) and how long it played
            Map.entry("ad_experiment", List.of("variant")),
            Map.entry("session_length", List.of("minutes", "variant")),
            // The portal: arriving, pressing Play, downloading, voting and opening a network
            Map.entry("portal_arrival", List.of("section")),
            Map.entry("portal_play", List.of("where")),
            Map.entry("portal_download", List.of("platform")),
            Map.entry("portal_vote", List.of()),
            Map.entry("portal_social", List.of("network")));

    private static final Map<String, Set<String>> VALUES = Map.ofEntries(
            Map.entry("mode", Set.of("solo", "story", "challenge", "friends", "ranked", "tutorial")),
            Map.entry("result", Set.of("win", "loss")),
            Map.entry("daysAway", Set.of("1", "2-7", "8-30", "30+")),
            Map.entry("placement", Set.of("menu", "lobby", "profile", "shop", "collection")),
            Map.entry("source", Set.of("discord", "instagram", "facebook", "youtube", "x", "tiktok")),
            Map.entry("post", posts()),
            Map.entry("variant", Set.of("banner", "none", "hidden")),
            Map.entry("minutes", Set.of("0-5", "5-15", "15-30", "30-60", "60+")),
            Map.entry("section", Set.of("top", "home", "portal", "news", "roadmap", "download")),
            Map.entry("where", Set.of("bar", "hero", "downloads", "final")),
            Map.entry("platform", Set.of("windows", "apk", "play", "steam")),
            Map.entry("network", Set.of("discord", "instagram", "facebook", "youtube", "x", "tiktok", "steam", "support")));

    /** "bio", or the number of a post: p01 to p99. */
    private static Set<String> posts() {
        return Stream.concat(Stream.of("bio"), IntStream.rangeClosed(1, 99).mapToObj(i -> String.format("p%02d", i)))
                .collect(Collectors.toUnmodifiableSet());
    }

    private static final Pattern ANON_ID = Pattern.compile("^[A-Za-z0-9-]{8,64}$");

    private final AnalyticsEventRepository events;
    private final Clock clock;
    private final ObjectMapper json = new ObjectMapper();
    private final boolean enabled;

    public AnalyticsService(AnalyticsEventRepository events, Clock clock,
                            @Value("${analytics.enabled:false}") boolean enabled) {
        this.events = events;
        this.clock = clock;
        this.enabled = enabled;
    }

    public boolean isEnabled() {
        return enabled;
    }

    /** Keeps the event and says true; false when analytics is off. Invalid events are refused. */
    public boolean record(AnalyticsEventRequest request) {
        if (!enabled) return false;
        List<String> allowed = request == null ? null : EVENTS.get(request.name());
        if (allowed == null) throw new IllegalArgumentException("Unknown event");
        if (request.anonId() == null || !ANON_ID.matcher(request.anonId()).matches()) {
            throw new IllegalArgumentException("Invalid anonymous id");
        }
        Map<String, String> props = new TreeMap<>();
        if (request.props() != null) {
            request.props().forEach((key, value) -> {
                if (!allowed.contains(key) || value == null || !VALUES.get(key).contains(value.toString())) {
                    throw new IllegalArgumentException("Property not allowed: " + key);
                }
                props.put(key, value.toString());
            });
        }

        AnalyticsEvent event = new AnalyticsEvent();
        event.setName(request.name());
        event.setAnonId(request.anonId());
        try {
            event.setProps(json.writeValueAsString(props));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
        event.setCreatedAt(clock.instant());
        event.setOccurredOn(LocalDate.ofInstant(clock.instant(), ZoneOffset.UTC));
        events.save(event);
        return true;
    }
}
