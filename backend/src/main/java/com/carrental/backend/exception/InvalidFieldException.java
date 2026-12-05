package com.carrental.backend.exception;

import java.util.Map;

/** Business validation failure on a request field (mapped to 400 with fieldErrors). */
public class InvalidFieldException extends RuntimeException {

    private final Map<String, String> fieldErrors;

    public InvalidFieldException(String field, String message) {
        super(message);
        this.fieldErrors = Map.of(field, message);
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
