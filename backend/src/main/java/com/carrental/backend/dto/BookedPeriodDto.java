package com.carrental.backend.dto;

import java.time.LocalDateTime;

/** A period during which a car cannot be booked. */
public record BookedPeriodDto(LocalDateTime pickupAt, LocalDateTime returnAt) {
}
