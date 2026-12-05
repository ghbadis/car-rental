package com.carrental.backend.service;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.AdminBookingDto;
import com.carrental.backend.dto.admin.DashboardDto;
import com.carrental.backend.dto.admin.StatusChangeDto;
import com.carrental.backend.entity.AdminUser;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.entity.BookingStatusChange;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.Contract;
import com.carrental.backend.entity.IncidentStatus;
import com.carrental.backend.entity.PaymentKind;
import com.carrental.backend.exception.BookingConflictException;
import com.carrental.backend.exception.InvalidFieldException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.AdminUserRepository;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.BookingSpecifications;
import com.carrental.backend.repository.BookingStatusChangeRepository;
import com.carrental.backend.repository.CarRepository;
import com.carrental.backend.repository.ContractRepository;
import com.carrental.backend.repository.IncidentRepository;
import com.carrental.backend.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Reservation workflow in the back office:
 * PENDING -> CONFIRMED -> IN_PROGRESS (handover: start mileage + contract) -> COMPLETED (return: end mileage);
 * PENDING or CONFIRMED -> CANCELLED. Every change records the staff member who made it.
 */
@Service
@RequiredArgsConstructor
public class AdminBookingService {

    public static final int MAX_PAGE_SIZE = 100;

    /** Changes allowed through the plain status endpoint (handover/return have their own endpoints). */
    private static final Map<BookingStatus, Set<BookingStatus>> SIMPLE_TRANSITIONS = Map.of(
            BookingStatus.PENDING, EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.CANCELLED),
            BookingStatus.CONFIRMED, EnumSet.of(BookingStatus.CANCELLED));

    /** Bookings in these statuses hold the vehicle. */
    static final Set<BookingStatus> HOLDING = EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS);

    private final BookingRepository bookingRepository;
    private final CarRepository carRepository;
    private final BookingStatusChangeRepository historyRepository;
    private final AdminUserRepository staffRepository;
    private final ContractRepository contractRepository;
    private final PaymentRepository paymentRepository;
    private final IncidentRepository incidentRepository;

    @Transactional(readOnly = true)
    public PageResponse<AdminBookingDto> search(BookingStatus status, String search, boolean lateOnly, Long carId,
                                                int page, int size) {
        Specification<Booking> spec = BookingSpecifications.all();
        if (lateOnly) {
            spec = spec.and(BookingSpecifications.late(LocalDateTime.now()));
        } else if (status != null) {
            spec = spec.and(BookingSpecifications.status(status));
        }
        if (carId != null) {
            spec = spec.and(BookingSpecifications.car(carId));
        }
        if (StringUtils.hasText(search)) {
            spec = spec.and(BookingSpecifications.search(search));
        }
        Sort sort = lateOnly
                ? Sort.by(Sort.Direction.ASC, "returnAt")
                : Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), sort);
        return PageResponse.from(bookingRepository.findAll(spec, pageable), AdminMapper::booking);
    }

    @Transactional(readOnly = true)
    public AdminBookingDto get(Long id) {
        return AdminMapper.booking(load(id));
    }

    @Transactional(readOnly = true)
    public List<StatusChangeDto> history(Long id) {
        load(id);
        return historyRepository.findByBookingIdOrderByChangedAtAscIdAsc(id).stream()
                .map(h -> new StatusChangeDto(h.getFromStatus(), h.getToStatus(),
                        StaffMapper.toRef(h.getChangedBy()), h.getChangedAt()))
                .toList();
    }

    /** Confirm or cancel. */
    @Transactional
    public AdminBookingDto updateStatus(Long id, BookingStatus target, long staffId) {
        Booking booking = load(id);
        BookingStatus current = booking.getStatus();
        if (current == target) {
            return AdminMapper.booking(booking);
        }
        if (target == BookingStatus.IN_PROGRESS || target == BookingStatus.COMPLETED) {
            throw new BookingConflictException(target == BookingStatus.IN_PROGRESS
                    ? "Use \"Hand over vehicle\" to start the rental (the starting mileage is required)."
                    : "Use \"Return vehicle\" to close the rental (the final mileage is required).");
        }
        if (!SIMPLE_TRANSITIONS.getOrDefault(current, Set.of()).contains(target)) {
            throw new BookingConflictException("A " + label(current) + " booking cannot be changed to " + label(target) + ".");
        }
        if (target == BookingStatus.CONFIRMED) {
            // Lock the car row so two confirmations for the same vehicle are checked one after the other.
            carRepository.findByIdForUpdate(booking.getCar().getId());
            if (bookingRepository.existsOverlappingExcluding(booking.getCar().getId(), booking.getPickupAt(),
                    booking.getReturnAt(), HOLDING, booking.getId())) {
                throw new BookingConflictException("This vehicle already has a confirmed booking overlapping this period.");
            }
        }
        applyStatus(booking, target, staffId);
        return AdminMapper.booking(load(id));
    }

    /** Hand the vehicle over to the customer: records the start mileage and generates the contract. */
    @Transactional
    public AdminBookingDto pickup(Long id, int startMileage, long staffId) {
        Booking booking = load(id);
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new BookingConflictException("Only a confirmed booking can be handed over (current status: "
                    + label(booking.getStatus()) + ").");
        }
        Car car = carRepository.findByIdForUpdate(booking.getCar().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Car not found"));
        if (bookingRepository.existsByCarIdAndStatusAndIdNot(car.getId(), BookingStatus.IN_PROGRESS, booking.getId())) {
            throw new BookingConflictException("This vehicle has not been returned from its previous rental yet.");
        }
        if (car.getAvailability() == CarAvailability.MAINTENANCE) {
            throw new BookingConflictException("This vehicle is in maintenance.");
        }
        if (startMileage < car.getCurrentMileage()) {
            throw new InvalidFieldException("startMileage",
                    "The odometer cannot be lower than the last recorded mileage (" + car.getCurrentMileage() + " km)");
        }

        booking.setStartMileage(startMileage);
        booking.setActualPickupAt(LocalDateTime.now().truncatedTo(ChronoUnit.MINUTES));
        car.setCurrentMileage(startMileage);
        applyStatus(booking, BookingStatus.IN_PROGRESS, staffId);

        if (!contractRepository.existsByBookingId(booking.getId())) {
            Contract contract = new Contract();
            contract.setBooking(booking);
            contract.setContractNumber(String.format("CT-%d-%06d", LocalDate.now().getYear(), booking.getId()));
            contract.setStartMileage(startMileage);
            contract.setIssuedBy(staffRepository.getReferenceById(staffId));
            contractRepository.save(contract);
        }
        return AdminMapper.booking(load(id));
    }

    /** The customer brings the vehicle back: records the final mileage and closes the rental. */
    @Transactional
    public AdminBookingDto returnVehicle(Long id, int endMileage, long staffId) {
        Booking booking = load(id);
        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new BookingConflictException("Only a vehicle currently rented out can be returned.");
        }
        if (booking.getStartMileage() != null && endMileage < booking.getStartMileage()) {
            throw new InvalidFieldException("endMileage",
                    "The final mileage cannot be lower than the starting mileage (" + booking.getStartMileage() + " km)");
        }
        Car car = carRepository.findByIdForUpdate(booking.getCar().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Car not found"));

        booking.setEndMileage(endMileage);
        booking.setActualReturnAt(LocalDateTime.now().truncatedTo(ChronoUnit.MINUTES));
        car.setCurrentMileage(Math.max(car.getCurrentMileage(), endMileage));
        applyStatus(booking, BookingStatus.COMPLETED, staffId);
        return AdminMapper.booking(load(id));
    }

    @Transactional(readOnly = true)
    public DashboardDto dashboard() {
        Map<BookingStatus, Long> byStatus = new EnumMap<>(BookingStatus.class);
        for (BookingStatus s : BookingStatus.values()) {
            byStatus.put(s, 0L);
        }
        long total = 0;
        for (Object[] row : bookingRepository.countGroupedByStatus()) {
            long count = ((Number) row[1]).longValue();
            byStatus.put((BookingStatus) row[0], count);
            total += count;
        }
        LocalDateTime now = LocalDateTime.now();
        LocalDate firstOfMonth = LocalDate.now().withDayOfMonth(1);
        ZoneId zone = ZoneId.systemDefault();
        Instant monthStart = firstOfMonth.atStartOfDay(zone).toInstant();
        Instant monthEnd = firstOfMonth.plusMonths(1).atStartOfDay(zone).toInstant();

        return new DashboardDto(
                total,
                byStatus,
                bookingRepository.sumTotalPriceByStatusIn(
                        EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED)),
                paymentRepository.sumByKindsBetween(EnumSet.of(PaymentKind.RENTAL, PaymentKind.EXTRA), monthStart, monthEnd),
                carRepository.countByArchivedFalse(),
                carRepository.countByAvailabilityAndArchivedFalse(CarAvailability.AVAILABLE),
                bookingRepository.countByStatusAndPickupAtBetween(BookingStatus.CONFIRMED, now, now.plusDays(7)),
                bookingRepository.countByStatus(BookingStatus.IN_PROGRESS),
                bookingRepository.countByStatusAndReturnAtBefore(BookingStatus.IN_PROGRESS, now),
                incidentRepository.countByStatusNot(IncidentStatus.RESOLVED),
                carRepository.countServiceDueBefore(LocalDate.now().plusDays(7)),
                bookingRepository.findTop5ByOrderByCreatedAtDesc().stream().map(AdminMapper::booking).toList());
    }

    // ---------------------------------------------------------------- helpers

    private void applyStatus(Booking booking, BookingStatus target, long staffId) {
        AdminUser staff = staffRepository.getReferenceById(staffId);
        Instant now = Instant.now();

        BookingStatusChange change = new BookingStatusChange();
        change.setBooking(booking);
        change.setFromStatus(booking.getStatus());
        change.setToStatus(target);
        change.setChangedBy(staff);
        change.setChangedAt(now);
        historyRepository.save(change);

        booking.setStatus(target);
        booking.setStatusChangedBy(staff);
        booking.setStatusChangedAt(now);
        bookingRepository.saveAndFlush(booking);
    }

    Booking load(Long id) {
        return bookingRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private static String label(BookingStatus s) {
        return s == BookingStatus.IN_PROGRESS ? "in-progress" : s.name().toLowerCase();
    }
}
