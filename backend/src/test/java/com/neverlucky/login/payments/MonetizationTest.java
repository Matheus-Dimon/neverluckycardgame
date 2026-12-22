package com.neverlucky.login.payments;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.MutableClock;
import com.neverlucky.login.ads.AdsConfig;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.CosmeticAuditRepository;
import com.neverlucky.login.repository.SeasonClaimRepository;
import com.neverlucky.login.season.SeasonService;
import com.neverlucky.login.service.EmailService;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The season pass, the supporter and the ads (prompt 05), end to end with the fake Pix provider and
 * a clock the test moves. Everything here is a look: no test touches cards, heroes, mana or damage,
 * because nothing sold or lent reaches a match's rules.
 *
 * Season "s1" runs from 2027-01-01 to 2027-02-01 (Brasília); the clock starts on 2027-01-10.
 */
@SpringBootTest(properties = {
        "payments.provider=fake",
        "shop.purchases-enabled=true",
        "admin.usernames=" + MonetizationTest.ADMIN,
        "season.enabled=true",
        "season.id=s1",
        "season.start=2027-01-01",
        "season.end=2027-02-01",
        "supporter.enabled=true",
        "ads.banner-percent=100",
        "ads.rewarded-enabled=true",
        "ads.rewarded-daily-cap=3",
})
class MonetizationTest {

    static final String ADMIN = "monboss";
    static final Instant START = Instant.parse("2027-01-10T15:00:00Z");

    @TestConfiguration
    static class TestClock {
        @Bean
        @Primary
        MutableClock testClock() {
            return new MutableClock();
        }
    }

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private JwtUtil jwt;
    @Autowired private PaymentGateway gateway;
    @Autowired private ShopOrderRepository orders;
    @Autowired private CosmeticService cosmetics;
    @Autowired private CosmeticAuditRepository audit;
    @Autowired private SeasonService season;
    @Autowired private SeasonClaimRepository claims;
    @Autowired private com.neverlucky.login.repository.SeasonProgressRepository seasonProgress;
    @Autowired private com.neverlucky.login.repository.CosmeticTrialRepository trialRows;
    @Autowired private com.neverlucky.login.service.AccountService accounts;
    @Autowired private ApplicationEventPublisher events;
    @Autowired private MutableClock clock;
    @Autowired private ObjectMapper json;
    @MockitoBean private EmailService email;

    private MockMvc http;
    private FakePixProvider bank;

    @BeforeEach
    void client() {
        clock.set(START);
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        bank = (FakePixProvider) gateway.provider();
        if (users.findByUsername(ADMIN) == null) register(ADMIN);
    }

    // ── pass: progress ──────────────────────────────────────────────────────

    @Test
    void everyModeGivesXpUpToTheDailyCap() throws Exception {
        String ana = register("ana");
        String bia = register("bia");

        // An online match (ranked or friends) the server saw end: both play, the winner gets more
        events.publishEvent(new SeasonService.MatchFinished(1L, idOf(ana), idOf(bia), idOf(ana)));
        assertThat(view(ana).get("xp").asInt()).isEqualTo(40);
        assertThat(view(bia).get("xp").asInt()).isEqualTo(25);

        // A match on the device: the AI, the story, the challenge
        local(bia, "story", true).andExpect(status().isOk()).andExpect(jsonPath("$.xp").value(55));
        local(bia, "solo", false).andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Too soon"));
        local(bia, "ranked", true).andExpect(status().isBadRequest()); // ranked only counts when the server saw it
        clock.advance(Duration.ofSeconds(61));
        local(bia, "challenge", false).andExpect(status().isOk()).andExpect(jsonPath("$.xp").value(75));

        // The cap: 300 a day, whatever the mode
        for (int i = 0; i < 20; i++) {
            clock.advance(Duration.ofSeconds(61));
            local(bia, "solo", true).andExpect(status().isOk());
        }
        JsonNode capped = view(bia);
        assertThat(capped.get("xp").asInt()).isEqualTo(SeasonService.DAILY_XP);
        assertThat(capped.get("xpToday").asInt()).isEqualTo(SeasonService.DAILY_XP);

        // A new day (Brasília) opens the cap again
        clock.advance(Duration.ofDays(1));
        local(bia, "solo", true).andExpect(status().isOk()).andExpect(jsonPath("$.xp").value(SeasonService.DAILY_XP + 30));
    }

    @Test
    void freeRewardsArriveOnTheirOwnAndClaimingTwiceGivesOnce() throws Exception {
        String player = register("claim");
        Long id = idOf(player);
        season.addXp(id, 200); // level 2: the free title

        assertThat(cosmetics.owns(id, "title_cinzas")).isTrue();
        assertThat(cosmetics.owns(id, "badge_passe_cinzas")).as("premium, not bought").isFalse();

        claim(player).andExpect(status().isOk());
        claim(player).andExpect(status().isOk());
        assertThat(claims.findByUserIdAndSeasonId(id, "s1")).hasSize(1);
        assertThat(audit.findByUserIdOrderByCreatedAtDesc(id).stream().filter(a -> a.getItemId().equals("title_cinzas")))
                .hasSize(1);

        JsonNode view = view(player);
        JsonNode title = find(view.get("rewards"), 2, "FREE");
        assertThat(title.get("reached").asBoolean()).isTrue();
        assertThat(title.get("claimed").asBoolean()).isTrue();
    }

    @Test
    void claimsAtTheSameTimeGiveEachRewardOnce() throws Exception {
        String player = register("race");
        Long id = idOf(player);
        clock.advance(Duration.ofDays(-2));
        season.addXp(id, 300);
        clock.advance(Duration.ofDays(1));
        season.addXp(id, 300);
        clock.advance(Duration.ofDays(1));
        season.addXp(id, 100); // level 7: two free rewards
        claims.deleteAll(claims.findByUserIdAndSeasonId(id, "s1")); // as if they were never given

        ExecutorService pool = Executors.newFixedThreadPool(6);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<Object>> calls = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            Callable<Object> call = () -> { go.await(); return season.claim(id); };
            calls.add(pool.submit(call));
        }
        go.countDown();
        for (Future<Object> call : calls) call.get();
        pool.shutdown();

        assertThat(claims.findByUserIdAndSeasonId(id, "s1")).hasSize(2);
        assertThat(cosmetics.owns(id, "title_cinzas")).isTrue();
        assertThat(cosmetics.owns(id, "title_aticador")).isTrue();
    }

    @Test
    void anEndedSeasonGivesNoXpAndIsNotSold() throws Exception {
        String player = register("late");
        clock.set(Instant.parse("2027-02-02T12:00:00Z"));

        assertThat(season.addXp(idOf(player), 100)).isZero();
        local(player, "solo", true).andExpect(status().isOk()).andExpect(jsonPath("$.xp").value(0));
        JsonNode view = view(player);
        assertThat(view.get("ended").asBoolean()).isTrue();
        assertThat(view.get("running").asBoolean()).isFalse();
        order(player, "passe_s1").andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail").value("Not for sale"));

        // Before it starts, the same
        clock.set(Instant.parse("2026-12-20T12:00:00Z"));
        assertThat(season.addXp(idOf(player), 100)).isZero();
        order(player, "passe_s1").andExpect(status().isBadRequest());
    }

    @Test
    void thePassBoughtMidSeasonGivesTheLevelsAlreadyReached() throws Exception {
        String player = register("retro");
        Long id = idOf(player);
        season.addXp(id, 300);
        clock.advance(Duration.ofDays(1));
        season.addXp(id, 200); // level 5, before buying
        assertThat(cosmetics.owns(id, "title_cinzas")).isTrue();
        assertThat(cosmetics.owns(id, "badge_passe_cinzas")).isFalse();
        assertThat(cosmetics.owns(id, "frame_cinzas")).isFalse();

        ShopOrder order = pending(player, "passe_s1");
        assertThat(order.getAmountCents()).isEqualTo(1490);
        settle(order, PixProvider.Status.PAID);

        assertThat(cosmetics.owns(id, "badge_passe_cinzas")).as("premium level 1, reached before").isTrue();
        assertThat(cosmetics.owns(id, "frame_cinzas")).as("premium level 4, reached before").isTrue();
        assertThat(cosmetics.owns(id, "skin_guerreiro_cinzas")).as("premium level 8, not reached").isFalse();
        assertThat(view(player).get("premium").asBoolean()).isTrue();

        // Later levels keep coming on their own
        clock.advance(Duration.ofDays(1));
        season.addXp(id, 300); // level 8
        assertThat(cosmetics.owns(id, "skin_guerreiro_cinzas")).isTrue();

        // Bought once per season
        order(player, "passe_s1").andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Already owned"));

        // A refund takes the paid track back, and only it
        settle(orders.findById(order.getId()).orElseThrow(), PixProvider.Status.REFUNDED);
        assertThat(cosmetics.owns(id, "badge_passe_cinzas")).isFalse();
        assertThat(cosmetics.owns(id, "skin_guerreiro_cinzas")).isFalse();
        assertThat(cosmetics.owns(id, "title_cinzas")).as("free track stays").isTrue();
        assertThat(view(player).get("premium").asBoolean()).isFalse();
    }

    // ── supporter ───────────────────────────────────────────────────────────

    @Test
    void aSupporterSeesNoBannerAndNeedsNoAdAndKeepsTheLooksAfterItEnds() throws Exception {
        String fan = register("fan");
        Long id = idOf(fan);
        me(fan).andExpect(jsonPath("$.showBanner").value(true)).andExpect(jsonPath("$.bannerGroup").value("banner"));

        settle(pending(fan, "apoiador_30d"), PixProvider.Status.PAID);

        me(fan).andExpect(jsonPath("$.supporter").value(true))
                .andExpect(jsonPath("$.adsHidden").value(true))
                .andExpect(jsonPath("$.showBanner").value(false))
                .andExpect(jsonPath("$.bannerGroup").doesNotExist())
                .andExpect(jsonPath("$.rewarded.needsAd").value(false));
        assertThat(cosmetics.owns(id, "badge_apoiador")).isTrue();
        assertThat(cosmetics.owns(id, "frame_lanterna")).as("the item of January 2027").isTrue();
        http.perform(get("/api/supporter/credits")).andExpect(status().isOk())
                .andExpect(jsonPath("$.names[?(@ == '" + fan + "')]").exists());

        // Renewing adds 30 days after the paid time; more than about two months ahead is refused
        settle(pending(fan, "apoiador_30d"), PixProvider.Status.PAID);
        JsonNode status = read(fan, "/api/supporter").get("status");
        assertThat(Instant.parse(status.get("endsAt").asText())).isEqualTo(START.plus(Duration.ofDays(60)));
        order(fan, "apoiador_30d").andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Already a supporter"));

        // Over: back to normal, and what was given stays
        clock.advance(Duration.ofDays(61));
        me(fan).andExpect(jsonPath("$.supporter").value(false))
                .andExpect(jsonPath("$.adsHidden").value(false))
                .andExpect(jsonPath("$.showBanner").value(true))
                .andExpect(jsonPath("$.rewarded.needsAd").value(true));
        assertThat(cosmetics.owns(id, "badge_apoiador")).isTrue();
        assertThat(cosmetics.owns(id, "frame_lanterna")).isTrue();
        assertThat(cosmetics.owns(id, "board_lanterna")).as("the renewal started in February").isTrue();
    }

    @Test
    void anActivePassHolderSeesNoBanner() throws Exception {
        String player = register("passad");
        settle(pending(player, "passe_s1"), PixProvider.Status.PAID);
        me(player).andExpect(jsonPath("$.passPremium").value(true)).andExpect(jsonPath("$.showBanner").value(false));
        // Once the season is over, the pass no longer hides ads
        clock.set(Instant.parse("2027-02-05T12:00:00Z"));
        me(player).andExpect(jsonPath("$.passPremium").value(false)).andExpect(jsonPath("$.showBanner").value(true));
    }

    @Test
    void aRefundEndsTheSupporterTimeAndTakesItsItemsAndCancelingIsOnRecord() throws Exception {
        String fan = register("refund");
        Long id = idOf(fan);
        ShopOrder order = pending(fan, "apoiador_30d");
        settle(order, PixProvider.Status.PAID);
        settle(orders.findById(order.getId()).orElseThrow(), PixProvider.Status.REFUNDED);
        assertThat(cosmetics.owns(id, "badge_apoiador")).isFalse();
        me(fan).andExpect(jsonPath("$.supporter").value(false));
        http.perform(get("/api/supporter/credits"))
                .andExpect(jsonPath("$.names[?(@ == '" + fan + "')]").doesNotExist());

        // An admin ends someone's time: a reason is required, it is recorded, the looks stay
        String other = register("cancel");
        settle(pending(other, "apoiador_30d"), PixProvider.Status.PAID);
        http.perform(post("/api/admin/supporters/" + other + "/cancel").header("Authorization", bearer(fan))
                .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"x\"}")).andExpect(status().isForbidden());
        http.perform(post("/api/admin/supporters/" + other + "/cancel").header("Authorization", bearer(ADMIN))
                .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\" \"}")).andExpect(status().isBadRequest());
        http.perform(post("/api/admin/supporters/" + other + "/cancel").header("Authorization", bearer(ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"asked by the player\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("CANCELED"))
                .andExpect(jsonPath("$[0].endReason").value("asked by the player"));
        me(other).andExpect(jsonPath("$.supporter").value(false));
        assertThat(cosmetics.owns(idOf(other), "badge_apoiador")).isTrue();
    }

    // ── rewarded ad: a skin for a day ───────────────────────────────────────

    @Test
    void anAdLendsASkinForADayOnceAndOnlyAfterItEnded() throws Exception {
        String player = register("trial");
        String other = register("thief");
        JsonNode started = trial(player, "start", "{\"itemId\":\"skin_guerreiro_inverno\"}").andExpect(status().isOk())
                .andReturn().asJson();
        assertThat(started.get("needsAd").asBoolean()).isTrue();
        String token = started.get("token").asText();
        String body = "{\"token\":\"" + token + "\"}";

        trial(player, "complete", body).andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Ad not completed"));
        clock.advance(Duration.ofSeconds(AdsConfig.MIN_AD_SECONDS));
        trial(other, "complete", body).andExpect(status().isNotFound()); // someone else's token
        trial(player, "complete", body).andExpect(status().isOk()).andExpect(jsonPath("$.itemId").value("skin_guerreiro_inverno"));
        trial(player, "complete", body).andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Already granted"));

        // Worn while it lasts, seen by the other player, and never owned
        Long id = idOf(player);
        assertThat(cosmetics.owns(id, "skin_guerreiro_inverno")).isFalse();
        http.perform(put("/api/cosmetics/equip").header("Authorization", bearer(player))
                .contentType(MediaType.APPLICATION_JSON).content("{\"itemId\":\"skin_guerreiro_inverno\"}")).andExpect(status().isOk());
        assertThat(cosmetics.equippedOf(List.of(id)).get(id)).containsValue("skin_guerreiro_inverno");

        clock.advance(Duration.ofHours(25));
        assertThat(cosmetics.equippedOf(List.of(id)).getOrDefault(id, Map.of())).doesNotContainValue("skin_guerreiro_inverno");
        assertThat(cosmetics.inventory(id).trials()).isEmpty();
    }

    @Test
    void theDailyCapHoldsAndAClosedAdGivesNothing() throws Exception {
        String player = register("cap");
        String[] skins = {"skin_guerreiro_inverno", "skin_mago_sombra", "skin_arqueiro_ouro"};

        // Closed early: nothing lent, nothing lost, and it cannot be completed afterwards
        String closed = startTrial(player, skins[0]);
        trial(player, "abandon", "{\"token\":\"" + closed + "\"}").andExpect(status().isOk());
        clock.advance(Duration.ofSeconds(AdsConfig.MIN_AD_SECONDS));
        trial(player, "complete", "{\"token\":\"" + closed + "\"}").andExpect(status().isConflict());
        me(player).andExpect(jsonPath("$.rewarded.left").value(3));

        for (String skin : skins) {
            String token = startTrial(player, skin);
            clock.advance(Duration.ofSeconds(AdsConfig.MIN_AD_SECONDS));
            trial(player, "complete", "{\"token\":\"" + token + "\"}").andExpect(status().isOk());
        }
        me(player).andExpect(jsonPath("$.rewarded.left").value(0));
        trial(player, "start", "{\"itemId\":\"skin_mago_cinzas\"}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Daily limit"));

        // Two started before the cap and completed after it: the second is refused
        String later = register("cap2");
        List<String> tokens = IntStream.range(0, 3).mapToObj(i -> {
            try { return startTrial(later, skins[i]); } catch (Exception e) { throw new RuntimeException(e); }
        }).toList();
        String extra = startTrial(later, "skin_mago_cinzas");
        clock.advance(Duration.ofSeconds(AdsConfig.MIN_AD_SECONDS));
        for (String token : tokens) trial(later, "complete", "{\"token\":\"" + token + "\"}").andExpect(status().isOk());
        trial(later, "complete", "{\"token\":\"" + extra + "\"}")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Daily limit"));

        // Founder items are never lent
        trial(player, "start", "{\"itemId\":\"frame_fundador\"}").andExpect(status().isBadRequest());
    }

    @Test
    void aSupporterGetsTheSkinWithoutAnAd() throws Exception {
        String fan = register("noad");
        settle(pending(fan, "apoiador_30d"), PixProvider.Status.PAID);
        JsonNode started = trial(fan, "start", "{\"itemId\":\"skin_mago_sombra\"}").andReturn().asJson();
        assertThat(started.get("needsAd").asBoolean()).isFalse();
        trial(fan, "complete", "{\"token\":\"" + started.get("token").asText() + "\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.itemId").value("skin_mago_sombra"));
    }

    @Test
    void deletingTheAccountTakesTheSeasonAndTheTrialsAlong() throws Exception {
        String player = register("gone");
        Long id = idOf(player);
        season.addXp(id, 200);
        String token = startTrial(player, "skin_mago_sombra");
        clock.advance(Duration.ofSeconds(AdsConfig.MIN_AD_SECONDS));
        trial(player, "complete", "{\"token\":\"" + token + "\"}").andExpect(status().isOk());

        accounts.delete(users.findByUsername(player), "password-123", player);

        assertThat(seasonProgress.findByUserIdAndSeasonId(id, "s1")).isEmpty();
        assertThat(claims.findByUserIdAndSeasonId(id, "s1")).isEmpty();
        assertThat(trialRows.findByUserIdAndDayOrderById(id, java.time.LocalDate.of(2027, 1, 10))).isEmpty();
    }

    // ── banner groups ───────────────────────────────────────────────────────

    @Test
    void bannerGroupsAreStableAndZeroPercentMeansNobody() {
        AdsConfig off = new AdsConfig(0, false, 3);
        AdsConfig all = new AdsConfig(100, false, 3);
        AdsConfig quarter = new AdsConfig(25, false, 3);
        long inQuarter = 0;
        for (long id = 1; id <= 2000; id++) {
            assertThat(off.groupOf(id)).isEqualTo("none");
            assertThat(all.groupOf(id)).isEqualTo("banner");
            assertThat(quarter.groupOf(id)).isEqualTo(quarter.groupOf(id));
            if (quarter.groupOf(id).equals("banner")) inQuarter++;
        }
        assertThat(inQuarter).isBetween(400L, 600L);
        assertThat(off.rewardedEnabled()).isFalse();
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private static JsonNode find(JsonNode rewards, int level, String track) {
        for (JsonNode r : rewards) {
            if (r.get("level").asInt() == level && r.get("track").asText().equals(track)) return r;
        }
        throw new AssertionError("no reward " + level + " " + track);
    }

    private String startTrial(String player, String skin) throws Exception {
        return trial(player, "start", "{\"itemId\":\"" + skin + "\"}").andExpect(status().isOk()).andReturn()
                .asJson().get("token").asText();
    }

    private Result trial(String player, String step, String body) throws Exception {
        return new Result(http.perform(post("/api/rewards/trial/" + step).header("Authorization", bearer(player))
                .header("CF-Connecting-IP", randomIp()).contentType(MediaType.APPLICATION_JSON).content(body)));
    }

    private ResultActions me(String player) throws Exception {
        return http.perform(get("/api/monetization/me").header("Authorization", bearer(player))).andExpect(status().isOk());
    }

    private JsonNode view(String player) throws Exception {
        return read(player, "/api/season");
    }

    private JsonNode read(String player, String path) throws Exception {
        String body = http.perform(get(path).header("Authorization", bearer(player)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(body);
    }

    private ResultActions local(String player, String mode, boolean won) throws Exception {
        return http.perform(post("/api/season/local-match").header("Authorization", bearer(player))
                .contentType(MediaType.APPLICATION_JSON).content("{\"mode\":\"" + mode + "\",\"won\":" + won + "}"));
    }

    private ResultActions claim(String player) throws Exception {
        return http.perform(post("/api/season/claim").header("Authorization", bearer(player)));
    }

    private ShopOrder pending(String player, String product) throws Exception {
        JsonNode body = order(player, product).andExpect(status().isCreated()).andReturn().asJson();
        assertThat(body.get("status").asText()).isEqualTo("PENDING");
        return orders.findById(body.get("id").asLong()).orElseThrow();
    }

    private void settle(ShopOrder order, PixProvider.Status status) throws Exception {
        bank.settle(order.getProviderRef(), status);
        Map.Entry<String, String> notice = bank.notice("evt-" + UUID.randomUUID(), order.getProviderRef());
        http.perform(post("/api/payments/webhook/fake").header("CF-Connecting-IP", randomIp())
                        .header(FakePixProvider.SIGNATURE_HEADER, notice.getValue())
                        .contentType(MediaType.APPLICATION_JSON).content(notice.getKey()))
                .andExpect(status().isOk());
    }

    private Result order(String player, String product) throws Exception {
        return new Result(http.perform(post("/api/shop/orders").header("Authorization", bearer(player))
                .header("CF-Connecting-IP", randomIp()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":\"" + product + "\",\"currency\":\"BRL\",\"idempotencyKey\":\"" + UUID.randomUUID()
                        + "\",\"email\":\"player@mail.com\"}")));
    }

    /** ResultActions that can also give its body as JSON. */
    private class Result {
        private final ResultActions actions;

        Result(ResultActions actions) {
            this.actions = actions;
        }

        Result andExpect(org.springframework.test.web.servlet.ResultMatcher matcher) throws Exception {
            actions.andExpect(matcher);
            return this;
        }

        Result andReturn() {
            return this;
        }

        JsonNode asJson() throws Exception {
            return json.readTree(actions.andReturn().getResponse().getContentAsString());
        }
    }

    private Long idOf(String username) {
        return users.findByUsername(username).getId();
    }

    private String bearer(String username) {
        return "Bearer " + jwt.generateToken(username);
    }

    private String register(String prefix) {
        String name = prefix.equals(ADMIN) ? ADMIN : prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        User user = new User();
        user.setUsername(name);
        user.setPassword("password-123");
        users.register(user);
        return name;
    }

    private static String randomIp() {
        return "10.9." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250);
    }
}
