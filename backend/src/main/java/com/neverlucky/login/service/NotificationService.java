package com.neverlucky.login.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class NotificationService {

    // Field injection with @Autowired avoids the bean-ordering issue that
    // arises when SimpMessagingTemplate is constructor-injected before
    // @EnableWebSocketMessageBroker has fully initialized the broker.
    @Autowired
    private SimpMessagingTemplate template;

    public void notifyUser(String username, String type, Object payload) {
        if (template == null) return;
        template.convertAndSendToUser(
                username,
                "/queue/notifications",
                Map.of("type", type, "payload", payload));
    }
}
