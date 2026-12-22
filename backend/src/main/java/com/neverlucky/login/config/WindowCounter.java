package com.neverlucky.login.config;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Counts events per key in a window that starts at the key's first event, in memory, with a ceiling
 * on the number of keys. Past the ceiling the key used longest ago is forgotten: a flood of new keys
 * (many addresses, invented usernames) cannot grow the server's memory without end, and a key that
 * is still being hammered is the last one to go.
 */
final class WindowCounter {

    private final long windowSeconds;
    private final int maxKeys;
    /** key -> [count, start of the window in epoch seconds]; access order, for the ceiling. */
    private final LinkedHashMap<String, long[]> counts;
    private long nextSweep;

    WindowCounter(long windowSeconds, int maxKeys) {
        this.windowSeconds = windowSeconds;
        this.maxKeys = maxKeys;
        this.counts = new LinkedHashMap<>(256, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, long[]> eldest) {
                return size() > WindowCounter.this.maxKeys;
            }
        };
    }

    /** One more event; returns the count of the key's window, this one included. */
    synchronized long add(String key, long now) {
        sweep(now);
        long[] state = counts.get(key);
        if (state == null || expired(state, now)) {
            counts.put(key, new long[]{1, now});
            return 1;
        }
        return ++state[0];
    }

    /** The count of the key's window, without adding to it. */
    synchronized long count(String key, long now) {
        long[] state = counts.get(key);
        return state == null || expired(state, now) ? 0 : state[0];
    }

    /** Seconds until the key's window ends, at least 1 while it is open; 0 without one. */
    synchronized long secondsLeft(String key, long now) {
        long[] state = counts.get(key);
        return state == null || expired(state, now) ? 0 : Math.max(1, state[1] + windowSeconds - now);
    }

    synchronized void forget(String key) {
        counts.remove(key);
    }

    /** Rare (a new password): goes through every key. */
    synchronized void forgetStartingWith(String prefix) {
        counts.keySet().removeIf(key -> key.startsWith(prefix));
    }

    synchronized int size() {
        return counts.size();
    }

    private boolean expired(long[] state, long now) {
        return now - state[1] >= windowSeconds;
    }

    /**
     * Drops the keys whose window is over. They would start a fresh window anyway, so this never
     * loosens a limit. Runs at most once per window to keep each call cheap.
     */
    private void sweep(long now) {
        if (now < nextSweep) return;
        nextSweep = now + windowSeconds;
        counts.values().removeIf(state -> expired(state, now));
    }
}
