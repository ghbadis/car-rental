package com.carrental.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "app.booking")
public record BookingProperties(
        int maxRentalDays,
        Duration minLeadTime,
        Duration maxAdvanceBooking,
        RateLimit rateLimit
) {
    public record RateLimit(int maxRequests, Duration window) {
    }
}
