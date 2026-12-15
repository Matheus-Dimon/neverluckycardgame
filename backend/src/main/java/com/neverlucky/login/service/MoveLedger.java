package com.neverlucky.login.service;

import org.springframework.stereotype.Component;

import java.util.*;
import java.util.function.Supplier;

/**
 * Remembers the moves already made in each match by the id the client gives them (X-Move-Id). A
 * phone that loses the connection sends the same move again with the same id: it is answered with
 * the match as it is, never applied twice. One server, so memory is enough; a move whose id was
 * forgotten (a restart, an old match) still meets the rules of the game, which refuse a card played
 * twice or a second end of turn.
 */
@Component
public class MoveLedger {

    private static final int MOVES_PER_GAME = 64;
    private static final int GAMES = 2000;

    private final Map<Long, Set<String>> done = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<Long, Set<String>> eldest) {
            return size() > GAMES;
        }
    };
    private final Map<Long, Object> locks = Collections.synchronizedMap(new WeakHashMap<>());

    /**
     * Makes the move once. moveId null (an old client): just makes it. A move refused by the rules
     * (an exception or an answer that is not 2xx) is not remembered, so a corrected one can follow.
     */
    public <T> T once(Long gameId, String moveId, Supplier<T> move, Supplier<T> current, java.util.function.Predicate<T> succeeded) {
        if (moveId == null || moveId.isBlank() || moveId.length() > 64) return move.get();
        Object lock = locks.computeIfAbsent(gameId, k -> new Object());
        synchronized (lock) {
            if (seen(gameId, moveId)) return current.get();
            T result = move.get();
            if (succeeded.test(result)) remember(gameId, moveId);
            return result;
        }
    }

    private synchronized boolean seen(Long gameId, String moveId) {
        Set<String> ids = done.get(gameId);
        return ids != null && ids.contains(moveId);
    }

    private synchronized void remember(Long gameId, String moveId) {
        Set<String> ids = done.computeIfAbsent(gameId, k -> new LinkedHashSet<>());
        ids.add(moveId);
        if (ids.size() > MOVES_PER_GAME) {
            Iterator<String> oldest = ids.iterator();
            oldest.next();
            oldest.remove();
        }
    }
}
