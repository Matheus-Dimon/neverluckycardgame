package com.neverlucky.login.service;

import com.neverlucky.login.model.PasswordResetToken;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.PasswordResetTokenRepository;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;

/**
 * "Forgot my password": a link with a random token goes to the account's e-mail. The token works
 * once, for RESET_LINK_LIFETIME, and only its SHA-256 is stored. Asking never says whether the
 * e-mail belongs to an account.
 */
@Service
public class PasswordResetService {

    static final Duration RESET_LINK_LIFETIME = Duration.ofMinutes(30);

    private final UserRepository users;
    private final PasswordResetTokenRepository tokens;
    private final EmailService email;
    private final Clock clock;
    private final String frontendUrl;
    /** PasswordChanged: the open WebSockets close (OpenSockets) and the wrong attempts are forgotten (LoginAttempts). */
    private final ApplicationEventPublisher events;
    private final SecureRandom random = new SecureRandom();
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public PasswordResetService(UserRepository users, PasswordResetTokenRepository tokens, EmailService email,
                                Clock clock, @Value("${frontend.url}") String frontendUrl,
                                ApplicationEventPublisher events) {
        this.users = users;
        this.tokens = tokens;
        this.email = email;
        this.clock = clock;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        this.events = events;
    }

    /** Sends the link if the e-mail has an account. Says nothing either way. */
    @Transactional
    public void requestReset(String address) {
        String normalized = AccountService.normalizeEmail(address);
        if (normalized == null) return;
        User user = users.findByEmail(normalized);
        if (user == null || user.isDeleted()) return;

        tokens.deleteByUserId(user.getId()); // an older link stops working
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        PasswordResetToken saved = new PasswordResetToken();
        saved.setUserId(user.getId());
        saved.setTokenHash(hash(token));
        saved.setCreatedAt(clock.instant());
        saved.setExpiresAt(clock.instant().plus(RESET_LINK_LIFETIME));
        tokens.save(saved);

        String link = frontendUrl + "/reset-password?token=" + token;
        // Not waited for: how long the answer takes must not tell whether the account exists
        email.sendLater(normalized, "NeverLucky: nova senha / new password",
                "Para escolher uma nova senha para " + user.getUsername() + ", abra este link em até 30 minutos:\n"
                + link + "\n\nSe não foi você quem pediu, ignore este e-mail: a senha continua a mesma.\n\n"
                + "To choose a new password for " + user.getUsername() + ", open this link within 30 minutes:\n"
                + link + "\n\nIf you did not ask for it, ignore this e-mail: the password stays the same.\n");
    }

    /** Changes the password if the token is valid, unused and not expired; then it stops working. */
    @Transactional
    public void reset(String token, String newPassword) {
        if (token == null || token.isBlank()) throw new IllegalArgumentException("Invalid or expired link");
        PasswordResetToken saved = tokens.findByTokenHash(hash(token))
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired link"));
        if (saved.getUsedAt() != null || !clock.instant().isBefore(saved.getExpiresAt())) {
            throw new IllegalArgumentException("Invalid or expired link");
        }
        User user = users.findById(saved.getUserId())
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired link"));

        user.setPassword(encoder.encode(newPassword));
        users.save(user);
        users.endSessions(user.getId()); // the sessions opened with the old password stop working
        saved.setUsedAt(clock.instant());
        tokens.save(saved);
        events.publishEvent(new PasswordChanged(user.getId(), user.getUsername()));
    }

    static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
