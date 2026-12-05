package com.carrental.backend.dto.admin;

import java.util.List;

public record CustomerDetailDto(CustomerDto customer, long distanceKm, List<AdminBookingDto> bookings) {
}
