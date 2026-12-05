package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.BookingStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record ReportDto(
        LocalDate from,
        LocalDate to,
        long bookings,
        BigDecimal revenue,
        long rentalDays,
        double averageRentalDays,
        long distanceKm,
        /** Booked days / (cars x days in the period), in percent. */
        double utilizationPercent,
        BigDecimal collected,
        Map<BookingStatus, Long> statusBreakdown,
        List<MonthStat> months,
        List<CarStat> topCars
) {
    public record MonthStat(String month, long bookings, BigDecimal revenue, long rentalDays) {
    }

    public record CarStat(CarRef car, long bookings, BigDecimal revenue, long rentalDays, long distanceKm) {
    }
}
