package com.carrental.backend.dto.admin;

import java.util.List;

public record NotificationsResponse(long unread, List<NotificationDto> items) {
}
