package com.carrental.backend.dto.admin;

/** Live state of a car: derived from its availability setting and its bookings. */
public enum OperationalStatus {
    AVAILABLE,
    RESERVED,
    RENTED,
    MAINTENANCE,
    UNAVAILABLE
}
