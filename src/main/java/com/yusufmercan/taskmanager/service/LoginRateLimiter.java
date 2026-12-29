package com.yusufmercan.taskmanager.service;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/**
 * Lightweight per-instance login protection. Use a distributed limiter at the
 * gateway or reverse proxy for multi-instance or internet-facing deployments.
 */
@Component
public class LoginRateLimiter {

    private static final int MAX_ATTEMPTS = 5;
    private static final int MAX_TRACKED_CLIENTS = 10_000;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private final ConcurrentMap<String, AttemptWindow> attempts = new ConcurrentHashMap<>();

    public void checkAllowed(String clientKey) {
        if (clientKey == null || clientKey.isBlank()) {
            throw new IllegalArgumentException("Client key is required");
        }

        Instant now = Instant.now();
        AttemptWindow window = attempts.get(clientKey);
        if (window != null && window.isBlocked(now)) {
            throw new LoginRateLimitException();
        }

        if (window == null && attempts.size() >= MAX_TRACKED_CLIENTS) {
            removeExpiredEntries(now);
            if (attempts.size() >= MAX_TRACKED_CLIENTS) {
                // Fail closed rather than allowing unbounded memory growth.
                throw new LoginRateLimitException();
            }
        }
    }

    public void recordFailure(String clientKey) {
        Instant now = Instant.now();
        attempts.compute(clientKey, (key, current) -> {
            if (current == null || current.isExpired(now)) {
                return new AttemptWindow(now, 1);
            }
            return new AttemptWindow(current.startedAt(), current.count() + 1);
        });

        if (attempts.size() > MAX_TRACKED_CLIENTS) {
            removeExpiredEntries(now);
        }
    }

    public void recordSuccess(String clientKey) {
        attempts.remove(clientKey);
    }

    private void removeExpiredEntries(Instant now) {
        attempts.entrySet().removeIf(entry -> entry.getValue().isExpired(now));
    }

    private record AttemptWindow(Instant startedAt, int count) {
        boolean isExpired(Instant now) {
            return !now.isBefore(startedAt.plus(WINDOW));
        }

        boolean isBlocked(Instant now) {
            return !isExpired(now) && count >= MAX_ATTEMPTS;
        }
    }
}
