package com.carrental.backend.entity;

/** PENDING -> CONFIRMED -> IN_PROGRESS (vehicle handed over) -> COMPLETED; or CANCELLED. */
public enum BookingStatus {
    PENDING,
    CONFIRMED,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED
}
