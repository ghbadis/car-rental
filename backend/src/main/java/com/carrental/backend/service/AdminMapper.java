package com.carrental.backend.service;

import com.carrental.backend.dto.admin.AdminBookingDto;
import com.carrental.backend.dto.admin.AdminCarDto;
import com.carrental.backend.dto.admin.CarRef;
import com.carrental.backend.dto.admin.ContractDto;
import com.carrental.backend.dto.admin.IncidentDto;
import com.carrental.backend.dto.admin.MaintenanceDto;
import com.carrental.backend.dto.admin.OperationalStatus;
import com.carrental.backend.dto.admin.PaymentDto;
import com.carrental.backend.dto.admin.RentalHistoryItem;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.Contract;
import com.carrental.backend.entity.Incident;
import com.carrental.backend.entity.MaintenanceRecord;
import com.carrental.backend.entity.Payment;

import java.time.LocalDateTime;
import java.util.List;

/** Entity -> DTO conversions for the back office. */
final class AdminMapper {

    private AdminMapper() {
    }

    static String carTitle(Car c) {
        return c.getBrand().getName() + " " + c.getModel();
    }

    static String customerName(Booking b) {
        return b.getFirstName() + " " + b.getLastName();
    }

    static boolean isLate(Booking b) {
        return b.getStatus() == BookingStatus.IN_PROGRESS && b.getReturnAt().isBefore(LocalDateTime.now());
    }

    static CarRef carRef(Car c) {
        return new CarRef(c.getId(), carTitle(c), c.getPlateNumber());
    }

    static AdminBookingDto booking(Booking b) {
        return new AdminBookingDto(
                b.getId(), b.getReference(), b.getStatus(),
                b.getFirstName(), b.getLastName(), b.getEmail(), b.getPhone(), b.getIdDocumentNumber(),
                CarMapper.toSummary(b.getCar()),
                b.getPickupAt(), b.getReturnAt(), b.getPickupLocation(), b.getReturnLocation(),
                b.getRentalDays(), b.getDailyRate(), b.getTotalPrice(), b.getCreatedAt(), b.getUpdatedAt(),
                StaffMapper.toRef(b.getStatusChangedBy()), b.getStatusChangedAt(),
                b.getActualPickupAt(), b.getActualReturnAt(), b.getStartMileage(), b.getEndMileage(),
                b.getDistanceKm(), isLate(b));
    }

    static RentalHistoryItem rental(Booking b) {
        return new RentalHistoryItem(
                b.getId(), b.getReference(), b.getStatus(), customerName(b), b.getEmail(),
                b.getPickupAt(), b.getReturnAt(), b.getActualPickupAt(), b.getActualReturnAt(),
                b.getStartMileage(), b.getEndMileage(), b.getDistanceKm(), b.getTotalPrice(),
                StaffMapper.toRef(b.getStatusChangedBy()));
    }

    static ContractDto contract(Contract c) {
        Booking b = c.getBooking();
        return new ContractDto(c.getId(), c.getContractNumber(), b.getId(), b.getReference(), customerName(b),
                carRef(b.getCar()), c.getStartMileage(), c.getIssuedAt(), StaffMapper.toRef(c.getIssuedBy()));
    }

    static PaymentDto payment(Payment p) {
        Booking b = p.getBooking();
        return new PaymentDto(p.getId(), b.getId(), b.getReference(), customerName(b), p.getKind(), p.getMethod(),
                p.getAmount(), p.getPaidAt(), p.getNote(), StaffMapper.toRef(p.getRecordedBy()));
    }

    static IncidentDto incident(Incident i) {
        Booking b = i.getBooking();
        return new IncidentDto(i.getId(), carRef(i.getCar()), b == null ? null : b.getId(),
                b == null ? null : b.getReference(), i.getType(), i.getStatus(), i.getTitle(), i.getDescription(),
                i.getCost(), i.isChargedToCustomer(), i.getResolution(), i.getReportedAt(),
                StaffMapper.toRef(i.getReportedBy()), i.getResolvedAt(), StaffMapper.toRef(i.getResolvedBy()));
    }

    static MaintenanceDto maintenance(MaintenanceRecord m) {
        return new MaintenanceDto(m.getId(), carRef(m.getCar()), m.getType(), m.getStatus(), m.getDescription(),
                m.getScheduledDate(), m.getCompletedDate(), m.getMileage(), m.getCost(), m.getGarage(),
                StaffMapper.toRef(m.getCreatedBy()), m.getCreatedAt());
    }

    static AdminCarDto car(Car c, OperationalStatus status) {
        List<String> images = List.copyOf(c.getImages());
        return new AdminCarDto(
                c.getId(), CarMapper.toDto(c.getBrand()), CarMapper.toDto(c.getCategory()),
                c.getModel(), c.getTrimLevel(), c.getYear(), c.getPricePerDay(), c.getSeats(), c.getDoors(),
                c.getTransmission(), c.getFuelType(), c.getEngine(), c.getHorsepower(), c.getLuggageCapacity(),
                c.getColor(), c.isAirConditioning(), c.getAvailability(), status, c.isFeatured(),
                c.getDescription(), c.getMainImageUrl(), images, List.copyOf(c.getFeatures()),
                c.getDepositAmount(), c.getMinDriverAge(), c.getMileageLimitKm(), c.getPlateNumber(),
                c.getCurrentMileage(), c.getNextServiceDate(), c.getNextServiceMileage(),
                c.getRating(), c.getReviewCount());
    }
}
