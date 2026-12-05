package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.PaymentKind;
import com.carrental.backend.entity.PaymentMethod;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record PaymentRequest(
        @NotNull(message = "Type is required") PaymentKind kind,
        @NotNull(message = "Method is required") PaymentMethod method,
        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be positive")
        @DecimalMax(value = "9999999.99", message = "Amount is too high")
        @Digits(integer = 7, fraction = 2, message = "At most 2 decimals")
        BigDecimal amount,
        @Size(max = 255, message = "At most 255 characters") String note
) {
}
