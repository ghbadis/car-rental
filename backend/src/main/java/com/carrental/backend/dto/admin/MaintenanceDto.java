package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.MaintenanceStatus;
import com.carrental.backend.entity.MaintenanceType;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record MaintenanceDto(
        Long id,
        CarRef car,
        MaintenanceType type,
        MaintenanceStatus status,
        String description,
        LocalDate scheduledDate,
        LocalDate completedDate,
        Integer mileage,
        BigDecimal cost,
        String garage,
        StaffRef createdBy,
        Instant createdAt
) {
}
