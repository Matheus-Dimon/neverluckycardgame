package com.neverlucky.login.payments;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.Map;
import java.util.UUID;

/**
 * A notice from the provider: signature checked, kept once by its key, and then the payment is
 * asked to the provider itself; that answer, not the notice, moves the order.
 */
@Service
public class WebhookService {

    public enum Result { OK, DUPLICATE, IGNORED, NOT_FOUND, INVALID_SIGNATURE, ERROR }

    private final PaymentGateway gateway;
    private final ShopOrderRepository orders;
    private final PaymentEventRepository events;
    private final OrderService orderService;
    private final PaymentAlerts alerts;
    private final Clock clock;

    public WebhookService(PaymentGateway gateway, ShopOrderRepository orders, PaymentEventRepository events,
                          OrderService orderService, PaymentAlerts alerts, Clock clock) {
        this.gateway = gateway;
        this.orders = orders;
        this.events = events;
        this.orderService = orderService;
        this.alerts = alerts;
        this.clock = clock;
    }

    public Result handle(String providerName, Map<String, String> headers, Map<String, String> query, String body) {
        PixProvider provider = gateway.provider();
        if (provider == null || !provider.name().equals(providerName)) return Result.NOT_FOUND;

        PixProvider.Notice notice;
        try {
            notice = provider.parseWebhook(headers, query, body);
        } catch (PixProvider.InvalidSignatureException e) {
            record(provider, "invalid:" + UUID.randomUUID(), null, PaymentEvent.Outcome.INVALID_SIGNATURE);
            alerts.raise("notice with an invalid signature from " + providerName + " (" + e.getMessage() + ")");
            return Result.INVALID_SIGNATURE;
        }
        if (notice == null) return Result.IGNORED;
        if (events.existsByEventKey(notice.eventKey())) return Result.DUPLICATE;

        ShopOrder order = orders.findByProviderAndProviderRef(provider.name(), notice.providerRef()).orElse(null);
        if (order == null) {
            record(provider, notice.eventKey(), null, PaymentEvent.Outcome.UNKNOWN_ORDER);
            return Result.IGNORED; // not one of ours: answering 2xx stops the retries
        }
        try {
            orderService.check(order.getId(), "notice " + notice.eventKey());
        } catch (RuntimeException e) {
            // Recorded under another key: the provider sends it again and it is tried again
            record(provider, "error:" + UUID.randomUUID(), order.getId(), PaymentEvent.Outcome.ERROR);
            alerts.raise("could not apply a notice to order " + order.reference() + ": " + e.getClass().getSimpleName());
            return Result.ERROR;
        }
        return record(provider, notice.eventKey(), order.getId(), PaymentEvent.Outcome.APPLIED) ? Result.OK : Result.DUPLICATE;
    }

    /** False when another delivery of the same notice was recorded first. */
    private boolean record(PixProvider provider, String key, Long orderId, PaymentEvent.Outcome outcome) {
        PaymentEvent event = new PaymentEvent();
        event.setProvider(provider.name());
        event.setEventKey(key.length() > 120 ? key.substring(0, 120) : key);
        event.setOrderId(orderId);
        event.setOutcome(outcome);
        event.setCreatedAt(clock.instant());
        try {
            events.saveAndFlush(event);
            return true;
        } catch (DataIntegrityViolationException duplicate) {
            return false;
        }
    }
}
