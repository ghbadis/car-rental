package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.BookingStatus;
import jakarta.validation.constraints.NotNull;

public record BookingStatusUpdateRequest(@NotNull(message = "Status is required") BookingStatus status) {
}
