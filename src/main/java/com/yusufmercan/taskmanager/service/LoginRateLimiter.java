package com.yusufmercan.taskmanager.service;

import org.springframework.stereotype.Component;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/** Lightweight per-instance protection. Use a distributed gateway limiter in multi-instance production. */
@Component
public class LoginRateLimiter {
    private static final int MAX_ATTEMPTS = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15);
    private final ConcurrentMap<String, AttemptWindow> attempts = new ConcurrentHashMap<>();

    public void checkAllowed(String clientKey) {
        AttemptWindow window = attempts.get(clientKey);
        if (window != null && window.isBlocked(Instant.now())) {
            throw new LoginRateLimitException();
        }
    }

    public void recordFailure(String clientKey) {
        Instant now = Instant.now();
        attempts.compute(clientKey, (key, current) -> {
            if (current == null || current.startedAt.plus(WINDOW).isBefore(now)) {
                return new AttemptWindow(now, 1);
            }
            return new AttemptWindow(current.startedAt, current.count + 1);
        });
        if (attempts.size() > 10000) {
            attempts.entrySet().removeIf(entry -> entry.getValue().startedAt.plus(WINDOW).isBefore(now));
        }
    }

    public void recordSuccess(String clientKey) { attempts.remove(clientKey); }

    private record AttemptWindow(Instant startedAt, int count) {
        boolean isBlocked(Instant now) {
            return !startedAt.plus(WINDOW).isBefore(now) && count >= MAX_ATTEMPTS;
        }
    }
}
