package com.carrental.backend.dto.admin;

import java.math.BigDecimal;
import java.util.List;

public record CarHistoryDto(
        AdminCarDto car,
        long rentals,
        long distanceKm,
        BigDecimal revenue,
        List<RentalHistoryItem> bookings,
        List<MaintenanceDto> maintenance,
        List<IncidentDto> incidents
) {
}
