package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.CarAvailability;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;

import java.math.BigDecimal;

/** Partial update: null fields are left unchanged. */
public record CarUpdateRequest(
        @DecimalMin(value = "1.00", message = "Price must be at least 1")
        @DecimalMax(value = "99999.99", message = "Price is too high")
        @Digits(integer = 5, fraction = 2, message = "Price must have at most 2 decimals")
        BigDecimal pricePerDay,
        CarAvailability availability,
        Boolean featured
) {
}
