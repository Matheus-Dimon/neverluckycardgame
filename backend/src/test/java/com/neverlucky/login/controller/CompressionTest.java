package com.neverlucky.login.controller;

import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.GameService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import java.util.zip.GZIPInputStream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The JSON answers go compressed to whoever accepts gzip, from server.compression.min-response-size
 * on; the small ones go as they are. Tomcat does it, so the test goes through a real port.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class CompressionTest {

    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();

    @LocalServerPort private int port;
    @Autowired private GameService games;
    @Autowired private UserRepository users;
    @Autowired private JwtUtil jwt;

    private final HttpClient http = HttpClient.newHttpClient();

    private HttpResponse<byte[]> get(String path, String token, boolean gzip) throws Exception {
        HttpResponse<byte[]> response = send(path, token, gzip);
        assertThat(response.statusCode()).as(path).isEqualTo(200);
        return response;
    }

    private HttpResponse<byte[]> send(String path, String token, boolean gzip) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (gzip) request.header("Accept-Encoding", "gzip");
        return http.send(request.build(), HttpResponse.BodyHandlers.ofByteArray());
    }

    /** The answer without the server's clock, which moves between two readings. */
    private static String withoutClock(String json) {
        return json.replaceAll("\"serverTime\":\\d+", "");
    }

    private static String unzip(byte[] body) throws IOException {
        return new String(new GZIPInputStream(new ByteArrayInputStream(body)).readAllBytes(), StandardCharsets.UTF_8);
    }

    /** The same answer twice, plain and compressed: the second is the first, smaller. */
    private void comesCompressed(String path, String token) throws Exception {
        HttpResponse<byte[]> plain = get(path, token, false);
        HttpResponse<byte[]> packed = get(path, token, true);

        assertThat(plain.headers().firstValue("Content-Encoding")).as("nobody asked for gzip").isEmpty();
        assertThat(packed.headers().firstValue("Content-Encoding")).as(path).hasValue("gzip");
        assertThat(withoutClock(unzip(packed.body()))).isEqualTo(withoutClock(new String(plain.body(), StandardCharsets.UTF_8)));
        assertThat(packed.body().length).isLessThan(plain.body().length);
        System.out.printf("%s: %d bytes, %d with gzip%n", path.replaceAll("\\d+", "{id}"), plain.body().length, packed.body().length);
    }

    @Test
    void theCatalogGoesCompressed() throws Exception {
        comesCompressed("/api/cosmetics/catalog", null);
    }

    @Test
    void aMatchGoesCompressed() throws Exception {
        User ana = user(), bia = user();
        Long game = games.createQueueGame(ana.getId(), bia.getId()).getId();
        for (User player : List.of(ana, bia)) {
            String key = player == ana ? "player1" : "player2";
            games.selectPassiveSkills(game, key, List.of("passive_card_draw", "passive_armor_start", "passive_hp_hero"), player.getId());
            games.selectDeck(game, key, DECK, player.getId());
            games.selectHeroPowers(game, key, List.of("p1_fireblast", "p1_resurrect", "p1_call"), player.getId());
            games.chooseTurn(game, key, player == ana, player.getId());
        }
        comesCompressed("/api/game/" + game, jwt.generateToken(ana.getUsername(), 0));
    }

    @Test
    void aSmallAnswerGoesAsItIs() throws Exception {
        HttpResponse<byte[]> health = get("/health", null, true);
        assertThat(health.body().length).isLessThan(1024);
        assertThat(health.headers().firstValue("Content-Encoding")).isEmpty();

        HttpResponse<byte[]> refused = send("/api/game/active", null, true); // the security's own answer
        assertThat(refused.statusCode()).isEqualTo(403);
        assertThat(refused.headers().firstValue("Content-Encoding")).isEmpty();
    }

    private User user() {
        User user = new User();
        user.setUsername("zip_" + UUID.randomUUID().toString().substring(0, 8));
        user.setPassword("unused");
        return users.save(user);
    }
}
