package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.BookingStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RentalHistoryItem(
        Long bookingId,
        String reference,
        BookingStatus status,
        String customerName,
        String customerEmail,
        LocalDateTime pickupAt,
        LocalDateTime returnAt,
        LocalDateTime actualPickupAt,
        LocalDateTime actualReturnAt,
        Integer startMileage,
        Integer endMileage,
        Integer distanceKm,
        BigDecimal totalPrice,
        StaffRef handledBy
) {
}
