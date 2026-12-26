package com.neverlucky.login.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import java.util.Date;
import java.util.function.Function;

@Component
public class JwtUtil {

    @Value("${app.jwt.secret:}")
    private String jwtSecret;

    private SecretKey secretKey;

    private static final long JWT_EXPIRATION = 1000L * 60 * 60 * 24; // 24h

    @PostConstruct
    public void init() {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException(
                "JWT_SECRET environment variable is required but not set. " +
                "Generate a strong secret (e.g. openssl rand -base64 64) and set it in your environment."
            );
        }
        if (jwtSecret.length() < 32) {
            throw new IllegalStateException(
                "JWT_SECRET must be at least 32 characters long."
            );
        }
        this.secretKey = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    /** The claim with the account's User.tokenVersion when the token was issued. */
    static final String VERSION = "tv";

    // Ours have a few hundred bytes. A longer one is refused before the library opens it: the
    // jjwt versions up to 0.13.0 can decompress a crafted token until the memory runs out (CVE-2026-142242).
    static final int MAX_TOKEN_LENGTH = 4096;

    /** A token of an account whose password never changed (User.tokenVersion 0). */
    public String generateToken(String username) {
        return generateToken(username, 0);
    }

    /** A token that works while the account's User.tokenVersion is still `version`. */
    public String generateToken(String username, int version) {
        return Jwts.builder()
                .subject(username)
                .claim(VERSION, version)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + JWT_EXPIRATION))
                .signWith(secretKey)
                .compact();
    }

    /** The User.tokenVersion the token was issued with: 0 for the tokens from before that claim. */
    public int extractTokenVersion(String token) {
        return versionOf(extractAllClaims(token));
    }

    private static int versionOf(Claims claims) {
        Object version = claims.get(VERSION);
        return version instanceof Number number ? number.intValue() : 0;
    }

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        return claimsResolver.apply(extractAllClaims(token));
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(stripBearer(token))
                .getPayload();
    }

    public boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }

    /** Signed by us, not expired, of this account, and issued after its last new password. */
    public boolean validateToken(String token, String username, int version) {
        try {
            Claims claims = extractAllClaims(token); // also refuses a bad signature or an expired token
            return username.equals(claims.getSubject()) && claims.getExpiration().after(new Date())
                    && versionOf(claims) == version;
        } catch (Exception e) {
            return false;
        }
    }

    private String stripBearer(String token) {
        if (token == null) throw new IllegalArgumentException("Token cannot be null");
        String jwt = token.startsWith("Bearer ") ? token.substring(7) : token;
        if (jwt.length() > MAX_TOKEN_LENGTH) throw new IllegalArgumentException("Token too long");
        return jwt;
    }
}
