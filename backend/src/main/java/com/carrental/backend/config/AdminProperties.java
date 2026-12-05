package com.carrental.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "app.admin")
public record AdminProperties(
        String username,
        String password,
        String jwtSecret,
        Duration tokenTtl,
        BookingProperties.RateLimit loginRateLimit
) {
}
