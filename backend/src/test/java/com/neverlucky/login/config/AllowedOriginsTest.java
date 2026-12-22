package com.neverlucky.login.config;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The sites that may call the server: whole addresses only, so no pattern lets in somebody else's site. */
class AllowedOriginsTest {

    @Test
    void theGamesOwnAddressesAreAlwaysThere() {
        assertThat(AllowedOrigins.origins(null)).containsExactly(
                "https://neverluckycardgame.vercel.app",
                "https://neverluckycardgame-git-master-matheus-dimons-projects.vercel.app",
                "https://localhost");
        assertThat(AllowedOrigins.origins("")).hasSize(3);
    }

    @Test
    void frontendUrlsAddsWholeAddressesAndNothingWithAStar() {
        assertThat(AllowedOrigins.origins(" https://outro.example/ ,http://localhost:5173,https://*.vercel.app,*,"
                + "https://neverluckycardgame*.vercel.app,https://site.example/caminho,https://neverluckycardgame.vercel.app"))
                .containsExactly(
                        "https://neverluckycardgame.vercel.app",
                        "https://neverluckycardgame-git-master-matheus-dimons-projects.vercel.app",
                        "https://localhost",
                        "https://outro.example",
                        "http://localhost:5173");
    }

    @Test
    void noEntryIsAPattern() {
        assertThat(AllowedOrigins.origins("https://*.vercel.app,https://a*b.example"))
                .noneMatch(origin -> origin.contains("*"));
    }
}
