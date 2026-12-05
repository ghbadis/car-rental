package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.AdminRole;

import java.time.Instant;

public record StaffDto(
        Long id,
        String username,
        String fullName,
        AdminRole role,
        boolean active,
        Instant lastLoginAt,
        Instant createdAt
) {
}
