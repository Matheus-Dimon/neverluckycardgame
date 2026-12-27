package com.neverlucky.login.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtRequestFilter jwtRequestFilter;

    // Sites besides the game's own (AllowedOrigins), comma-separated, each one whole: an entry with
    // "*" or a path is ignored. Example: https://outro-site.example,http://localhost:5173
    @Value("${FRONTEND_URLS:http://localhost:3000,http://localhost:5173}")
    private String frontendUrls;

    public SecurityConfig(JwtRequestFilter jwtRequestFilter) {
        this.jwtRequestFilter = jwtRequestFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/health").permitAll()
                .requestMatchers("/api/auth/**").permitAll()
                // Product events come before login too (tutorial, signup); see AnalyticsService
                .requestMatchers(HttpMethod.POST, "/api/analytics/events").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/cosmetics/catalog", "/api/shop/products", "/api/shop/founders",
                        "/api/supporter/credits").permitAll()
                // The portal's news and poll, read before any login (the vote needs one: PortalController)
                .requestMatchers(HttpMethod.GET, "/api/portal/news", "/api/portal/poll").permitAll()
                // Payment notices: open, because the provider has no login; the signature is checked inside
                .requestMatchers(HttpMethod.POST, "/api/payments/webhook/**").permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                // SockJS handshake and WebSocket upgrade paths — JWT is validated
                // in the STOMP CONNECT frame by WebSocketAuthInterceptor
                .requestMatchers("/ws/**").permitAll()
                // Only expose /actuator/health publicly; block everything else
                .requestMatchers("/actuator/health").permitAll()
                .requestMatchers("/actuator/**").denyAll()
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        // Exact origins, no patterns (AllowedOrigins): the same list as the WebSocket's, the game's
        // addresses on Vercel, the Android app and FRONTEND_URLS. A Vercel preview of one deploy (the
        // address with a hash in it) is not on it: the master branch's preview is.
        config.setAllowedOrigins(AllowedOrigins.origins(frontendUrls));
        config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
