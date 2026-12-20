package com.neverlucky.login.service;

import com.neverlucky.login.MutableClock;
import com.neverlucky.login.dto.AnalyticsEventRequest;
import com.neverlucky.login.repository.AnalyticsEventRepository;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** With analytics on: what is kept, and what is refused. */
@SpringBootTest(properties = "analytics.enabled=true")
class AnalyticsServiceTest {

    @Autowired private AnalyticsService analytics;
    @Autowired private AnalyticsEventRepository events;
    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;

    private static final String ID = "3f1c2b6a-9d7e-4c1b-8a2f-0e5d6c7b8a9f";

    @BeforeEach
    void empty() { events.deleteAll(); }

    @Test
    void keepsAnEventWithItsAllowedProperties() {
        assertThat(analytics.record(new AnalyticsEventRequest("match_completed", Map.of("mode", "ranked", "result", "win"), ID, "1999-01-01"))).isTrue();

        var saved = events.findAll();
        assertThat(saved).hasSize(1);
        assertThat(saved.get(0).getProps()).isEqualTo("{\"mode\":\"ranked\",\"result\":\"win\"}");
        assertThat(saved.get(0).getOccurredOn().getYear()).as("the server's day, not the one sent").isNotEqualTo(1999);
    }

    @Test
    void refusesWhatCouldCarryPersonalData() {
        assertThatThrownBy(() -> analytics.record(new AnalyticsEventRequest("login", Map.of("username", "ana"), ID, null)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> analytics.record(new AnalyticsEventRequest("match_completed", Map.of("mode", "ana@mail.com"), ID, null)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> analytics.record(new AnalyticsEventRequest("password_typed", Map.of(), ID, null)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> analytics.record(new AnalyticsEventRequest("login", Map.of(), "ana@mail.com", null)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(events.count()).isZero();
    }

    @Test
    void theBannerExperimentEventsCarryOnlyTheGroupAndABucket() {
        assertThat(analytics.record(new AnalyticsEventRequest("ad_experiment", Map.of("variant", "hidden"), ID, null))).isTrue();
        assertThat(analytics.record(new AnalyticsEventRequest("session_length", Map.of("minutes", "15-30", "variant", "banner"), ID, null))).isTrue();
        assertThatThrownBy(() -> analytics.record(new AnalyticsEventRequest("ad_experiment", Map.of("variant", "vip"), ID, null)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> analytics.record(new AnalyticsEventRequest("session_length", Map.of("minutes", "17"), ID, null)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(events.count()).isEqualTo(2);
    }

    @Test
    void anArrivalCarriesOnlyAKnownNetworkAndPost() {
        assertThat(analytics.record(new AnalyticsEventRequest("campaign_arrival", Map.of("source", "facebook", "post", "p01"), ID, null))).isTrue();
        assertThat(analytics.record(new AnalyticsEventRequest("campaign_arrival", Map.of("source", "tiktok", "post", "p07"), ID, null))).isTrue();
        assertThat(analytics.record(new AnalyticsEventRequest("campaign_arrival", Map.of("source", "discord", "post", "bio"), ID, null))).isTrue();
        for (Map<String, Object> bad : List.<Map<String, Object>>of(Map.of("source", "ana"), Map.of("post", "p100"), Map.of("post", "ana@mail.com"))) {
            assertThatThrownBy(() -> analytics.record(new AnalyticsEventRequest("campaign_arrival", bad, ID, null)))
                    .isInstanceOf(IllegalArgumentException.class);
        }
        assertThat(events.count()).isEqualTo(3);
    }

    @Test
    void theEndpointIsOpenBeforeLogin() throws Exception {
        MockMvcBuilders.webAppContextSetup(context).addFilters(security).build()
                .perform(post("/api/analytics/events").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"tutorial_started\",\"props\":{},\"anonId\":\"" + ID + "\"}"))
                .andExpect(status().isNoContent());
        assertThat(events.countByName("tutorial_started")).isEqualTo(1);
    }

    @Test
    void offStoresNothing() {
        AnalyticsService off = new AnalyticsService(events, new MutableClock(), false);
        assertThat(off.record(new AnalyticsEventRequest("login", Map.of(), ID, null))).isFalse();
        assertThat(events.count()).isZero();
    }
}
