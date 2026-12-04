package com.carrental.backend.exception;

import java.util.Map;

/** Business-rule validation failure, optionally bound to request fields. */
public class BookingValidationException extends RuntimeException {

    private final Map<String, String> fieldErrors;

    public BookingValidationException(String field, String message) {
        super(message);
        this.fieldErrors = Map.of(field, message);
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
