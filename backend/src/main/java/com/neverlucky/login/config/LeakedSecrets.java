package com.neverlucky.login.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Set;

/**
 * Secrets that were once committed to this repository, which is public: anyone reads them in its
 * history, and taking them out of the files changed nothing. Only their SHA-256 is kept here.
 *
 * If the server runs with one of them, every start says which one in the log (never the value) and
 * the shop sells nothing (PaymentGateway): real money waits for new credentials in Render. How to
 * change them: docs/OPERACAO.md, "Segredos que já estiveram no Git". The log line goes away once
 * they are new, which is also how to check that the change took.
 */
@Component
public class LeakedSecrets {

    private static final Logger log = LoggerFactory.getLogger(LeakedSecrets.class);

    /** The password of the Render database's first user. */
    static final Set<String> DATABASE_PASSWORDS = Set.of(
            "80e28ea2542cc4714f3e24e670dd18f8660e8411de7f2c90d78377113bb028fc");
    /** Every JWT_SECRET that was in render.yaml or application.properties. */
    static final Set<String> JWT_SECRETS = Set.of(
            "4264c499ad1cb47e9aacc65d429761ae04d6e63ef20a6260c46f5fdf3dd36707",
            "2c0923653d5a4f039b9e01680931cd40485af81b545173854d9b5569cbbb876f",
            "803e718a9552a4a0e10c26384f6286b9c5dd4628bb1e34fad31cc8863e857a56",
            "e5060a7f1a96c92aef51c9efab079bc54667e6ed41805a9100d49cc5f8486be0");

    private final List<String> inUse;

    @Autowired
    public LeakedSecrets(Environment env) {
        this(env, DATABASE_PASSWORDS, JWT_SECRETS);
    }

    LeakedSecrets(Environment env, Set<String> databasePasswords, Set<String> jwtSecrets) {
        String url = property(env, "spring.datasource.url");
        List<String> found = new ArrayList<>();
        // The password comes apart (DATABASE_URL, RenderDatabaseUrlProcessor) or inside the JDBC URL (SPRING_DATASOURCE_URL)
        if (isOneOf(databasePasswords, property(env, "spring.datasource.password")) || isOneOf(databasePasswords, passwordIn(url))) {
            found.add("The database password");
        }
        if (isOneOf(jwtSecrets, property(env, "app.jwt.secret"))) found.add("JWT_SECRET");
        this.inUse = List.copyOf(found);

        for (String secret : inUse) {
            log.error("{} is a value that was once committed to the public repository: change it in Render "
                    + "(docs/OPERACAO.md, \"Segredos que já estiveram no Git\"). Until then the shop sells nothing.", secret);
        }
        String host = hostIn(url);
        if (host != null && host.endsWith(".render.com")) {
            log.warn("The database is reached at its external address ({}), open to the whole internet unless Render's "
                    + "Networking limits it. Without SPRING_DATASOURCE_URL the server uses DATABASE_URL, the internal one", host);
        }
    }

    /** Whether the server runs with a secret anyone can read in the repository's history. */
    public boolean anyInUse() {
        return !inUse.isEmpty();
    }

    /** Which ones, by name: never their values. */
    public List<String> inUse() {
        return inUse;
    }

    /** A property, or null when it is missing or names a variable that is not set (prod without SPRING_DATASOURCE_URL). */
    private static String property(Environment env, String name) {
        try {
            return env.getProperty(name);
        } catch (IllegalArgumentException unresolved) {
            return null;
        }
    }

    private static boolean isOneOf(Set<String> hashes, String value) {
        return value != null && !value.isEmpty() && hashes.contains(sha256(value));
    }

    static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e); // every JVM has SHA-256
        }
    }

    /** The password= of a JDBC URL (jdbc:postgresql://host/db?user=x&password=y), or null. */
    static String passwordIn(String url) {
        if (url == null || url.indexOf('?') < 0) return null;
        for (String pair : url.substring(url.indexOf('?') + 1).split("&")) {
            int equals = pair.indexOf('=');
            if (equals > 0 && pair.substring(0, equals).equalsIgnoreCase("password")) {
                try {
                    return URLDecoder.decode(pair.substring(equals + 1), StandardCharsets.UTF_8);
                } catch (IllegalArgumentException badlyEncoded) {
                    return pair.substring(equals + 1);
                }
            }
        }
        return null;
    }

    /** The host of a JDBC URL (jdbc:postgresql://host:5432/db), or null. */
    static String hostIn(String url) {
        if (url == null) return null;
        int start = url.indexOf("://");
        if (start < 0) return null;
        String rest = url.substring(start + 3);
        int end = 0;
        while (end < rest.length() && ":/?;".indexOf(rest.charAt(end)) < 0) end++;
        return end == 0 ? null : rest.substring(0, end).toLowerCase();
    }
}
