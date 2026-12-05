package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.PaymentKind;
import com.carrental.backend.entity.PaymentMethod;
import java.math.BigDecimal;
import java.time.Instant;

public record PaymentDto(
        Long id,
        Long bookingId,
        String bookingReference,
        String customerName,
        PaymentKind kind,
        PaymentMethod method,
        BigDecimal amount,
        Instant paidAt,
        String note,
        StaffRef recordedBy
) {
}
