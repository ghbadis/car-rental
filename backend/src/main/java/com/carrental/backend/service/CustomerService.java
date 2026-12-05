package com.carrental.backend.service;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.CustomerDetailDto;
import com.carrental.backend.dto.admin.CustomerDto;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/** Customers do not have accounts: they are grouped by e-mail address across their bookings. */
@Service
@RequiredArgsConstructor
public class CustomerService {

    private final BookingRepository bookingRepository;

    @Transactional(readOnly = true)
    public PageResponse<CustomerDto> search(String search, int page, int size) {
        String pattern = StringUtils.hasText(search)
                ? "%" + search.trim().toLowerCase(Locale.ROOT).replace("%", "").replace("_", "") + "%"
                : null;
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), AdminBookingService.MAX_PAGE_SIZE));
        return PageResponse.from(bookingRepository.findCustomers(pattern, pageable), row -> new CustomerDto(
                (String) row[0], (String) row[1], (String) row[2], (String) row[3],
                ((Number) row[4]).longValue(), (BigDecimal) row[5], (Instant) row[6]));
    }

    @Transactional(readOnly = true)
    public CustomerDetailDto get(String email) {
        List<Booking> bookings = bookingRepository.findByEmailIgnoreCase(email.trim());
        if (bookings.isEmpty()) {
            throw new ResourceNotFoundException("Customer not found");
        }
        Booking latest = bookings.stream().max(Comparator.comparing(Booking::getCreatedAt)).orElseThrow();
        BigDecimal spent = bookings.stream()
                .filter(b -> EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED)
                        .contains(b.getStatus()))
                .map(Booking::getTotalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        long distance = bookings.stream().map(Booking::getDistanceKm).filter(Objects::nonNull)
                .mapToLong(Integer::longValue).sum();
        CustomerDto customer = new CustomerDto(latest.getEmail().toLowerCase(Locale.ROOT), latest.getFirstName(),
                latest.getLastName(), latest.getPhone(), bookings.size(), spent, latest.getCreatedAt());
        return new CustomerDetailDto(customer, distance, bookings.stream().map(AdminMapper::booking).toList());
    }
}
