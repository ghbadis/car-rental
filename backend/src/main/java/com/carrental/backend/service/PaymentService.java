package com.carrental.backend.service;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.BillingDto;
import com.carrental.backend.dto.admin.PaymentDto;
import com.carrental.backend.dto.admin.PaymentRequest;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.entity.Incident;
import com.carrental.backend.entity.Payment;
import com.carrental.backend.entity.PaymentKind;
import com.carrental.backend.exception.BookingConflictException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.AdminUserRepository;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.IncidentRepository;
import com.carrental.backend.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

/** Payments, deposits and invoice totals of bookings. */
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final IncidentRepository incidentRepository;
    private final AdminUserRepository staffRepository;

    @Transactional(readOnly = true)
    public BillingDto billing(Long bookingId) {
        return billing(loadBooking(bookingId));
    }

    BillingDto billing(Booking booking) {
        List<Payment> payments = paymentRepository.findByBookingIdOrderByPaidAtAscIdAsc(booking.getId());
        BigDecimal extra = chargeableIncidents(booking).stream()
                .map(Incident::getCost).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal rental = booking.getTotalPrice();
        BigDecimal totalDue = rental.add(extra);
        BigDecimal paid = sum(payments, PaymentKind.RENTAL).add(sum(payments, PaymentKind.EXTRA));
        BigDecimal deposit = sum(payments, PaymentKind.DEPOSIT).subtract(sum(payments, PaymentKind.DEPOSIT_REFUND));
        return new BillingDto(invoiceNumber(booking), rental, extra, totalDue, paid, totalDue.subtract(paid), deposit,
                payments.stream().map(AdminMapper::payment).toList());
    }

    /** Incidents of this booking whose cost is billed to the customer. */
    List<Incident> chargeableIncidents(Booking booking) {
        return incidentRepository.findByBookingIdOrderByReportedAtDesc(booking.getId()).stream()
                .filter(i -> i.isChargedToCustomer() && i.getCost() != null && i.getCost().signum() > 0)
                .toList();
    }

    @Transactional
    public BillingDto record(Long bookingId, PaymentRequest request, long staffId) {
        Booking booking = loadBooking(bookingId);
        if (booking.getStatus() == BookingStatus.PENDING) {
            throw new BookingConflictException("Confirm the booking before recording payments.");
        }
        if (request.kind() == PaymentKind.DEPOSIT_REFUND) {
            BigDecimal held = billing(booking).depositHeld();
            if (request.amount().compareTo(held) > 0) {
                throw new BookingConflictException("The refund exceeds the deposit held (" + held + ").");
            }
        }
        Payment p = new Payment();
        p.setBooking(booking);
        p.setKind(request.kind());
        p.setMethod(request.method());
        p.setAmount(request.amount());
        p.setNote(StringUtils.hasText(request.note()) ? request.note().trim() : null);
        p.setRecordedBy(staffRepository.getReferenceById(staffId));
        paymentRepository.saveAndFlush(p);
        return billing(booking);
    }

    /** Removes a payment recorded by mistake (administrators only, see SecurityConfig). */
    @Transactional
    public BillingDto delete(Long paymentId) {
        Payment p = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        Booking booking = p.getBooking();
        paymentRepository.delete(p);
        paymentRepository.flush();
        return billing(booking);
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentDto> search(PaymentKind kind, LocalDate from, LocalDate to, int page, int size) {
        ZoneId zone = ZoneId.systemDefault();
        Instant start = from == null ? Instant.parse("2000-01-01T00:00:00Z") : from.atStartOfDay(zone).toInstant();
        Instant end = to == null ? Instant.parse("2999-01-01T00:00:00Z") : to.plusDays(1).atStartOfDay(zone).toInstant();
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), AdminBookingService.MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "paidAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.from(paymentRepository.search(kind, start, end, pageable), AdminMapper::payment);
    }

    static String invoiceNumber(Booking b) {
        return "INV-" + b.getReference().replace("CR-", "");
    }

    private Booking loadBooking(Long id) {
        return bookingRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private static BigDecimal sum(List<Payment> payments, PaymentKind kind) {
        return payments.stream().filter(p -> p.getKind() == kind).map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
