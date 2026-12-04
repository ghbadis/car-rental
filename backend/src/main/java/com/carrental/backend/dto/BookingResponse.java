package com.carrental.backend.dto;

import com.carrental.backend.entity.BookingStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

/**
 * Public view of a booking. Contact details are masked and the ID document
 * number is never returned, because anyone holding the reference can read it.
 */
public record BookingResponse(
        String reference,
        BookingStatus status,
        CustomerDto customer,
        CarSummaryDto car,
        LocalDateTime pickupAt,
        LocalDateTime returnAt,
        String pickupLocation,
        String returnLocation,
        int rentalDays,
        BigDecimal dailyRate,
        BigDecimal totalPrice,
        Instant createdAt
) {
    public record CustomerDto(String firstName, String lastName, String maskedEmail, String maskedPhone) {
    }
}
