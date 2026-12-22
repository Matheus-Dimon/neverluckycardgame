package com.neverlucky.login.config;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * The sites the game runs from: one list for the HTTP calls (CORS, SecurityConfig) and for the
 * WebSocket (WebSocketConfig), so a site added to FRONTEND_URLS works in both.
 */
final class AllowedOrigins {

    /** This project's Vercel deployments: the production alias and the preview builds. */
    static final String VERCEL = "https://neverluckycardgame*.vercel.app";
    /** The Android app (Capacitor) serves the game from https://localhost inside the phone. */
    static final String ANDROID = "https://localhost";

    private AllowedOrigins() {}

    /** FRONTEND_URLS (comma-separated, patterns allowed) plus the two above. */
    static List<String> patterns(String frontendUrls) {
        List<String> patterns = new ArrayList<>(Arrays.stream(frontendUrls == null ? new String[0] : frontendUrls.split(","))
                .map(String::trim)
                .filter(url -> !url.isEmpty())
                .toList());
        if (!patterns.contains(VERCEL)) patterns.add(VERCEL);
        // Logins travel in the Authorization header, never in cookies, so this opens nothing else
        if (!patterns.contains(ANDROID)) patterns.add(ANDROID);
        return patterns;
    }
}
