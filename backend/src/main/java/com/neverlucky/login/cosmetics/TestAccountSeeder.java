package com.neverlucky.login.cosmetics;

import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * The owner's test account: it owns every cosmetic, to see them all in play. It is not an admin
 * (AdminAccess): its name is known to everyone, so only ADMIN_USERNAMES gives the power to give items.
 *
 * It is made where ADMIN_TEST_PASSWORD is set (never in the code: the repository is public), with
 * MIN_PASSWORD characters or more: the name is public, so the password is all that guards it. On each
 * start the account is made if missing, its password is set to that value, and it receives every item
 * of the catalog, the new ones included. Nobody else can sign up with its name (AuthController).
 * Without the variable, or with one too short (ignored, with an error in the log), an account already
 * registered under that name still receives every item, its password untouched.
 */
@Component
public class TestAccountSeeder implements ApplicationRunner {

    /** The shortest ADMIN_TEST_PASSWORD taken. openssl rand -base64 24 gives 32 characters. */
    public static final int MIN_PASSWORD = 20;

    private static final Logger log = LoggerFactory.getLogger(TestAccountSeeder.class);
    private static final String REASON = "conta de teste do dono: todos os itens";

    private final UserRepository users;
    private final CosmeticCatalog catalog;
    private final CosmeticService cosmetics;
    private final String username;
    private final String password;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public TestAccountSeeder(UserRepository users, CosmeticCatalog catalog, CosmeticService cosmetics,
                             @Value("${admin.test-account.username:admin}") String username,
                             @Value("${admin.test-account.password:}") String password) {
        this.users = users;
        this.catalog = catalog;
        this.cosmetics = cosmetics;
        this.username = username == null ? "" : username.trim();
        this.password = password == null ? "" : password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (username.isEmpty()) return;
        if (password.isEmpty()) {
            unlockExisting();
            return;
        }
        if (password.length() < MIN_PASSWORD) {
            // The value never goes to the log: only how long it is
            log.error("ADMIN_TEST_PASSWORD has {} characters, fewer than {}: ignored. The test account '{}' keeps the "
                    + "password it has; set a longer one in Render (openssl rand -base64 24)", password.length(), MIN_PASSWORD, username);
            unlockExisting();
            return;
        }
        try {
            User account = users.findByUsername(username);
            if (account == null) {
                account = new User();
                account.setUsername(username);
            }
            if (account.getPassword() == null || !encoder.matches(password, account.getPassword()))
                account.setPassword(encoder.encode(password));
            account.setBot(false);
            account.setDeletedAt(null);
            account = users.save(account);
            grantAll(account);
        } catch (RuntimeException e) {
            // The game must start even if this fails
            log.warn("Test account '{}' could not be prepared: {}", username, e.toString());
        }
    }

    /**
     * Without a usable ADMIN_TEST_PASSWORD: the owner registered the account in the game himself. It
     * keeps its password, and it receives every item of the catalog.
     */
    private void unlockExisting() {
        try {
            User account = users.findByUsername(username);
            if (account == null || account.isDeleted()) return;
            grantAll(account);
        } catch (RuntimeException e) {
            log.warn("Test account '{}' could not receive the items: {}", username, e.toString());
        }
    }

    private void grantAll(User account) {
        int given = 0;
        for (CosmeticItem item : catalog.all())
            if (item.active() && cosmetics.grant(account.getId(), item.id(), CosmeticService.Cause.admin(account.getId(), REASON)))
                given++;
        log.info("Test account '{}' ready: {} new item(s), {} in the catalog", username, given, catalog.all().size());
    }
}
