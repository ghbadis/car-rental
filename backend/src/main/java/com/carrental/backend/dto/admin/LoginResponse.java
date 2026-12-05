package com.carrental.backend.dto.admin;

import java.time.Instant;

public record LoginResponse(String token, Instant expiresAt, StaffDto user) {
}
