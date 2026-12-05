package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.MaintenanceStatus;
import com.carrental.backend.entity.MaintenanceType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Partial update: null fields are unchanged. */
public record MaintenanceUpdateRequest(
        MaintenanceStatus status,
        MaintenanceType type,
        @Size(min = 1, max = 255, message = "1 to 255 characters") String description,
        LocalDate scheduledDate,
        LocalDate completedDate,
        @Min(value = 0, message = "Mileage cannot be negative") Integer mileage,
        @DecimalMin(value = "0", message = "Cost cannot be negative")
        @Digits(integer = 10, fraction = 2, message = "At most 2 decimals") BigDecimal cost,
        @Size(max = 120, message = "At most 120 characters") String garage,
        /** Optionally plan the car's next service when completing this one. */
        LocalDate nextServiceDate,
        @Min(value = 0, message = "Mileage cannot be negative") Integer nextServiceMileage
) {
}
