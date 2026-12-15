package com.neverlucky.login.payments;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The provider in use, chosen by PAYMENTS_PROVIDER: "mercadopago" (needs its credentials),
 * "fake" (charges nobody, for tests) or empty (no payments). Without one, nothing can be bought,
 * whatever SHOP_PURCHASES_ENABLED says.
 */
@Component
public class PaymentGateway {

    private static final Logger log = LoggerFactory.getLogger(PaymentGateway.class);

    private final PixProvider provider;
    private final boolean purchasesEnabled;

    public PaymentGateway(@Value("${payments.provider:}") String name,
                          @Value("${payments.mercadopago.access-token:}") String mpToken,
                          @Value("${payments.mercadopago.webhook-secret:}") String mpSecret,
                          @Value("${payments.backend-url:}") String backendUrl,
                          @Value("${payments.fake.secret:fake-local-secret}") String fakeSecret,
                          @Value("${shop.purchases-enabled:false}") boolean purchasesEnabled) {
        this.provider = switch (name == null ? "" : name.trim().toLowerCase()) {
            case "mercadopago" -> {
                if (mpToken.isBlank() || mpSecret.isBlank() || backendUrl.isBlank()) {
                    log.warn("PAYMENTS_PROVIDER=mercadopago without MERCADOPAGO_ACCESS_TOKEN, MERCADOPAGO_WEBHOOK_SECRET "
                            + "or BACKEND_PUBLIC_URL: payments are off");
                    yield null;
                }
                yield new MercadoPagoPixProvider(mpToken, mpSecret, backendUrl, HttpTransport.real());
            }
            case "fake" -> new FakePixProvider(fakeSecret);
            default -> null;
        };
        this.purchasesEnabled = purchasesEnabled;
    }

    /** The provider, or null when none is configured. */
    public PixProvider provider() {
        return provider;
    }

    /** The shop flag is on and there is a provider: the buy buttons work. */
    public boolean canSell() {
        return purchasesEnabled && provider != null;
    }

    public boolean isTest() {
        return provider != null && provider.isTest();
    }
}
