package com.carrental.backend.dto.admin;

import com.carrental.backend.dto.CarSummaryDto;
import com.carrental.backend.entity.BookingStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

/** Full booking view for the back office: contact details are not masked. */
public record AdminBookingDto(
        Long id,
        String reference,
        BookingStatus status,
        String firstName,
        String lastName,
        String email,
        String phone,
        String idDocumentNumber,
        CarSummaryDto car,
        LocalDateTime pickupAt,
        LocalDateTime returnAt,
        String pickupLocation,
        String returnLocation,
        int rentalDays,
        BigDecimal dailyRate,
        BigDecimal totalPrice,
        Instant createdAt,
        Instant updatedAt,
        /** Staff member who made the latest status change, or null. */
        StaffRef statusChangedBy,
        Instant statusChangedAt,
        LocalDateTime actualPickupAt,
        LocalDateTime actualReturnAt,
        Integer startMileage,
        Integer endMileage,
        Integer distanceKm,
        /** Still out after the planned return date. */
        boolean late
) {
}
