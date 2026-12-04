package com.carrental.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;

/** Server-side pricing rules. Each started 24-hour period is charged as one rental day. */
public final class BookingPricing {

    private static final long MINUTES_PER_DAY = 24 * 60;

    private BookingPricing() {
    }

    public static int rentalDays(LocalDateTime pickupAt, LocalDateTime returnAt) {
        long minutes = Duration.between(pickupAt, returnAt).toMinutes();
        if (minutes <= 0) {
            throw new IllegalArgumentException("Return must be after pickup");
        }
        return (int) Math.max(1, (minutes + MINUTES_PER_DAY - 1) / MINUTES_PER_DAY);
    }

    public static BigDecimal total(BigDecimal dailyRate, int days) {
        return dailyRate.multiply(BigDecimal.valueOf(days)).setScale(2, RoundingMode.HALF_UP);
    }
}
