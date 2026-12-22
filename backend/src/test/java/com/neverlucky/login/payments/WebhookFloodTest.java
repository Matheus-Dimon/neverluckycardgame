package com.neverlucky.login.payments;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.MutableClock;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.EmailService;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * Anyone can send notices to the webhook. The forged ones are refused, and a flood of them writes a
 * row and raises an alert once in a while, not once each; a real notice still goes through.
 */
@SpringBootTest(properties = {
        "payments.provider=fake",
        "shop.purchases-enabled=true",
        "payments.alert-email=owner@mail.com",
})
class WebhookFloodTest {

    @TestConfiguration
    static class TestClock {
        @Bean
        @Primary
        MutableClock testClock() {
            return new MutableClock();
        }
    }

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private JwtUtil jwt;
    @Autowired private PaymentGateway gateway;
    @Autowired private ShopOrderRepository orders;
    @Autowired private PaymentEventRepository events;
    @Autowired private ObjectMapper json;
    @Autowired private MutableClock clock;
    @MockitoSpyBean private PaymentAlerts alerts;
    @MockitoBean private EmailService email;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    private int webhook(String body, String signature) throws Exception {
        var request = post("/api/payments/webhook/fake").header("CF-Connecting-IP", "10.5.0." + (int) (Math.random() * 250))
                .contentType(MediaType.APPLICATION_JSON).content(body);
        if (signature != null) request.header(FakePixProvider.SIGNATURE_HEADER, signature);
        return http.perform(request).andReturn().getResponse().getStatus();
    }

    private int forged() throws Exception {
        String body = "{\"eventId\":\"" + UUID.randomUUID() + "\",\"paymentId\":\"nothing\"}";
        return webhook(body, "00".repeat(32));
    }

    private long invalidRows() {
        return events.findByOutcomeInOrderByCreatedAtDesc(List.of(PaymentEvent.Outcome.INVALID_SIGNATURE),
                PageRequest.of(0, 1000)).size();
    }

    @Test
    void aFloodOfForgedNoticesWritesOneRowAndOneAlertEachTenMinutes() throws Exception {
        clock.advance(Duration.ofMinutes(10)); // a fresh window, whatever the other test sent
        long before = invalidRows();
        for (int i = 0; i < 30; i++) assertThat(forged()).isEqualTo(401);

        assertThat(invalidRows() - before).isEqualTo(1);
        verify(alerts, times(1)).raise(anyString());

        clock.advance(Duration.ofMinutes(10));
        assertThat(forged()).isEqualTo(401);
        assertThat(invalidRows() - before).isEqualTo(2);
        ArgumentCaptor<String> said = ArgumentCaptor.forClass(String.class);
        verify(alerts, times(2)).raise(said.capture());
        assertThat(said.getValue()).as("the ones not written are counted").contains("29 more");
    }

    @Test
    void aRealNoticeGoesThroughTheFlood() throws Exception {
        User player = new User();
        player.setUsername("flood" + UUID.randomUUID().toString().substring(0, 8));
        player.setPassword("senha-forte-1");
        users.register(player);
        long id = json.readTree(http.perform(post("/api/shop/orders")
                        .header("Authorization", "Bearer " + jwt.generateToken(player.getUsername()))
                        .header("CF-Connecting-IP", "10.6.0.1").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"frame_obsidiana\",\"currency\":\"BRL\",\"idempotencyKey\":\""
                                + UUID.randomUUID() + "\",\"email\":\"buyer@mail.com\"}"))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();
        ShopOrder order = orders.findById(id).orElseThrow();
        FakePixProvider bank = (FakePixProvider) gateway.provider();
        bank.settle(order.getProviderRef(), PixProvider.Status.PAID);

        for (int i = 0; i < 20; i++) forged();
        Map.Entry<String, String> notice = bank.notice("evt-" + UUID.randomUUID(), order.getProviderRef());
        assertThat(webhook(notice.getKey(), notice.getValue())).isEqualTo(200);

        assertThat(orders.findById(id).orElseThrow().getStatus()).isEqualTo(ShopOrder.Status.PAID);
    }
}
