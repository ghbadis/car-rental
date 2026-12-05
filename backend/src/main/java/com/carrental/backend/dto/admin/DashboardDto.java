package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.BookingStatus;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardDto(
        long totalBookings,
        Map<BookingStatus, Long> bookingsByStatus,
        BigDecimal confirmedRevenue,
        BigDecimal collectedThisMonth,
        long totalCars,
        long availableCars,
        long upcomingPickups,
        long activeRentals,
        long lateReturns,
        long openIncidents,
        long maintenanceDue,
        List<AdminBookingDto> recentBookings
) {
}
