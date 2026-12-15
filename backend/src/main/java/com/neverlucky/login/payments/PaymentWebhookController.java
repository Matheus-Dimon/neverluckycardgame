package com.neverlucky.login.payments;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Where the provider sends its notices. Open to the internet; the signature is what counts. */
@RestController
@RequestMapping("/api/payments/webhook")
public class PaymentWebhookController {

    private final WebhookService webhooks;

    public PaymentWebhookController(WebhookService webhooks) {
        this.webhooks = webhooks;
    }

    @PostMapping("/{provider}")
    public ResponseEntity<Void> receive(@PathVariable String provider, @RequestBody(required = false) String body,
                                        HttpServletRequest request) {
        Map<String, String> headers = new HashMap<>();
        for (String name : Collections.list(request.getHeaderNames())) {
            headers.put(name.toLowerCase(Locale.ROOT), request.getHeader(name));
        }
        Map<String, String> query = new HashMap<>();
        request.getParameterMap().forEach((name, values) -> {
            if (values.length > 0) query.put(name, values[0]);
        });
        return switch (webhooks.handle(provider, headers, query, body)) {
            case OK, DUPLICATE, IGNORED -> ResponseEntity.ok().build();
            case NOT_FOUND -> ResponseEntity.notFound().build();
            case INVALID_SIGNATURE -> ResponseEntity.status(401).build();
            case ERROR -> ResponseEntity.internalServerError().build();
        };
    }
}
