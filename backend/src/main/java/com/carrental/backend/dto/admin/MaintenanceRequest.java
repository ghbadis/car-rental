package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.MaintenanceType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record MaintenanceRequest(
        @NotNull(message = "Car is required") Long carId,
        @NotNull(message = "Type is required") MaintenanceType type,
        @NotBlank(message = "Description is required") @Size(max = 255, message = "At most 255 characters")
        String description,
        @NotNull(message = "Date is required") LocalDate scheduledDate,
        @Size(max = 120, message = "At most 120 characters") String garage,
        @DecimalMin(value = "0", message = "Cost cannot be negative")
        @Digits(integer = 10, fraction = 2, message = "At most 2 decimals") BigDecimal cost
) {
}
