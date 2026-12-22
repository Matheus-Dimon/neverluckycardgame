package com.neverlucky.login.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    // The largest state the game can produce is ~20 KB (see WebSocketLimitsTest), so a client
    // must fall 6+ updates behind before it is cut. The frontend then reconnects and its state
    // polling catches up, instead of one slow session holding up to 512 KB (Spring's default).
    static final int SEND_BUFFER_BYTES = 128 * 1024;
    // Same values as Spring's defaults, pinned because the memory budget relies on them.
    static final int MESSAGE_BYTES = 64 * 1024;
    static final int SEND_TIME_MS  = 10_000;

    private final WebSocketAuthInterceptor authInterceptor;
    private final OpenSockets openSockets;
    /** The same sites as the HTTP calls (SecurityConfig), exact: the game on Vercel, the Android app and FRONTEND_URLS. */
    private final String frontendUrls;

    public WebSocketConfig(WebSocketAuthInterceptor authInterceptor, OpenSockets openSockets,
                           @Value("${FRONTEND_URLS:http://localhost:3000,http://localhost:5173}") String frontendUrls) {
        this.authInterceptor = authInterceptor;
        this.openSockets = openSockets;
        this.frontendUrls = frontendUrls;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic", "/queue");
        config.setApplicationDestinationPrefixes("/app");
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOrigins(AllowedOrigins.origins(frontendUrls).toArray(String[]::new))
                .withSockJS();
    }

    @Override
    public void configureWebSocketTransport(WebSocketTransportRegistration registration) {
        registration.setMessageSizeLimit(MESSAGE_BYTES)
                .setSendBufferSizeLimit(SEND_BUFFER_BYTES)
                .setSendTimeLimit(SEND_TIME_MS)
                .addDecoratorFactory(openSockets); // to close the sockets of a password that changed
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(authInterceptor);
    }
}
