package com.neverlucky.login.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * Sends e-mails through Resend's HTTP API (resend.com) when RESEND_API_KEY and MAIL_FROM are set.
 * Without them nothing is sent, and the log says only that, never the address or the content: the
 * content can be a password link.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final String apiKey;
    private final String from;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper json = new ObjectMapper();

    public EmailService(@Value("${mail.resend-api-key:}") String apiKey, @Value("${mail.from:}") String from) {
        this.apiKey = apiKey;
        this.from = from;
    }

    public boolean isConfigured() {
        return !apiKey.isBlank() && !from.isBlank();
    }

    /** Sends in the background, so the caller answers at once. */
    public void sendLater(String to, String subject, String text) {
        CompletableFuture.runAsync(() -> send(to, subject, text));
    }

    /** True when the provider accepted it. Never throws: a failed e-mail must not reveal anything. */
    public boolean send(String to, String subject, String text) {
        if (!isConfigured()) {
            log.info("E-mail \"{}\" not sent: no provider configured (RESEND_API_KEY, MAIL_FROM)", subject);
            return false;
        }
        try {
            String body = json.writeValueAsString(Map.of("from", from, "to", to, "subject", subject, "text", text));
            HttpRequest request = HttpRequest.newBuilder(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            int status = http.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
            if (status / 100 != 2) log.warn("E-mail \"{}\" refused by the provider: HTTP {}", subject, status);
            return status / 100 == 2;
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            log.warn("E-mail \"{}\" not sent: {}", subject, e.getClass().getSimpleName());
            return false;
        }
    }
}
