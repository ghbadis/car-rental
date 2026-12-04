package com.carrental.backend.exception;

/** The vehicle cannot be booked for the requested period (unavailable or overlapping booking). */
public class BookingConflictException extends RuntimeException {
    public BookingConflictException(String message) {
        super(message);
    }
}
