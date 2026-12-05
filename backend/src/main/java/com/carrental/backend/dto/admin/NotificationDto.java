package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.NotificationType;
import java.time.Instant;

public record NotificationDto(
        Long id,
        NotificationType type,
        String title,
        String message,
        Long bookingId,
        Long carId,
        Instant createdAt,
        boolean read
) {
}
