package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.IncidentType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record IncidentRequest(
        @NotNull(message = "Car is required") Long carId,
        Long bookingId,
        @NotNull(message = "Type is required") IncidentType type,
        @NotBlank(message = "Title is required") @Size(max = 150, message = "At most 150 characters") String title,
        @Size(max = 4000, message = "At most 4000 characters") String description,
        @DecimalMin(value = "0", message = "Cost cannot be negative")
        @Digits(integer = 10, fraction = 2, message = "At most 2 decimals") BigDecimal cost,
        boolean chargedToCustomer
) {
}
