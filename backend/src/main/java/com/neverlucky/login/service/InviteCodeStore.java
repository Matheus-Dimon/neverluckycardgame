package com.neverlucky.login.service;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory invite codes (code → gameId): single-use and valid for {@link #TTL}.
 * Expired codes are dropped whenever a new one is stored, so the map never holds
 * more than the codes created in the last TTL.
 */
@Component
public class InviteCodeStore {

    static final Duration TTL = Duration.ofMinutes(10);

    private record Invite(Long gameId, Instant expiresAt) {
        boolean expiredAt(Instant now) { return !now.isBefore(expiresAt); }
    }

    private final ConcurrentHashMap<String, Invite> invites = new ConcurrentHashMap<>();
    private final Clock clock;

    public InviteCodeStore(Clock clock) {
        this.clock = clock;
    }

    public void put(String code, Long gameId) {
        Instant now = clock.instant();
        invites.values().removeIf(invite -> invite.expiredAt(now));
        invites.put(code, new Invite(gameId, now.plus(TTL)));
    }

    /** Consume a code. Returns null when it never existed, was already used or has expired. */
    public Long take(String code) {
        Invite invite = invites.remove(code);
        return invite == null || invite.expiredAt(clock.instant()) ? null : invite.gameId();
    }

    int size() {
        return invites.size();
    }
}
