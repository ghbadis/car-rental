package com.carrental.backend.dto.admin;

import java.math.BigDecimal;
import java.time.Instant;

/** A customer, identified by e-mail (customers have no accounts). */
public record CustomerDto(
        String email,
        String firstName,
        String lastName,
        String phone,
        long bookings,
        BigDecimal totalSpent,
        Instant lastBookingAt
) {
}
