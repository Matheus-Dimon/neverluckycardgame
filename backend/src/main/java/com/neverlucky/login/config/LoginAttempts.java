package com.neverlucky.login.config;

import com.neverlucky.login.service.PasswordChanged;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Clock;
import java.util.Locale;

/**
 * Wrong passwords per account (the username whatever the capitals), besides the limit per address
 * of RateLimitFilter: a password cannot be guessed slowly from many addresses, and nobody can easily
 * lock somebody else out.
 *
 * - From one address, PER_ADDRESS failures close that account to that address for WINDOW_SECONDS.
 *   Whoever keeps trying a stranger's name only locks themselves out.
 * - From all addresses together, PER_ACCOUNT failures close it to everyone for WINDOW_SECONDS. As
 *   each address stops at PER_ADDRESS, that takes six addresses or more within the window.
 * - A login that succeeds clears the account and that address; a new password (PasswordResetService)
 *   clears every count of the account, so its owner gets in at once.
 *
 * In memory with a ceiling of keys (WindowCounter): a restart starts every count over.
 */
@Component
public class LoginAttempts {

    static final long WINDOW_SECONDS = 15 * 60;
    static final int PER_ADDRESS = 5;
    static final int PER_ACCOUNT = 30;
    static final int MAX_KEYS = 10_000;

    private final WindowCounter byAddress = new WindowCounter(WINDOW_SECONDS, MAX_KEYS);
    private final WindowCounter byAccount = new WindowCounter(WINDOW_SECONDS, MAX_KEYS);
    private final Clock clock;

    public LoginAttempts(Clock clock) {
        this.clock = clock;
    }

    /** Seconds until this account may be tried again from this address; 0 if it may now. */
    public long secondsBlocked(String username, String address) {
        long now = now();
        String account = account(username), pair = account + "|" + address;
        long wait = 0;
        if (byAddress.count(pair, now) >= PER_ADDRESS) wait = byAddress.secondsLeft(pair, now);
        if (byAccount.count(account, now) >= PER_ACCOUNT) wait = Math.max(wait, byAccount.secondsLeft(account, now));
        return wait;
    }

    public void failed(String username, String address) {
        long now = now();
        String account = account(username);
        byAddress.add(account + "|" + address, now);
        byAccount.add(account, now);
    }

    public void succeeded(String username, String address) {
        String account = account(username);
        byAddress.forget(account + "|" + address);
        byAccount.forget(account);
    }

    /** After the new password is saved: the owner gets in at once. */
    @TransactionalEventListener(fallbackExecution = true)
    public void passwordChanged(PasswordChanged event) {
        forget(event.username());
    }

    /** The account has a new password: what was tried against the old one no longer counts. */
    public void forget(String username) {
        String account = account(username);
        byAccount.forget(account);
        byAddress.forgetStartingWith(account + "|");
    }

    int trackedKeys() {
        return byAddress.size() + byAccount.size();
    }

    private static String account(String username) {
        return username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
    }

    private long now() {
        return clock.instant().getEpochSecond();
    }
}
