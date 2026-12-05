package com.carrental.backend.dto.admin;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record PickupRequest(
        @NotNull(message = "Starting mileage is required")
        @Min(value = 0, message = "Mileage cannot be negative")
        @Max(value = 2_000_000, message = "Mileage is too high")
        Integer startMileage
) {
}
