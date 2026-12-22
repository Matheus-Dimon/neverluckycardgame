package com.neverlucky.login.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The browser's question before a login from another site (the CORS preflight), through a real server:
 * the game's addresses get a yes, a Vercel project that only begins with the same name gets a no.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class CorsOriginsTest {

    @LocalServerPort private int port;

    private final HttpClient http = HttpClient.newHttpClient();

    /** The Access-Control-Allow-Origin the server gives this site for a login, or null. */
    private String allowed(String origin) throws Exception {
        HttpRequest preflight = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/login"))
                .method("OPTIONS", HttpRequest.BodyPublishers.noBody())
                .header("Origin", origin)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "content-type")
                .build();
        HttpResponse<String> answer = http.send(preflight, HttpResponse.BodyHandlers.ofString());
        return answer.headers().firstValue("Access-Control-Allow-Origin").orElse(null);
    }

    @Test
    void theGamesSitesMayCall() throws Exception {
        for (String site : new String[] {
                "https://neverluckycardgame.vercel.app",
                "https://neverluckycardgame-git-master-matheus-dimons-projects.vercel.app",
                "https://localhost"}) {
            assertThat(allowed(site)).as(site).isEqualTo(site);
        }
    }

    @Test
    void aSiteThatOnlyLooksLikeTheGameMayNot() throws Exception {
        // Anybody can make a Vercel project called neverluckycardgame-something
        assertThat(allowed("https://neverluckycardgame-evil.vercel.app")).isNull();
        assertThat(allowed("https://neverluckycardgame2.vercel.app")).isNull();
        // The preview of one deploy is no longer let in: the master branch's preview is
        assertThat(allowed("https://neverluckycardgame-abc123xyz-matheus-dimons-projects.vercel.app")).isNull();
        assertThat(allowed("https://evil.example")).isNull();
    }
}
