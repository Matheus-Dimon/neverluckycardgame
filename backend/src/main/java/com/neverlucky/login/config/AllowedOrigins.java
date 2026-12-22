package com.neverlucky.login.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * The sites the game runs from: one list for the HTTP calls (CORS, SecurityConfig) and for the
 * WebSocket (WebSocketConfig), so a site added to FRONTEND_URLS works in both.
 *
 * Every entry is a whole origin, compared exactly. No patterns: "https://neverluckycardgame*.vercel.app"
 * also took in any Vercel project whose name begins the same way, somebody else's included, and a
 * "*" in FRONTEND_URLS could open the server to every site on Vercel.
 */
final class AllowedOrigins {

    private static final Logger log = LoggerFactory.getLogger(AllowedOrigins.class);

    /** The game on Vercel: the production address and the preview of the master branch (the README's link). */
    static final List<String> SITES = List.of(
            "https://neverluckycardgame.vercel.app",
            "https://neverluckycardgame-git-master-matheus-dimons-projects.vercel.app");
    /** The Android app (Capacitor) serves the game from https://localhost inside the phone. */
    static final String ANDROID = "https://localhost";

    /** scheme://host or scheme://host:port: no "*", no path, no query. */
    private static final Pattern ORIGIN = Pattern.compile("https?://[A-Za-z0-9.-]+(:\\d{1,5})?");

    private AllowedOrigins() {}

    /** The sites above, the Android app and every whole origin in FRONTEND_URLS (comma-separated). */
    static List<String> origins(String frontendUrls) {
        List<String> origins = new ArrayList<>(SITES);
        // Logins travel in the Authorization header, never in cookies, so this opens nothing else
        origins.add(ANDROID);
        for (String entry : frontendUrls == null ? new String[0] : frontendUrls.split(",")) {
            String origin = entry.trim().replaceAll("/+$", "");
            if (origin.isEmpty()) continue;
            if (!ORIGIN.matcher(origin).matches()) {
                log.warn("FRONTEND_URLS: '{}' ignored: only whole addresses such as https://site.example, without * or a path", origin);
                continue;
            }
            if (!origins.contains(origin)) origins.add(origin);
        }
        return List.copyOf(origins);
    }
}
