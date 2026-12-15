package com.neverlucky.login.payments;

import java.time.Instant;
import java.util.Map;

/**
 * A Pix payment provider, kept thin so another one can take its place. Implementations never log
 * e-mails, codes, tokens or signatures.
 */
public interface PixProvider {

    /** As written in the webhook URL and stored on the order: mercadopago, fake. */
    String name();

    /** A charge for the order, valid until order.expiresAt. */
    PixCharge createCharge(ShopOrder order, String payerEmail, String description);

    /** Asks the provider, with our credentials, how this charge is now. */
    Status fetchStatus(String providerRef);

    /**
     * Checks the signature of a notice and says which charge it is about. Throws
     * InvalidSignatureException when it is not from the provider; null when it is about something
     * else (another kind of notice).
     */
    Notice parseWebhook(Map<String, String> headers, Map<String, String> query, String body);

    /** True for the fake provider used in tests: the checkout says it is a test. */
    default boolean isTest() {
        return false;
    }

    record PixCharge(String providerRef, String code, String imageBase64, Instant expiresAt) {}

    record Notice(String eventKey, String providerRef) {}

    /** How the provider sees a charge, in our words. */
    enum Status { PENDING, PAID, EXPIRED, CANCELED, REFUNDED, CHARGED_BACK, UNKNOWN }

    class InvalidSignatureException extends RuntimeException {
        public InvalidSignatureException(String message) {
            super(message);
        }
    }

    class ProviderException extends RuntimeException {
        public ProviderException(String message) {
            super(message);
        }
    }
}
