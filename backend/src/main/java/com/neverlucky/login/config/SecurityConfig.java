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

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtRequestFilter jwtRequestFilter;

    // Comma-separated list of EXACT frontend origins (no wildcards).
    // Example: https://neverluckycardgame.vercel.app,http://localhost:5173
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

        // Use allowedOriginPatterns (not allowedOrigins): unlike a bare "*" it is
        // compatible with allowCredentials=true AND supports wildcards, so Vercel's
        // per-deploy preview URLs are matched without re-listing each one.
        List<String> patterns = new ArrayList<>(Arrays.stream(frontendUrls.split(","))
                .map(String::trim)
                .filter(url -> !url.isEmpty())
                .collect(Collectors.toList()));

        // Always allow this project's Vercel deployments: the production alias
        // (neverluckycardgame.vercel.app) and preview builds
        // (neverluckycardgame-<hash>-<team>.vercel.app).
        String vercelPattern = "https://neverluckycardgame*.vercel.app";
        if (!patterns.contains(vercelPattern)) {
            patterns.add(vercelPattern);
        }

        // The Android app (Capacitor) serves the game from https://localhost inside the phone.
        // Logins travel in the Authorization header, never in cookies, so this opens nothing else.
        if (!patterns.contains("https://localhost")) {
            patterns.add("https://localhost");
        }

        config.setAllowedOriginPatterns(patterns);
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
