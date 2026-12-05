package com.carrental.backend.service;

import com.carrental.backend.config.BookingProperties;
import com.carrental.backend.exception.TooManyRequestsException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Basic in-memory sliding-window limiter for anonymous booking submissions, keyed by client IP.
 * Sufficient for a single instance; replace with a shared store (e.g. Redis) when scaling out.
 */
@Component
public class BookingRateLimiter {

    private static final int CLEANUP_THRESHOLD = 10_000;

    private final Map<String, Deque<Instant>> hits = new ConcurrentHashMap<>();
    private final int maxRequests;
    private final Duration window;
    private final Clock clock;
    private final String message;

    @Autowired
    public BookingRateLimiter(BookingProperties properties) {
        this(properties.rateLimit().maxRequests(), properties.rateLimit().window(), Clock.systemUTC());
    }

    BookingRateLimiter(int maxRequests, Duration window, Clock clock) {
        this(maxRequests, window, clock, "Too many booking requests from your connection. Please try again later.");
    }

    /** Same limiter with a custom error message (also used for admin login attempts). */
    BookingRateLimiter(int maxRequests, Duration window, Clock clock, String message) {
        this.maxRequests = maxRequests;
        this.window = window;
        this.clock = clock;
        this.message = message;
    }

    public void check(String clientKey) {
        Instant now = clock.instant();
        Instant windowStart = now.minus(window);
        if (hits.size() > CLEANUP_THRESHOLD) {
            hits.entrySet().removeIf(e -> {
                synchronized (e.getValue()) {
                    Instant last = e.getValue().peekLast();
                    return last == null || last.isBefore(windowStart);
                }
            });
        }
        Deque<Instant> deque = hits.computeIfAbsent(clientKey, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst().isBefore(windowStart)) {
                deque.pollFirst();
            }
            if (deque.size() >= maxRequests) {
                long retryAfter = Math.max(1, Duration.between(now, deque.peekFirst().plus(window)).toSeconds());
                throw new TooManyRequestsException(message, retryAfter);
            }
            deque.addLast(now);
        }
    }
}
