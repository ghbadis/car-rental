package com.carrental.backend.service;

import com.carrental.backend.config.BookingProperties;
import com.carrental.backend.dto.BookingRequest;
import com.carrental.backend.dto.BookingResponse;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.entity.Car;
import com.carrental.backend.exception.BookingConflictException;
import com.carrental.backend.exception.BookingValidationException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.CarRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.EnumSet;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class BookingService {

    /**
     * Bookings in these statuses block the vehicle for their period: as soon as a request is
     * submitted, nobody else can book the same car for an overlapping period.
     */
    public static final Set<BookingStatus> BLOCKING_STATUSES =
            EnumSet.of(BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS);
    private static final int MAX_REFERENCE_ATTEMPTS = 5;

    private final BookingRepository bookingRepository;
    private final CarRepository carRepository;
    private final BookingReferenceGenerator referenceGenerator;
    private final BookingRateLimiter rateLimiter;
    private final BookingProperties properties;
    private final NotificationService notificationService;

    @Transactional
    public BookingResponse create(BookingRequest request, String clientKey) {
        rateLimiter.check(clientKey);

        LocalDateTime pickupAt = request.pickupAt().truncatedTo(ChronoUnit.MINUTES);
        LocalDateTime returnAt = request.returnAt().truncatedTo(ChronoUnit.MINUTES);
        validatePeriod(pickupAt, returnAt);

        // Row lock: concurrent requests for the same car are serialised from here on.
        Car car = carRepository.findByIdForUpdate(request.carId())
                .orElseThrow(() -> new BookingValidationException("carId", "The selected vehicle does not exist"));

        if (!car.isBookable()) {
            throw new BookingConflictException("This vehicle is currently not available for booking");
        }
        if (bookingRepository.existsDuplicatePending(car.getId(), request.email().trim().toLowerCase(Locale.ROOT),
                pickupAt, returnAt)) {
            throw new BookingConflictException(
                    "A booking request for this vehicle and period has already been submitted with this email.");
        }
        if (bookingRepository.existsOverlapping(car.getId(), pickupAt, returnAt, BLOCKING_STATUSES)) {
            throw new BookingConflictException(
                    "This vehicle is already booked for the selected period. Please choose other dates or another vehicle.");
        }
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        // Price is always derived from the server-side daily rate, never from client input.
        int days = BookingPricing.rentalDays(pickupAt, returnAt);
        BigDecimal dailyRate = car.getPricePerDay();

        Booking booking = new Booking();
        booking.setReference(uniqueReference());
        booking.setCar(car);
        booking.setFirstName(clean(request.firstName()));
        booking.setLastName(clean(request.lastName()));
        booking.setEmail(email);
        booking.setPhone(request.phone().trim());
        booking.setIdDocumentNumber(StringUtils.hasText(request.idDocumentNumber())
                ? request.idDocumentNumber().trim().toUpperCase(Locale.ROOT) : null);
        booking.setPickupAt(pickupAt);
        booking.setReturnAt(returnAt);
        booking.setPickupLocation(clean(request.pickupLocation()));
        booking.setReturnLocation(clean(request.returnLocation()));
        booking.setRentalDays(days);
        booking.setDailyRate(dailyRate);
        booking.setTotalPrice(BookingPricing.total(dailyRate, days));
        booking.setStatus(BookingStatus.PENDING);

        Booking saved = bookingRepository.save(booking);
        notificationService.bookingCreated(saved);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public BookingResponse getByReference(String reference) {
        String normalized = reference == null ? "" : reference.trim().toUpperCase(Locale.ROOT);
        if (!BookingReferenceGenerator.isWellFormed(normalized)) {
            throw new ResourceNotFoundException("Booking not found");
        }
        return bookingRepository.findByReference(normalized)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private void validatePeriod(LocalDateTime pickupAt, LocalDateTime returnAt) {
        LocalDateTime now = LocalDateTime.now();
        if (!returnAt.isAfter(pickupAt)) {
            throw new BookingValidationException("returnAt", "Return date must be after the pickup date");
        }
        if (pickupAt.isBefore(now.plus(properties.minLeadTime()))) {
            throw new BookingValidationException("pickupAt",
                    "Pickup must be at least " + properties.minLeadTime().toHours() + " hour(s) from now");
        }
        if (pickupAt.isAfter(now.plus(properties.maxAdvanceBooking()))) {
            throw new BookingValidationException("pickupAt",
                    "Bookings can be made up to " + properties.maxAdvanceBooking().toDays() + " days in advance");
        }
        if (BookingPricing.rentalDays(pickupAt, returnAt) > properties.maxRentalDays()) {
            throw new BookingValidationException("returnAt",
                    "The maximum rental duration is " + properties.maxRentalDays() + " days");
        }
    }

    private String uniqueReference() {
        for (int i = 0; i < MAX_REFERENCE_ATTEMPTS; i++) {
            String ref = referenceGenerator.next();
            if (!bookingRepository.existsByReference(ref)) {
                return ref;
            }
        }
        throw new IllegalStateException("Could not generate a unique booking reference");
    }

    private static String clean(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }

    private BookingResponse toResponse(Booking b) {
        return new BookingResponse(
                b.getReference(),
                b.getStatus(),
                new BookingResponse.CustomerDto(b.getFirstName(), b.getLastName(),
                        maskEmail(b.getEmail()), maskPhone(b.getPhone())),
                CarMapper.toSummary(b.getCar()),
                b.getPickupAt(),
                b.getReturnAt(),
                b.getPickupLocation(),
                b.getReturnLocation(),
                b.getRentalDays(),
                b.getDailyRate(),
                b.getTotalPrice(),
                b.getCreatedAt());
    }

    static String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 0) {
            return "***";
        }
        String local = email.substring(0, at);
        String visible = local.substring(0, Math.min(2, local.length()));
        return visible + "***" + email.substring(at);
    }

    static String maskPhone(String phone) {
        String digits = phone.replaceAll("\\D", "");
        if (digits.length() <= 3) {
            return "***";
        }
        return "*".repeat(digits.length() - 3) + digits.substring(digits.length() - 3);
    }
}
