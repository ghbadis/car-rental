package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.IncidentStatus;
import com.carrental.backend.entity.IncidentType;
import java.math.BigDecimal;
import java.time.Instant;

public record IncidentDto(
        Long id,
        CarRef car,
        Long bookingId,
        String bookingReference,
        IncidentType type,
        IncidentStatus status,
        String title,
        String description,
        BigDecimal cost,
        boolean chargedToCustomer,
        String resolution,
        Instant reportedAt,
        StaffRef reportedBy,
        Instant resolvedAt,
        StaffRef resolvedBy
) {
}
