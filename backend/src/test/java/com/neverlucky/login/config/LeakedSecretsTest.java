package com.neverlucky.login.config;

import com.neverlucky.login.payments.PaymentGateway;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A server with a secret from the repository's history says so and sells nothing. The values here are
 * made up: the real ones are only hashes in LeakedSecrets, and never come back into the code.
 */
class LeakedSecretsTest {

    private static final String OLD_DATABASE = "senhaDoBancoQueVazou0123456789AB";
    private static final String OLD_JWT = "segredo-jwt-que-vazou-no-historico-do-git";
    private static final Set<String> DATABASE = Set.of(LeakedSecrets.sha256(OLD_DATABASE));
    private static final Set<String> JWT = Set.of(LeakedSecrets.sha256(OLD_JWT));

    private static LeakedSecrets check(MockEnvironment env) {
        return new LeakedSecrets(env, DATABASE, JWT);
    }

    @Test
    void newSecretsPass() {
        MockEnvironment env = new MockEnvironment()
                .withProperty("spring.datasource.url", "jdbc:postgresql://dpg-abc-a/neverlucky?sslmode=require")
                .withProperty("spring.datasource.password", "uma-senha-nova-gerada-pelo-render")
                .withProperty("app.jwt.secret", "um-segredo-novo-com-mais-de-32-caracteres");

        assertThat(check(env).anyInUse()).isFalse();
        assertThat(check(new MockEnvironment()).anyInUse()).isFalse();
    }

    @Test
    void theOldDatabasePasswordIsFoundWhereverItComesFrom() {
        // From DATABASE_URL (RenderDatabaseUrlProcessor puts it apart)
        MockEnvironment apart = new MockEnvironment().withProperty("spring.datasource.password", OLD_DATABASE);
        assertThat(check(apart).inUse()).containsExactly("The database password");

        // Inside SPRING_DATASOURCE_URL, as the old instructions said to paste it
        MockEnvironment inside = new MockEnvironment().withProperty("spring.datasource.url",
                "jdbc:postgresql://dpg-abc-a.oregon-postgres.render.com:5432/neverlucky?user=neverlucky_user&password=" + OLD_DATABASE + "&sslmode=require");
        assertThat(check(inside).inUse()).containsExactly("The database password");
    }

    @Test
    void theOldJwtSecretIsFound() {
        MockEnvironment env = new MockEnvironment().withProperty("app.jwt.secret", OLD_JWT);

        assertThat(check(env).inUse()).containsExactly("JWT_SECRET");
    }

    @Test
    void aVariableThatIsNotSetIsNotAnError() {
        // prod without SPRING_DATASOURCE_URL nor DATABASE_URL: the datasource fails later, with its own message
        MockEnvironment env = new MockEnvironment().withProperty("spring.datasource.url", "${SPRING_DATASOURCE_URL}");

        assertThat(check(env).anyInUse()).isFalse();
    }

    @Test
    void theJdbcUrlIsReadApart() {
        assertThat(LeakedSecrets.passwordIn("jdbc:postgresql://h/db?user=u&password=a%2Bb&sslmode=require")).isEqualTo("a+b");
        assertThat(LeakedSecrets.passwordIn("jdbc:postgresql://h/db?PASSWORD=x")).isEqualTo("x");
        assertThat(LeakedSecrets.passwordIn("jdbc:postgresql://h/db")).isNull();
        assertThat(LeakedSecrets.hostIn("jdbc:postgresql://dpg-abc-a.oregon-postgres.render.com:5432/db?x=y"))
                .isEqualTo("dpg-abc-a.oregon-postgres.render.com");
        assertThat(LeakedSecrets.hostIn("jdbc:postgresql://dpg-abc-a/db")).isEqualTo("dpg-abc-a");
        assertThat(LeakedSecrets.hostIn("jdbc:h2:mem:neverlucky")).isNull();
    }

    @Test
    void theShopSellsNothingWhileOneIsInUse() {
        LeakedSecrets leaked = check(new MockEnvironment().withProperty("app.jwt.secret", OLD_JWT));
        LeakedSecrets clean = check(new MockEnvironment());

        assertThat(new PaymentGateway("fake", "", "", "", "s", true, leaked).canSell()).isFalse();
        assertThat(new PaymentGateway("fake", "", "", "", "s", true, clean).canSell()).isTrue();
    }

    @Test
    void theRealListsHoldOnlyHashesAndNotTheDefaultsTheTestsUse() {
        Set<String> all = new java.util.HashSet<>(LeakedSecrets.DATABASE_PASSWORDS);
        all.addAll(LeakedSecrets.JWT_SECRETS);

        assertThat(all).allMatch(hash -> hash.matches("[0-9a-f]{64}"));
        // The development default and the CI's are public on purpose and never reach production
        // (prod has no default for JWT_SECRET): they must not close the shop of a test or of a local run
        assertThat(all).doesNotContain(LeakedSecrets.sha256("dev-only-secret-32-chars-minimum-xxxxxxxxxxx"),
                LeakedSecrets.sha256("ci-only-secret-32-chars-minimum-xxxxx"), LeakedSecrets.sha256(""));
    }
}
