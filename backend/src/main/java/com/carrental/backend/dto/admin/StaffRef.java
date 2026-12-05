package com.carrental.backend.dto.admin;

/** Short reference to a staff member, used in booking audit data. */
public record StaffRef(Long id, String username, String fullName) {
}
