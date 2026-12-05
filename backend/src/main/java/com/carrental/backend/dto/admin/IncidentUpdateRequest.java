package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.IncidentStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** Partial update: null fields are unchanged. */
public record IncidentUpdateRequest(
        IncidentStatus status,
        @Size(min = 1, max = 150, message = "1 to 150 characters") String title,
        @Size(max = 4000, message = "At most 4000 characters") String description,
        @DecimalMin(value = "0", message = "Cost cannot be negative")
        @Digits(integer = 10, fraction = 2, message = "At most 2 decimals") BigDecimal cost,
        Boolean chargedToCustomer,
        @Size(max = 4000, message = "At most 4000 characters") String resolution
) {
}
