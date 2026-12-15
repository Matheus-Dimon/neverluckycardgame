package com.neverlucky.login.payments;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * The Mercado Pago provider against a recorded transport: what we send and how we read the answers
 * and the signatures. It never reaches api.mercadopago.com; that is checked by the owner with the
 * sandbox credentials (docs/OPERACAO.md).
 */
class MercadoPagoPixProviderTest {

    private static final String SECRET = "webhook-secret-for-tests";
    private final ObjectMapper json = new ObjectMapper();

    @Test
    void theChargeAsksForPixWithTheCatalogPriceAndAnIdempotencyKey() throws Exception {
        AtomicReference<String> sentBody = new AtomicReference<>();
        AtomicReference<Map<String, String>> sentHeaders = new AtomicReference<>();
        HttpTransport transport = (method, url, headers, body) -> {
            assertThat(method).isEqualTo("POST");
            assertThat(url).isEqualTo("https://api.mercadopago.com/v1/payments");
            sentBody.set(body);
            sentHeaders.set(headers);
            return new HttpTransport.Response(201, """
                    {"id": 1234567890, "status": "pending",
                     "point_of_interaction": {"transaction_data": {"qr_code": "00020126...6304ABCD", "qr_code_base64": "iVBORw0KGgo="}}}
                    """);
        };
        MercadoPagoPixProvider provider = new MercadoPagoPixProvider("TEST-token", SECRET, "https://api.example.com/", transport);

        ShopOrder order = new ShopOrder();
        order.setId(7L);
        order.setAmountCents(1490);
        order.setExpiresAt(Instant.parse("2026-12-15T13:30:00Z"));
        PixProvider.PixCharge charge = provider.createCharge(order, "buyer@mail.com", "NeverLucky - item");

        JsonNode body = json.readTree(sentBody.get());
        assertThat(body.get("transaction_amount").decimalValue()).isEqualByComparingTo("14.90");
        assertThat(body.get("payment_method_id").asText()).isEqualTo("pix");
        assertThat(body.get("payer").get("email").asText()).isEqualTo("buyer@mail.com");
        assertThat(body.get("external_reference").asText()).isEqualTo("NL-000007");
        assertThat(body.get("notification_url").asText()).isEqualTo("https://api.example.com/api/payments/webhook/mercadopago");
        assertThat(body.get("date_of_expiration").asText()).isEqualTo("2026-12-15T10:30:00.000-03:00");
        assertThat(sentHeaders.get()).containsEntry("X-Idempotency-Key", "neverlucky-NL-000007")
                .containsEntry("Authorization", "Bearer TEST-token");

        assertThat(charge.providerRef()).isEqualTo("1234567890");
        assertThat(charge.code()).isEqualTo("00020126...6304ABCD");
        assertThat(charge.imageBase64()).isEqualTo("iVBORw0KGgo=");
    }

    @Test
    void aRefusedChargeIsAnErrorNotAnOrder() {
        HttpTransport transport = (method, url, headers, body) -> new HttpTransport.Response(400, "{\"message\":\"bad\"}");
        MercadoPagoPixProvider provider = new MercadoPagoPixProvider("TEST-token", SECRET, "https://api.example.com", transport);
        ShopOrder order = new ShopOrder();
        order.setId(1L);
        order.setAmountCents(490);
        order.setExpiresAt(Instant.now());
        assertThatThrownBy(() -> provider.createCharge(order, "a@b.co", "x")).isInstanceOf(PixProvider.ProviderException.class);
    }

    @Test
    void theStatusIsReadFromThePaymentItself() {
        HttpTransport transport = (method, url, headers, body) -> {
            assertThat(url).isEqualTo("https://api.mercadopago.com/v1/payments/555");
            return new HttpTransport.Response(200, "{\"id\":555,\"status\":\"approved\"}");
        };
        MercadoPagoPixProvider provider = new MercadoPagoPixProvider("TEST-token", SECRET, "https://api.example.com", transport);
        assertThat(provider.fetchStatus("555")).isEqualTo(PixProvider.Status.PAID);
        assertThat(provider.fetchStatus("../../etc")).as("only numeric ids reach the API").isEqualTo(PixProvider.Status.UNKNOWN);

        assertThat(MercadoPagoPixProvider.statusOf("pending")).isEqualTo(PixProvider.Status.PENDING);
        assertThat(MercadoPagoPixProvider.statusOf("in_mediation")).isEqualTo(PixProvider.Status.PENDING);
        assertThat(MercadoPagoPixProvider.statusOf("cancelled")).isEqualTo(PixProvider.Status.CANCELED);
        assertThat(MercadoPagoPixProvider.statusOf("rejected")).isEqualTo(PixProvider.Status.CANCELED);
        assertThat(MercadoPagoPixProvider.statusOf("refunded")).isEqualTo(PixProvider.Status.REFUNDED);
        assertThat(MercadoPagoPixProvider.statusOf("charged_back")).isEqualTo(PixProvider.Status.CHARGED_BACK);
        assertThat(MercadoPagoPixProvider.statusOf("something_new")).isEqualTo(PixProvider.Status.UNKNOWN);
    }

    @Test
    void aSignedNoticeIsAcceptedAndSaysWhichPayment() {
        MercadoPagoPixProvider provider = provider();
        String body = "{\"id\":98765,\"action\":\"payment.updated\",\"type\":\"payment\",\"data\":{\"id\":\"555\"}}";
        Map<String, String> headers = Map.of("x-signature", sign("555", "req-1", "1704908010"), "x-request-id", "req-1");

        PixProvider.Notice notice = provider.parseWebhook(headers, Map.of("data.id", "555", "type", "payment"), body);

        assertThat(notice.providerRef()).isEqualTo("555");
        assertThat(notice.eventKey()).isEqualTo("mercadopago:98765:payment.updated");
    }

    @Test
    void aNoticeWithAWrongOrMissingSignatureIsRefused() {
        MercadoPagoPixProvider provider = provider();
        String body = "{\"id\":1,\"type\":\"payment\",\"data\":{\"id\":\"555\"}}";
        Map<String, String> query = Map.of("data.id", "555");

        assertThatThrownBy(() -> provider.parseWebhook(Map.of("x-signature", sign("556", "req-1", "1"), "x-request-id", "req-1"), query, body))
                .isInstanceOf(PixProvider.InvalidSignatureException.class);
        assertThatThrownBy(() -> provider.parseWebhook(Map.of("x-request-id", "req-1"), query, body))
                .isInstanceOf(PixProvider.InvalidSignatureException.class);
        assertThatThrownBy(() -> provider.parseWebhook(Map.of("x-signature", "ts=1,v1=zz", "x-request-id", "req-1"), query, body))
                .isInstanceOf(PixProvider.InvalidSignatureException.class);

        MercadoPagoPixProvider noSecret = new MercadoPagoPixProvider("TEST-token", "", "https://api.example.com", null);
        assertThatThrownBy(() -> noSecret.parseWebhook(Map.of("x-signature", sign("555", "req-1", "1"), "x-request-id", "req-1"), query, body))
                .isInstanceOf(PixProvider.InvalidSignatureException.class);
    }

    @Test
    void otherKindsOfNoticeAreIgnored() {
        String body = "{\"id\":2,\"type\":\"merchant_order\",\"data\":{\"id\":\"777\"}}";
        Map<String, String> headers = Map.of("x-signature", sign("777", "req-2", "5"), "x-request-id", "req-2");
        assertThat(provider().parseWebhook(headers, Map.of("data.id", "777", "type", "merchant_order"), body)).isNull();
    }

    private MercadoPagoPixProvider provider() {
        return new MercadoPagoPixProvider("TEST-token", SECRET, "https://api.example.com", null);
    }

    /** As Mercado Pago signs: HMAC-SHA256 of "id:..;request-id:..;ts:..;" with the webhook secret. */
    private static String sign(String dataId, String requestId, String ts) {
        String manifest = "id:" + dataId + ";request-id:" + requestId + ";ts:" + ts + ";";
        return "ts=" + ts + ",v1=" + HexFormat.of().formatHex(MercadoPagoPixProvider.hmac(SECRET, manifest));
    }
}
