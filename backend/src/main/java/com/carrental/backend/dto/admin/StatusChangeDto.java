package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.BookingStatus;

import java.time.Instant;

public record StatusChangeDto(BookingStatus fromStatus, BookingStatus toStatus, StaffRef changedBy, Instant changedAt) {
}
