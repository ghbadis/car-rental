package com.carrental.backend.dto.admin;

import java.math.BigDecimal;
import java.util.List;

/** Invoice totals and payments of one booking. */
public record BillingDto(
        String invoiceNumber,
        BigDecimal rentalTotal,
        /** Incident costs billed to the customer. */
        BigDecimal extraCharges,
        BigDecimal totalDue,
        BigDecimal paid,
        BigDecimal balance,
        BigDecimal depositHeld,
        List<PaymentDto> payments
) {
}
