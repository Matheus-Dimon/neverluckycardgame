package com.neverlucky.login.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.cosmetics.CosmeticCatalog;
import com.neverlucky.login.cosmetics.CosmeticItem;
import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.cosmetics.CosmeticType;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.CosmeticAuditRepository;
import com.neverlucky.login.repository.UserCosmeticRepository;
import com.neverlucky.login.service.BotService;
import com.neverlucky.login.service.GameService;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Owning, wearing and granting cosmetics. */
@SpringBootTest(properties = "admin.usernames=" + CosmeticsTest.ADMIN)
class CosmeticsTest {

    static final String ADMIN = "cosmeticboss";

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private JwtUtil jwt;
    @Autowired private CosmeticCatalog catalog;
    @Autowired private com.neverlucky.login.payments.ProductCatalog products;
    @Autowired private CosmeticService cosmetics;
    @Autowired private UserCosmeticRepository owned;
    @Autowired private CosmeticAuditRepository audit;
    @Autowired private ObjectMapper json;
    @Autowired private BotService bots;
    @Autowired private GameService games;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        if (users.findByUsername(ADMIN) == null) register(ADMIN);
    }

    // ── the catalog ─────────────────────────────────────────────────────────

    @Test
    void theCatalogHasWhatTheShopPromisesAndNoBuyingWhileTheFlagIsOff() throws Exception {
        Map<CosmeticType, Long> count = new EnumMap<>(CosmeticType.class);
        for (CosmeticItem item : catalog.all()) count.merge(item.type(), 1L, Long::sum);
        assertThat(catalog.all().stream().filter(i -> i.type() == CosmeticType.CARD_BACK))
                .as("card backs left the game: never sold, listed or worn")
                .allMatch(i -> !i.active() && !i.soldAlone() && !i.wearable());
        assertThat(count.get(CosmeticType.CARD_FRAME)).isGreaterThanOrEqualTo(2);
        assertThat(count.get(CosmeticType.BOARD)).isGreaterThanOrEqualTo(2);
        assertThat(count.get(CosmeticType.TITLE)).isGreaterThanOrEqualTo(2);
        assertThat(count.get(CosmeticType.BADGE)).isGreaterThanOrEqualTo(1);
        for (com.neverlucky.login.model.Hero hero : com.neverlucky.login.model.Hero.values())
            assertThat(catalog.all().stream().filter(i -> i.type() == CosmeticType.HERO_SKIN && i.active() && i.hero() == hero))
                    .as("as many skins for each hero: " + hero).hasSize(3);

        for (CosmeticItem item : catalog.all()) {
            if (!item.soldAlone()) continue;
            boolean big = item.type() == CosmeticType.HERO_SKIN || item.type() == CosmeticType.BOARD;
            boolean grand = item.type() == CosmeticType.EMOTE && item.rarity().equals("LEGENDARY")
                    || item.type() == CosmeticType.DECK_SLOTS; // +6 places costs more than +3
            assertThat(item.priceBrlCents()).as(item.id()).isBetween(big ? 1490 : 490, big ? 2490 : grand ? 1490 : 990);
            assertThat(item.priceUsdCents()).as(item.id()).isEqualTo(item.priceBrlCents());
        }

        assertThat(catalog.all().stream().filter(i -> i.type() == CosmeticType.EMOTE && i.free())).as("free emotes").hasSize(3);
        assertThat(catalog.all().stream().filter(i -> i.type() == CosmeticType.EMOTE && i.soldAlone())).as("emotes sold").hasSize(10);

        http.perform(get("/api/cosmetics/catalog"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.purchasesEnabled").value(false))
                .andExpect(jsonPath("$.items.length()").value((int) catalog.all().stream().filter(CosmeticItem::active).count()))
                .andExpect(jsonPath("$.items[?(@.type == 'CARD_BACK')]").isEmpty())
                .andExpect(jsonPath("$.items[0].name.pt").isNotEmpty())
                .andExpect(jsonPath("$.items[0].name.en").isNotEmpty());
    }

    @Test
    void withTheShopFlagOffNothingCanBeBoughtAndEverythingElseWorks() throws Exception {
        String player = register("closed");
        grant(player, "frame_bronze", "test");

        http.perform(post("/api/shop/orders").header("Authorization", bearer(player)).header("CF-Connecting-IP", randomIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"title_sem_sorte\",\"currency\":\"BRL\",\"idempotencyKey\":\"" + UUID.randomUUID() + "\",\"email\":\"a@b.co\"}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Shop closed"));
        http.perform(get("/api/shop/products")).andExpect(status().isOk()).andExpect(jsonPath("$.purchasesEnabled").value(false));

        // What was owned stays owned and wearable
        equip(player, "frame_bronze").andExpect(status().isOk());
        mine(player).andExpect(jsonPath("$.equipped.CARD_FRAME").value("frame_bronze"));
    }

    @Test
    void eachHeroHasSixWeaponsInItsOwnPlaceSoldOneByOneAndInNoPack() throws Exception {
        List<CosmeticItem> weapons = catalog.all().stream().filter(i -> i.type() == CosmeticType.HERO_WEAPON).toList();
        for (com.neverlucky.login.model.Hero hero : com.neverlucky.login.model.Hero.values())
            assertThat(weapons.stream().filter(i -> i.hero() == hero).map(CosmeticItem::rarity)).as(hero.name())
                    .containsExactlyInAnyOrder("EPIC", "EPIC", "LEGENDARY", "LEGENDARY", "MYTHIC", "MYTHIC");
        assertThat(weapons).hasSize(30).allMatch(i -> i.active() && i.wearable() && i.soldAlone());
        Map<String, Integer> prices = Map.of("EPIC", 490, "LEGENDARY", 790, "MYTHIC", 990);
        assertThat(weapons).allMatch(i -> i.priceBrlCents() == prices.get(i.rarity()));
        for (var product : products.all()) {
            List<String> inside = product.items().stream().filter(id -> id.startsWith("weapon_")).toList();
            if (!inside.isEmpty()) assertThat(product.items()).as(product.id()).hasSize(1);
        }

        String player = register("armed");
        equip(player, "weapon_mago_abismo").andExpect(status().isForbidden());
        grant(player, "weapon_mago_abismo", "test");
        grant(player, "weapon_guerreiro_juizo", "test");
        grant(player, "skin_mago_sombra", "test");
        equip(player, "skin_mago_sombra").andExpect(status().isOk());
        equip(player, "weapon_mago_abismo").andExpect(status().isOk());
        equip(player, "weapon_guerreiro_juizo").andExpect(status().isOk())
                .andExpect(jsonPath("$['HERO_SKIN:MAGE']").value("skin_mago_sombra"))
                .andExpect(jsonPath("$['HERO_WEAPON:MAGE']").value("weapon_mago_abismo"))
                .andExpect(jsonPath("$['HERO_WEAPON:WARRIOR']").value("weapon_guerreiro_juizo"));
        http.perform(delete("/api/cosmetics/equip/HERO_WEAPON:MAGE").header("Authorization", bearer(player)))
                .andExpect(status().isOk()).andExpect(jsonPath("$['HERO_WEAPON:MAGE']").doesNotExist())
                .andExpect(jsonPath("$['HERO_SKIN:MAGE']").value("skin_mago_sombra"));
    }

    // ── owning ──────────────────────────────────────────────────────────────

    @Test
    void owningTwiceIsImpossible() throws Exception {
        String player = register("owner");
        Long id = users.findByUsername(player).getId();

        grant(player, "frame_bronze", "community event").andExpect(jsonPath("$.granted").value(true));
        grant(player, "frame_bronze", "clicked twice").andExpect(jsonPath("$.granted").value(false));
        assertThat(cosmetics.grant(id, "frame_bronze", CosmeticService.Cause.admin(null, "a webhook delivered twice"))).isFalse();

        assertThat(owned.findAll().stream().filter(o -> o.getUserId().equals(id))).hasSize(1);
        assertThat(audit.findByUserIdOrderByCreatedAtDesc(id)).as("only the real grant is on record").hasSize(1);
    }

    @Test
    void wearingAnItemNotOwnedIsRefused() throws Exception {
        String player = register("wearer");

        equip(player, "board_forja").andExpect(status().isForbidden());
        equip(player, "no_such_item").andExpect(status().isBadRequest());
        mine(player).andExpect(jsonPath("$.equipped").isEmpty());

        grant(player, "board_forja", "test").andExpect(status().isOk());
        equip(player, "board_forja").andExpect(status().isOk()).andExpect(jsonPath("$.BOARD").value("board_forja"));
    }

    @Test
    void theInventoryIsTheSameAfterLoggingInAgain() throws Exception {
        String player = register("relog");
        grant(player, "frame_obsidiana", "test").andExpect(status().isOk());
        grant(player, "skin_mago_sombra", "test").andExpect(status().isOk());
        equip(player, "frame_obsidiana").andExpect(status().isOk());
        equip(player, "skin_mago_sombra").andExpect(status().isOk());
        String before = mine(player).andReturn().getResponse().getContentAsString();

        String body = http.perform(post("/api/auth/login").header("CF-Connecting-IP", randomIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + player + "\",\"password\":\"password-123\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String newToken = json.readTree(body).get("token").asText();

        String after = http.perform(get("/api/cosmetics/me").header("Authorization", "Bearer " + newToken))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(after).isEqualTo(before);
        JsonNode equipped = json.readTree(after).get("equipped");
        assertThat(equipped.get("CARD_FRAME").asText()).isEqualTo("frame_obsidiana");
        assertThat(equipped.get("HERO_SKIN:MAGE").asText()).isEqualTo("skin_mago_sombra");
    }

    @Test
    void oneItemPerSlotAndUnequipGoesBackToTheCommonLook() throws Exception {
        String player = register("slots");
        grant(player, "frame_bronze", "test");
        grant(player, "frame_obsidiana", "test");
        equip(player, "frame_bronze").andExpect(jsonPath("$.CARD_FRAME").value("frame_bronze"));
        equip(player, "frame_obsidiana").andExpect(jsonPath("$.CARD_FRAME").value("frame_obsidiana"));

        http.perform(delete("/api/cosmetics/equip/CARD_FRAME").header("Authorization", bearer(player)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.CARD_FRAME").doesNotExist());
        mine(player).andExpect(jsonPath("$.owned.length()").value(2));
    }

    @Test
    void aCardBackOwnedFromBeforeIsNeverWorn() throws Exception {
        String player = register("oldback");
        grant(player, "back_brasa", "bought before the backs left");
        equip(player, "back_brasa").andExpect(status().isBadRequest());
        mine(player).andExpect(jsonPath("$.equipped.CARD_BACK").doesNotExist());
    }

    @Test
    void aRevokedItemLeavesItsSlotAndTheRecordSaysWhoAndWhy() throws Exception {
        String player = register("revoked");
        Long id = users.findByUsername(player).getId();
        grant(player, "title_implacavel", "contest winner");
        equip(player, "title_implacavel").andExpect(status().isOk());

        http.perform(post("/api/admin/cosmetics/revoke").header("Authorization", bearer(ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + player + "\",\"itemId\":\"title_implacavel\",\"reason\":\"granted by mistake\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.revoked").value(true));

        mine(player).andExpect(jsonPath("$.owned").isEmpty()).andExpect(jsonPath("$.equipped").isEmpty());
        var history = audit.findByUserIdOrderByCreatedAtDesc(id);
        assertThat(history).extracting("action").containsExactlyInAnyOrder("GRANT", "REVOKE");
        Long adminId = users.findByUsername(ADMIN).getId();
        assertThat(history).allSatisfy(entry -> assertThat(entry.getActorId()).isEqualTo(adminId));
        assertThat(history).extracting("reason").contains("contest winner", "granted by mistake");
    }

    // ── granting by hand ────────────────────────────────────────────────────

    @Test
    void onlyAnAdminGrantsAndAlwaysWithAReason() throws Exception {
        String player = register("plain");
        String other = register("other");

        http.perform(post("/api/admin/cosmetics/grant").header("Authorization", bearer(player))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + player + "\",\"itemId\":\"board_forja\",\"reason\":\"I want it\"}"))
                .andExpect(status().isForbidden());
        http.perform(post("/api/admin/cosmetics/grant").header("Authorization", bearer(ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + other + "\",\"itemId\":\"board_forja\",\"reason\":\"  \"}"))
                .andExpect(status().isBadRequest());
        http.perform(post("/api/admin/cosmetics/grant").header("Authorization", bearer(ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"nobody_here\",\"itemId\":\"board_forja\",\"reason\":\"test\"}"))
                .andExpect(status().isNotFound());

        mine(player).andExpect(jsonPath("$.owned").isEmpty());
        mine(other).andExpect(jsonPath("$.owned").isEmpty());
    }

    @Test
    void theOtherPlayerSeesWhatIWear() throws Exception {
        String me = register("seen"), them = register("seer");
        grant(me, "frame_obsidiana", "test");
        equip(me, "frame_obsidiana");

        http.perform(get("/api/cosmetics/equipped").param("users", me + "," + them).header("Authorization", bearer(them)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$." + me + ".CARD_FRAME").value("frame_obsidiana"))
                .andExpect(jsonPath("$." + them).isEmpty());
    }

    @Test
    void aBotWearsTheSetDrawnForTheRankedMatchOfWhoAsks() throws Exception {
        String me = register("facesbot"), outsider = register("nobot");
        User bot = users.findById(bots.pick()).orElseThrow();
        Long game = games.createQueueGame(users.findByUsername(me).getId(), bot.getId()).getId();

        String body = http.perform(get("/api/cosmetics/equipped").param("users", bot.getUsername()).header("Authorization", bearer(me)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        Map<?, ?> worn = json.convertValue(json.readTree(body).get(bot.getUsername()), Map.class);
        assertThat(worn).hasSize(3).isEqualTo(bots.lookFor(bot.getUsername(), game, null));

        // It took another hero than its own: it is dressed as the one it plays
        Hero mine = Arrays.stream(Hero.values()).filter(hero -> worn.containsKey("HERO_SKIN:" + hero)).findFirst().orElseThrow();
        games.selectHero(game, "player1", mine, List.of(), users.findByUsername(me).getId());
        games.botStep(game, false);
        Hero its = games.getGame(game).getPlayer2State().getHero();
        assertThat(its).isNotNull().isNotEqualTo(mine);
        http.perform(get("/api/cosmetics/equipped").param("users", bot.getUsername()).header("Authorization", bearer(me)))
                .andExpect(status().isOk()).andExpect(jsonPath("$['" + bot.getUsername() + "']['HERO_SKIN:" + its + "']").exists());

        http.perform(get("/api/cosmetics/equipped").param("users", bot.getUsername()).header("Authorization", bearer(outsider)))
                .andExpect(status().isOk()).andExpect(jsonPath("$['" + bot.getUsername() + "']").isEmpty());
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private ResultActions grant(String username, String itemId, String reason) throws Exception {
        return http.perform(post("/api/admin/cosmetics/grant").header("Authorization", bearer(ADMIN))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"itemId\":\"" + itemId + "\",\"reason\":\"" + reason + "\"}"));
    }

    private ResultActions equip(String username, String itemId) throws Exception {
        return perform(put("/api/cosmetics/equip"), username, "{\"itemId\":\"" + itemId + "\"}");
    }

    private ResultActions mine(String username) throws Exception {
        return http.perform(get("/api/cosmetics/me").header("Authorization", bearer(username))).andExpect(status().isOk());
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String username, String body) throws Exception {
        return http.perform(request.header("Authorization", bearer(username)).contentType(MediaType.APPLICATION_JSON).content(body));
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
        return "10.7." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250);
    }
}
