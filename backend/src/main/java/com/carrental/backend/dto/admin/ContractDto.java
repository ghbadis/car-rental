package com.carrental.backend.dto.admin;

import java.time.Instant;

public record ContractDto(
        Long id,
        String contractNumber,
        Long bookingId,
        String bookingReference,
        String customerName,
        CarRef car,
        Integer startMileage,
        Instant issuedAt,
        StaffRef issuedBy
) {
}
