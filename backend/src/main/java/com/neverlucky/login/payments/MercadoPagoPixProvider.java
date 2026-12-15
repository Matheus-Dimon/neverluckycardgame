package com.neverlucky.login.payments;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;

/**
 * Pix through Mercado Pago (api.mercadopago.com). Sandbox is the same API with the TEST- credentials
 * of the owner's account. Needs MERCADOPAGO_ACCESS_TOKEN, MERCADOPAGO_WEBHOOK_SECRET and the public
 * address of the backend, where Mercado Pago sends its notices.
 *
 * A notice proves nothing alone: its signature is checked (x-signature, HMAC-SHA256 of
 * "id:{data.id};request-id:{x-request-id};ts:{ts};" with the secret of the webhook) and then the
 * payment itself is asked to the API. Only that answer changes an order.
 */
public class MercadoPagoPixProvider implements PixProvider {

    private static final Logger log = LoggerFactory.getLogger(MercadoPagoPixProvider.class);
    static final String API = "https://api.mercadopago.com";
    private static final DateTimeFormatter EXPIRATION =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSSXXX").withZone(ZoneId.of("America/Sao_Paulo"));

    private final String accessToken;
    private final String webhookSecret;
    private final String notificationUrl;
    private final HttpTransport http;
    private final ObjectMapper json = new ObjectMapper();

    public MercadoPagoPixProvider(String accessToken, String webhookSecret, String backendUrl, HttpTransport http) {
        this.accessToken = accessToken;
        this.webhookSecret = webhookSecret;
        this.notificationUrl = backendUrl.replaceAll("/+$", "") + "/api/payments/webhook/mercadopago";
        this.http = http;
    }

    @Override
    public String name() {
        return "mercadopago";
    }

    @Override
    public PixCharge createCharge(ShopOrder order, String payerEmail, String description) {
        ObjectNode body = json.createObjectNode();
        body.put("transaction_amount", BigDecimal.valueOf(order.getAmountCents(), 2));
        body.put("description", description);
        body.put("payment_method_id", "pix");
        body.putObject("payer").put("email", payerEmail);
        body.put("external_reference", order.reference());
        body.put("notification_url", notificationUrl);
        body.put("date_of_expiration", EXPIRATION.format(order.getExpiresAt()));
        try {
            HttpTransport.Response response = http.send("POST", API + "/v1/payments", Map.of(
                    "Authorization", "Bearer " + accessToken,
                    "Content-Type", "application/json",
                    "X-Idempotency-Key", "neverlucky-" + order.reference()), json.writeValueAsString(body));
            if (response.status() / 100 != 2) {
                log.warn("Mercado Pago refused the charge of {}: HTTP {}", order.reference(), response.status());
                throw new ProviderException("Payment provider unavailable");
            }
            JsonNode payment = json.readTree(response.body());
            JsonNode data = payment.path("point_of_interaction").path("transaction_data");
            String code = data.path("qr_code").asText(null);
            if (code == null || payment.path("id").isMissingNode()) throw new ProviderException("Payment provider unavailable");
            return new PixCharge(payment.path("id").asText(), code, data.path("qr_code_base64").asText(null), order.getExpiresAt());
        } catch (ProviderException e) {
            throw e;
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            log.warn("Mercado Pago charge of {} failed: {}", order.reference(), e.getClass().getSimpleName());
            throw new ProviderException("Payment provider unavailable");
        }
    }

    @Override
    public Status fetchStatus(String providerRef) {
        if (providerRef == null || !providerRef.matches("[0-9]{1,30}")) return Status.UNKNOWN;
        try {
            HttpTransport.Response response = http.send("GET", API + "/v1/payments/" + providerRef,
                    Map.of("Authorization", "Bearer " + accessToken), null);
            if (response.status() / 100 != 2) {
                log.warn("Mercado Pago did not answer about a payment: HTTP {}", response.status());
                throw new ProviderException("Payment provider unavailable");
            }
            return statusOf(json.readTree(response.body()).path("status").asText(""));
        } catch (ProviderException e) {
            throw e;
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            log.warn("Mercado Pago status query failed: {}", e.getClass().getSimpleName());
            throw new ProviderException("Payment provider unavailable");
        }
    }

    /** Mercado Pago's status in our words. in_mediation (a dispute) changes nothing until it ends. */
    static Status statusOf(String status) {
        return switch (status) {
            case "approved" -> Status.PAID;
            case "pending", "in_process", "authorized", "in_mediation" -> Status.PENDING;
            case "rejected", "cancelled" -> Status.CANCELED;
            case "refunded" -> Status.REFUNDED;
            case "charged_back" -> Status.CHARGED_BACK;
            default -> Status.UNKNOWN;
        };
    }

    @Override
    public Notice parseWebhook(Map<String, String> headers, Map<String, String> query, String body) {
        JsonNode notice;
        try {
            notice = json.readTree(body == null || body.isBlank() ? "{}" : body);
        } catch (Exception e) {
            throw new InvalidSignatureException("Unreadable notice");
        }
        String dataId = query.getOrDefault("data.id", notice.path("data").path("id").asText(""));
        String requestId = headers.getOrDefault("x-request-id", "");
        verify(headers.get("x-signature"), dataId, requestId);

        String type = query.getOrDefault("type", notice.path("type").asText(""));
        if (!"payment".equals(type) || dataId.isBlank()) return null; // other kinds of notice
        String noticeId = notice.path("id").asText("");
        String key = "mercadopago:" + (noticeId.isBlank() ? requestId : noticeId) + ":" + notice.path("action").asText("");
        return new Notice(key.length() > 120 ? key.substring(0, 120) : key, dataId);
    }

    void verify(String signatureHeader, String dataId, String requestId) {
        if (webhookSecret == null || webhookSecret.isBlank()) throw new InvalidSignatureException("No webhook secret configured");
        if (signatureHeader == null) throw new InvalidSignatureException("No signature");
        String ts = null, v1 = null;
        for (String part : signatureHeader.split(",")) {
            String[] pair = part.trim().split("=", 2);
            if (pair.length != 2) continue;
            if (pair[0].equals("ts")) ts = pair[1];
            if (pair[0].equals("v1")) v1 = pair[1];
        }
        if (ts == null || v1 == null) throw new InvalidSignatureException("Malformed signature");
        StringBuilder manifest = new StringBuilder();
        if (!dataId.isBlank()) manifest.append("id:").append(dataId.toLowerCase(Locale.ROOT)).append(';');
        if (!requestId.isBlank()) manifest.append("request-id:").append(requestId).append(';');
        manifest.append("ts:").append(ts).append(';');
        byte[] expected = hmac(webhookSecret, manifest.toString());
        byte[] given;
        try {
            given = HexFormat.of().parseHex(v1);
        } catch (IllegalArgumentException e) {
            throw new InvalidSignatureException("Malformed signature");
        }
        if (!MessageDigest.isEqual(expected, given)) throw new InvalidSignatureException("Invalid signature");
    }

    static byte[] hmac(String secret, String text) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(text.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
