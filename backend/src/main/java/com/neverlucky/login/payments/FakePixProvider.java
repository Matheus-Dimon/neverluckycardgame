package com.neverlucky.login.payments;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * A provider that charges nobody, for tests and for trying the checkout locally
 * (PAYMENTS_PROVIDER=fake). Its "Pix code" pays nothing. A charge changes only when an admin
 * simulates it (AdminOrderController), and that change still arrives as a signed notice and goes
 * through the same webhook as a real one.
 */
public class FakePixProvider implements PixProvider {

    public static final String SIGNATURE_HEADER = "x-fake-signature";

    private final String secret;
    private final Map<String, Status> charges = new ConcurrentHashMap<>();
    private final ObjectMapper json = new ObjectMapper();

    public FakePixProvider(String secret) {
        this.secret = secret;
    }

    @Override
    public String name() {
        return "fake";
    }

    @Override
    public boolean isTest() {
        return true;
    }

    @Override
    public PixCharge createCharge(ShopOrder order, String payerEmail, String description) {
        String ref = "fake-" + UUID.randomUUID();
        charges.put(ref, Status.PENDING);
        return new PixCharge(ref, "TESTE-NAO-PAGA-NADA-" + order.reference(), null, order.getExpiresAt());
    }

    @Override
    public Status fetchStatus(String providerRef) {
        return charges.getOrDefault(providerRef, Status.UNKNOWN);
    }

    /** What the "bank" did with a charge. Only the admin simulation and the tests call this. */
    public void settle(String providerRef, Status status) {
        charges.put(providerRef, status);
    }

    /** A notice as the provider would send it: body and signature header. */
    public Map.Entry<String, String> notice(String eventId, String providerRef) {
        String body = "{\"eventId\":\"" + eventId + "\",\"paymentId\":\"" + providerRef + "\"}";
        return Map.entry(body, sign(body));
    }

    public String sign(String body) {
        return HexFormat.of().formatHex(MercadoPagoPixProvider.hmac(secret, body));
    }

    @Override
    public Notice parseWebhook(Map<String, String> headers, Map<String, String> query, String body) {
        String given = headers.get(SIGNATURE_HEADER);
        if (given == null || body == null) throw new InvalidSignatureException("No signature");
        byte[] expected = MercadoPagoPixProvider.hmac(secret, body);
        byte[] received;
        try {
            received = HexFormat.of().parseHex(given);
        } catch (IllegalArgumentException e) {
            throw new InvalidSignatureException("Malformed signature");
        }
        if (!MessageDigest.isEqual(expected, received)) throw new InvalidSignatureException("Invalid signature");
        try {
            JsonNode notice = json.readTree(body);
            return new Notice("fake:" + notice.path("eventId").asText(), notice.path("paymentId").asText());
        } catch (Exception e) {
            throw new InvalidSignatureException("Unreadable notice");
        }
    }
}
