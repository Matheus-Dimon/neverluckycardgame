package com.neverlucky.login.payments;

import com.neverlucky.login.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Tells the owner when payment notices fail: always in the log (ERROR, searchable as
 * "PAYMENT ALERT"), and by e-mail to ALERT_EMAIL at most once an hour. Never with personal data.
 */
@Component
public class PaymentAlerts {

    private static final Logger log = LoggerFactory.getLogger(PaymentAlerts.class);
    private static final Duration EMAIL_EVERY = Duration.ofHours(1);

    private final EmailService email;
    private final String alertEmail;
    private final Clock clock;
    private final AtomicReference<Instant> lastEmail = new AtomicReference<>(Instant.EPOCH);

    public PaymentAlerts(EmailService email, @Value("${payments.alert-email:}") String alertEmail, Clock clock) {
        this.email = email;
        this.alertEmail = alertEmail;
        this.clock = clock;
    }

    public void raise(String what) {
        log.error("PAYMENT ALERT: {}", what);
        Instant now = clock.instant();
        Instant last = lastEmail.get();
        if (!alertEmail.isBlank() && now.isAfter(last.plus(EMAIL_EVERY)) && lastEmail.compareAndSet(last, now)) {
            email.sendLater(alertEmail, "NeverLucky - alerta de pagamento",
                    what + "\n\nVeja os detalhes na página de pedidos (Conta > Pedidos) e no log do Render.");
        }
    }
}
