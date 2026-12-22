package com.neverlucky.login.payments;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.CosmeticAuditRepository;
import com.neverlucky.login.service.EmailService;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Orders and Pix, end to end with the fake provider: the same code path as Mercado Pago, from the
 * order to the signed notice to the items in the match. Nothing here talks to a real bank.
 */
@SpringBootTest(properties = {
        "payments.provider=fake",
        "shop.purchases-enabled=true",
        "admin.usernames=" + PaymentsTest.ADMIN,
})
class PaymentsTest {

    static final String ADMIN = "payboss";

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private JwtUtil jwt;
    @Autowired private PaymentGateway gateway;
    @Autowired private ShopOrderRepository orders;
    @Autowired private ProductCatalog products;
    @Autowired private CosmeticService cosmetics;
    @Autowired private CosmeticAuditRepository audit;
    @Autowired private ObjectMapper json;
    @MockitoBean private EmailService email;

    private MockMvc http;
    private FakePixProvider bank;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        bank = (FakePixProvider) gateway.provider();
        if (users.findByUsername(ADMIN) == null) register(ADMIN);
    }

    // ── orders ──────────────────────────────────────────────────────────────

    @Test
    void theSameKeyTwiceIsTheSameOrderAndOneCharge() throws Exception {
        String player = register("dup");
        String key = UUID.randomUUID().toString();

        JsonNode first = order(player, "title_sem_sorte", key).andExpect(status().isCreated()).andReturn().asJson();
        JsonNode retry = order(player, "title_sem_sorte", key).andExpect(status().isCreated()).andReturn().asJson();

        assertThat(retry.get("id")).isEqualTo(first.get("id"));
        assertThat(retry.get("pixCode")).isEqualTo(first.get("pixCode"));
        assertThat(orders.findByUserIdOrderByCreatedAtDesc(idOf(player))).hasSize(1);

        // Another click with a new key while the first Pix is still valid: still the same order
        JsonNode again = order(player, "title_sem_sorte", UUID.randomUUID().toString()).andReturn().asJson();
        assertThat(again.get("id")).isEqualTo(first.get("id"));
    }

    @Test
    void whatIsNotForSaleCannotBeOrdered() throws Exception {
        String player = register("inactive");
        order(player, "frame_fundador", UUID.randomUUID().toString()).andExpect(status().isBadRequest()); // only in the pack
        order(player, "back_brasa", UUID.randomUUID().toString()).andExpect(status().isBadRequest()); // card backs left the shop
        order(player, "badge_apoiador", UUID.randomUUID().toString()).andExpect(status().isBadRequest());
        order(player, "no_such_thing", UUID.randomUUID().toString()).andExpect(status().isBadRequest());
        assertThat(orders.findByUserIdOrderByCreatedAtDesc(idOf(player))).isEmpty();
    }

    @Test
    void anItemAlreadyOwnedIsNotSoldAgain() throws Exception {
        String player = register("owner");
        cosmetics.grant(idOf(player), "title_implacavel", CosmeticService.Cause.admin(null, "test"));
        order(player, "title_implacavel", UUID.randomUUID().toString())
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Already owned"));
    }

    @Test
    void thePriceIsTheCatalogsWhateverTheClientSends() throws Exception {
        String player = register("cheat");
        String body = "{\"productId\":\"board_forja\",\"currency\":\"BRL\",\"idempotencyKey\":\"" + UUID.randomUUID()
                + "\",\"email\":\"cheat@mail.com\",\"amountCents\":1,\"priceBrlCents\":1}";
        http.perform(post("/api/shop/orders").header("Authorization", bearer(player)).header("CF-Connecting-IP", randomIp())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amountCents").value(2490));
        assertThat(orders.findByUserIdOrderByCreatedAtDesc(idOf(player)).get(0).getAmountCents()).isEqualTo(2490);
    }

    @Test
    void onlyPixInReais() throws Exception {
        String player = register("usd");
        http.perform(post("/api/shop/orders").header("Authorization", bearer(player)).header("CF-Connecting-IP", randomIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"title_implacavel\",\"currency\":\"USD\",\"idempotencyKey\":\"" + UUID.randomUUID() + "\",\"email\":\"a@b.co\"}"))
                .andExpect(status().isBadRequest());
    }

    // ── notices ─────────────────────────────────────────────────────────────

    @Test
    void paidGivesTheItemExactlyOnceHoweverManyNoticesArrive() throws Exception {
        String player = register("paid");
        ShopOrder order = pending(player, "frame_obsidiana");

        bank.settle(order.getProviderRef(), PixProvider.Status.PAID);
        Map.Entry<String, String> notice = bank.notice("evt-" + UUID.randomUUID(), order.getProviderRef());
        webhook(notice.getKey(), notice.getValue()).andExpect(status().isOk());
        webhook(notice.getKey(), notice.getValue()).andExpect(status().isOk()); // the same event again
        Map.Entry<String, String> other = bank.notice("evt-" + UUID.randomUUID(), order.getProviderRef());
        webhook(other.getKey(), other.getValue()).andExpect(status().isOk()); // another event, same payment

        assertThat(orders.findById(order.getId()).orElseThrow().getStatus()).isEqualTo(ShopOrder.Status.PAID);
        assertThat(cosmetics.owns(idOf(player), "frame_obsidiana")).isTrue();
        assertThat(audit.findByUserIdOrderByCreatedAtDesc(idOf(player))).as("granted once").hasSize(1);
        verify(email, times(1)).sendLater(eq("paid@mail.com"), anyString(), anyString());
    }

    @Test
    void aNoticeWithABadSignatureChangesNothing() throws Exception {
        String player = register("forged");
        ShopOrder order = pending(player, "frame_obsidiana");
        bank.settle(order.getProviderRef(), PixProvider.Status.PAID);
        Map.Entry<String, String> notice = bank.notice("evt-" + UUID.randomUUID(), order.getProviderRef());

        webhook(notice.getKey(), "00" + notice.getValue().substring(2)).andExpect(status().isUnauthorized());
        webhook(notice.getKey(), null).andExpect(status().isUnauthorized());

        assertThat(orders.findById(order.getId()).orElseThrow().getStatus()).isEqualTo(ShopOrder.Status.PENDING);
        assertThat(cosmetics.owns(idOf(player), "frame_obsidiana")).isFalse();
    }

    @Test
    void anExpiredPixGivesNothing() throws Exception {
        String player = register("expired");
        ShopOrder order = pending(player, "frame_bronze");
        bank.settle(order.getProviderRef(), PixProvider.Status.EXPIRED);
        Map.Entry<String, String> notice = bank.notice("evt-" + UUID.randomUUID(), order.getProviderRef());
        webhook(notice.getKey(), notice.getValue()).andExpect(status().isOk());

        assertThat(orders.findById(order.getId()).orElseThrow().getStatus()).isEqualTo(ShopOrder.Status.EXPIRED);
        assertThat(cosmetics.owns(idOf(player), "frame_bronze")).isFalse();
        http.perform(get("/api/shop/orders/" + order.getId()).header("Authorization", bearer(player)).header("CF-Connecting-IP", randomIp()))
                .andExpect(jsonPath("$.status").value("EXPIRED")).andExpect(jsonPath("$.pixCode").doesNotExist());
    }

    @Test
    void aFailedPaymentGivesNothing() throws Exception {
        String player = register("failed");
        ShopOrder order = pending(player, "frame_bronze");
        bank.settle(order.getProviderRef(), PixProvider.Status.CANCELED);
        Map.Entry<String, String> notice = bank.notice("evt-" + UUID.randomUUID(), order.getProviderRef());
        webhook(notice.getKey(), notice.getValue()).andExpect(status().isOk());

        assertThat(orders.findById(order.getId()).orElseThrow().getStatus()).isEqualTo(ShopOrder.Status.CANCELED);
        assertThat(cosmetics.owns(idOf(player), "frame_bronze")).isFalse();
    }

    @Test
    void aRefundTakesTheItemBackOnRecordAndALateApprovedNoticeDoesNotReturnIt() throws Exception {
        String player = register("refund");
        ShopOrder order = pending(player, "skin_mago_sombra");
        bank.settle(order.getProviderRef(), PixProvider.Status.PAID);
        Map.Entry<String, String> paid = bank.notice("evt-paid-" + UUID.randomUUID(), order.getProviderRef());
        webhook(paid.getKey(), paid.getValue()).andExpect(status().isOk());
        http.perform(put("/api/cosmetics/equip").header("Authorization", bearer(player))
                .contentType(MediaType.APPLICATION_JSON).content("{\"itemId\":\"skin_mago_sombra\"}")).andExpect(status().isOk());

        bank.settle(order.getProviderRef(), PixProvider.Status.REFUNDED);
        Map.Entry<String, String> refund = bank.notice("evt-refund-" + UUID.randomUUID(), order.getProviderRef());
        webhook(refund.getKey(), refund.getValue()).andExpect(status().isOk());

        // The approval is delivered again, late: the provider now says refunded, so nothing comes back
        Map.Entry<String, String> late = bank.notice("evt-late-" + UUID.randomUUID(), order.getProviderRef());
        webhook(late.getKey(), late.getValue()).andExpect(status().isOk());

        ShopOrder after = orders.findById(order.getId()).orElseThrow();
        assertThat(after.getStatus()).isEqualTo(ShopOrder.Status.REFUNDED);
        assertThat(after.getStatusDetail()).isEqualTo("refund");
        assertThat(cosmetics.owns(idOf(player), "skin_mago_sombra")).isFalse();
        assertThat(cosmetics.inventory(idOf(player)).equipped()).isEmpty();
        assertThat(audit.findByUserIdOrderByCreatedAtDesc(idOf(player)))
                .extracting("action", "orderId")
                .containsExactlyInAnyOrder(org.assertj.core.groups.Tuple.tuple("GRANT", order.getId()),
                        org.assertj.core.groups.Tuple.tuple("REVOKE", order.getId()));
    }

    @Test
    void aChargebackAlsoTakesItBack() throws Exception {
        String player = register("chargeback");
        ShopOrder order = pending(player, "title_sem_sorte");
        settle(order, PixProvider.Status.PAID);
        settle(order, PixProvider.Status.CHARGED_BACK);
        ShopOrder after = orders.findById(order.getId()).orElseThrow();
        assertThat(after.getStatus()).isEqualTo(ShopOrder.Status.REFUNDED);
        assertThat(after.getStatusDetail()).isEqualTo("chargeback");
        assertThat(cosmetics.owns(idOf(player), "title_sem_sorte")).isFalse();
    }

    @Test
    void theClientCannotDeclareAnOrderPaid() throws Exception {
        String player = register("liar");
        ShopOrder order = pending(player, "frame_bronze");
        // Asking about the order asks the provider; the provider still says pending
        http.perform(get("/api/shop/orders/" + order.getId()).header("Authorization", bearer(player)).header("CF-Connecting-IP", randomIp()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING"));
        // There is no way to send a status: simulating is for admins only
        http.perform(post("/api/admin/orders/" + order.getId() + "/simulate").header("Authorization", bearer(player))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PAID\"}"))
                .andExpect(status().isForbidden());
        assertThat(cosmetics.owns(idOf(player), "frame_bronze")).isFalse();
    }

    // ── end to end ──────────────────────────────────────────────────────────

    @Test
    void theFounderPackPaidIsGivenEquippedAndSeenInTheMatch() throws Exception {
        String player = register("founder"), rival = register("rival");
        ShopOrder order = pending(player, ProductCatalog.FOUNDER_PACK);
        assertThat(order.getAmountCents()).isEqualTo(2990);

        http.perform(post("/api/admin/orders/" + order.getId() + "/simulate").header("Authorization", bearer(ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PAID\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID")).andExpect(jsonPath("$.webhook").value("OK"));

        http.perform(get("/api/shop/orders/" + order.getId()).header("Authorization", bearer(player)).header("CF-Connecting-IP", randomIp()))
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.items.length()").value(ProductCatalog.FOUNDER_ITEMS.size()));
        for (String item : ProductCatalog.FOUNDER_ITEMS) {
            http.perform(put("/api/cosmetics/equip").header("Authorization", bearer(player))
                    .contentType(MediaType.APPLICATION_JSON).content("{\"itemId\":\"" + item + "\"}")).andExpect(status().isOk());
        }
        http.perform(get("/api/cosmetics/equipped").param("users", player).header("Authorization", bearer(rival)))
                .andExpect(jsonPath("$." + player + ".CARD_FRAME").value("frame_fundador"))
                .andExpect(jsonPath("$." + player + ".BADGE").value("badge_fundador"));
        http.perform(get("/api/shop/founders")).andExpect(status().isOk())
                .andExpect(jsonPath("$.names[?(@ == '" + player + "')]").exists());

        // Bought once is enough
        order(player, ProductCatalog.FOUNDER_PACK, UUID.randomUUID().toString()).andExpect(status().isConflict());
    }

    @Test
    void aSetCostsLessThanItsItemsAndEveryItemIsAlsoSoldAlone() {
        for (String id : ProductCatalog.SETS.keySet()) {
            ShopProduct set = products.find(id).orElseThrow();
            assertThat(set.items()).as(id).hasSize(3);
            int together = set.items().stream().mapToInt(item -> products.find(item).orElseThrow().priceBrlCents()).sum();
            assertThat(set.priceBrlCents()).as(id).isLessThan(together).isGreaterThan(together * 3 / 4);
            assertThat(ProductCatalog.kindOf(id)).isEqualTo(ShopProduct.Kind.SET);
        }
    }

    @Test
    void refundingASetKeepsWhatWasBoughtAlone() throws Exception {
        String player = register("setter");
        settle(pending(player, "frame_solar"), PixProvider.Status.PAID);
        ShopOrder set = pending(player, "set_solar");
        settle(set, PixProvider.Status.PAID);
        for (String item : ProductCatalog.SETS.get("set_solar")) assertThat(cosmetics.owns(idOf(player), item)).as(item).isTrue();

        settle(set, PixProvider.Status.REFUNDED);
        assertThat(cosmetics.owns(idOf(player), "frame_solar")).isTrue();
        assertThat(cosmetics.owns(idOf(player), "skin_guerreiro_solar")).isFalse();
        assertThat(cosmetics.owns(idOf(player), "board_solar")).isFalse();
    }

    @Test
    void refundingAnItemKeepsItWhileThePaidSetGivesItToo() throws Exception {
        String player = register("keeper");
        ShopOrder alone = pending(player, "frame_solar");
        settle(alone, PixProvider.Status.PAID);
        ShopOrder set = pending(player, "set_solar");
        settle(set, PixProvider.Status.PAID);
        settle(alone, PixProvider.Status.REFUNDED);
        assertThat(cosmetics.owns(idOf(player), "frame_solar")).isTrue();
        // With both refunded, nothing is left
        settle(set, PixProvider.Status.REFUNDED);
        assertThat(cosmetics.owns(idOf(player), "frame_solar")).isFalse();
    }

    @Test
    void theProductsAreHonestAboutTheFounderPack() throws Exception {
        http.perform(get("/api/shop/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.purchasesEnabled").value(true))
                .andExpect(jsonPath("$.test").value(true))
                .andExpect(jsonPath("$.products[0].id").value(ProductCatalog.FOUNDER_PACK))
                .andExpect(jsonPath("$.products[0].limit").doesNotExist())
                .andExpect(jsonPath("$.products[0].onSale").value(true));
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private ShopOrder pending(String player, String product) throws Exception {
        JsonNode body = order(player, product, UUID.randomUUID().toString()).andExpect(status().isCreated()).andReturn().asJson();
        assertThat(body.get("status").asText()).isEqualTo("PENDING");
        assertThat(body.get("test").asBoolean()).isTrue();
        return orders.findById(body.get("id").asLong()).orElseThrow();
    }

    private void settle(ShopOrder order, PixProvider.Status status) throws Exception {
        bank.settle(order.getProviderRef(), status);
        Map.Entry<String, String> notice = bank.notice("evt-" + UUID.randomUUID(), order.getProviderRef());
        webhook(notice.getKey(), notice.getValue()).andExpect(status().isOk());
    }

    private Result order(String player, String product, String key) throws Exception {
        return new Result(http.perform(post("/api/shop/orders").header("Authorization", bearer(player)).header("CF-Connecting-IP", randomIp())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":\"" + product + "\",\"currency\":\"BRL\",\"idempotencyKey\":\"" + key
                        + "\",\"email\":\"" + player.replaceAll("[0-9a-f]{8}$", "") + "@mail.com\"}")));
    }

    private ResultActions webhook(String body, String signature) throws Exception {
        var request = post("/api/payments/webhook/fake").header("CF-Connecting-IP", randomIp())
                .contentType(MediaType.APPLICATION_JSON).content(body);
        if (signature != null) request.header(FakePixProvider.SIGNATURE_HEADER, signature);
        return http.perform(request);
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
        return "10.8." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250);
    }
}
