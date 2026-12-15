package com.neverlucky.login.supporter;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Whether supporter is sold (SUPPORTER_ENABLED, off by default) and for how much. */
@Component
public class SupporterConfig {

    public static final String PRODUCT = "apoiador_30d";
    public static final Duration PERIOD = Duration.ofDays(30);

    private final boolean enabled;
    private final int priceBrlCents;
    private final int priceUsdCents;

    public SupporterConfig(@Value("${supporter.enabled:false}") boolean enabled,
                           @Value("${supporter.price-brl-cents:990}") int priceBrlCents,
                           @Value("${supporter.price-usd-cents:199}") int priceUsdCents) {
        this.enabled = enabled;
        this.priceBrlCents = priceBrlCents;
        this.priceUsdCents = priceUsdCents;
    }

    public boolean enabled() { return enabled; }
    public int priceBrlCents() { return priceBrlCents; }
    public int priceUsdCents() { return priceUsdCents; }
}
