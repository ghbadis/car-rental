package com.carrental.backend.service;

import com.carrental.backend.dto.admin.ReportDto;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.PaymentKind;
import com.carrental.backend.exception.InvalidFieldException;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.CarRepository;
import com.carrental.backend.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** Activity report over a date range (bookings are counted on their pickup date). */
@Service
@RequiredArgsConstructor
public class ReportService {

    private static final Set<BookingStatus> REVENUE_STATUSES =
            EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED);
    private static final int TOP_CARS = 8;
    private static final long MAX_RANGE_DAYS = 3 * 366;

    private final BookingRepository bookingRepository;
    private final CarRepository carRepository;
    private final PaymentRepository paymentRepository;

    @Transactional(readOnly = true)
    public ReportDto report(LocalDate from, LocalDate to) {
        LocalDate end = to != null ? to : YearMonth.now().atEndOfMonth();
        LocalDate start = from != null ? from : YearMonth.from(end).minusMonths(11).atDay(1);
        if (start.isAfter(end)) {
            throw new InvalidFieldException("from", "The start date must be before the end date");
        }
        if (ChronoUnit.DAYS.between(start, end) > MAX_RANGE_DAYS) {
            throw new InvalidFieldException("from", "The period cannot exceed 3 years");
        }

        List<Booking> bookings = bookingRepository.findActiveWithPickupBetween(start.atStartOfDay(),
                end.plusDays(1).atStartOfDay()).stream()
                .filter(b -> REVENUE_STATUSES.contains(b.getStatus()))
                .toList();

        // Months
        Map<YearMonth, long[]> monthCounts = new LinkedHashMap<>();
        Map<YearMonth, BigDecimal> monthRevenue = new LinkedHashMap<>();
        for (YearMonth m = YearMonth.from(start); !m.isAfter(YearMonth.from(end)); m = m.plusMonths(1)) {
            monthCounts.put(m, new long[2]);
            monthRevenue.put(m, BigDecimal.ZERO);
        }
        // Cars
        Map<Long, CarAcc> cars = new LinkedHashMap<>();

        BigDecimal revenue = BigDecimal.ZERO;
        long days = 0;
        long distance = 0;
        for (Booking b : bookings) {
            YearMonth m = YearMonth.from(b.getPickupAt());
            long[] mc = monthCounts.get(m);
            if (mc != null) {
                mc[0]++;
                mc[1] += b.getRentalDays();
                monthRevenue.merge(m, b.getTotalPrice(), BigDecimal::add);
            }
            CarAcc acc = cars.computeIfAbsent(b.getCar().getId(), id -> new CarAcc(b.getCar()));
            acc.bookings++;
            acc.days += b.getRentalDays();
            acc.revenue = acc.revenue.add(b.getTotalPrice());
            if (b.getDistanceKm() != null) {
                acc.distance += b.getDistanceKm();
                distance += b.getDistanceKm();
            }
            revenue = revenue.add(b.getTotalPrice());
            days += b.getRentalDays();
        }

        List<ReportDto.MonthStat> months = new ArrayList<>();
        monthCounts.forEach((m, c) -> months.add(new ReportDto.MonthStat(m.toString(), c[0], monthRevenue.get(m), c[1])));

        List<ReportDto.CarStat> topCars = cars.values().stream()
                .sorted(Comparator.comparing((CarAcc a) -> a.revenue).reversed())
                .limit(TOP_CARS)
                .map(a -> new ReportDto.CarStat(AdminMapper.carRef(a.car), a.bookings, a.revenue, a.days, a.distance))
                .toList();

        long periodDays = ChronoUnit.DAYS.between(start, end) + 1;
        long fleet = carRepository.countByArchivedFalse();
        double utilization = fleet == 0 ? 0 : Math.min(100.0, 100.0 * days / (fleet * periodDays));

        ZoneId zone = ZoneId.systemDefault();
        BigDecimal collected = paymentRepository.sumByKindsBetween(EnumSet.of(PaymentKind.RENTAL, PaymentKind.EXTRA),
                start.atStartOfDay(zone).toInstant(), end.plusDays(1).atStartOfDay(zone).toInstant());

        Map<BookingStatus, Long> statuses = new EnumMap<>(BookingStatus.class);
        for (BookingStatus s : BookingStatus.values()) {
            statuses.put(s, 0L);
        }
        for (Object[] row : bookingRepository.countByStatusCreatedBetween(start.atStartOfDay(zone).toInstant(),
                end.plusDays(1).atStartOfDay(zone).toInstant())) {
            statuses.put((BookingStatus) row[0], ((Number) row[1]).longValue());
        }

        return new ReportDto(start, end, bookings.size(), revenue, days,
                bookings.isEmpty() ? 0 : round1((double) days / bookings.size()),
                distance, round1(utilization), collected, statuses, months, topCars);
    }

    private static double round1(double v) {
        return BigDecimal.valueOf(v).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }

    private static final class CarAcc {
        final Car car;
        long bookings;
        long days;
        long distance;
        BigDecimal revenue = BigDecimal.ZERO;

        CarAcc(Car car) {
            this.car = Objects.requireNonNull(car);
        }
    }
}
