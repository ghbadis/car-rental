package com.carrental.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/**
 * Public booking request. Deliberately contains no price: the total is always
 * computed on the server from the car's current daily rate.
 */
public record BookingRequest(
        @NotNull(message = "Please select a vehicle")
        @Positive
        Long carId,

        @NotBlank(message = "First name is required")
        @Size(max = 60, message = "First name must be at most 60 characters")
        @Pattern(regexp = "^[\\p{L}][\\p{L} '\\-.]*$", message = "First name contains invalid characters")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Size(max = 60, message = "Last name must be at most 60 characters")
        @Pattern(regexp = "^[\\p{L}][\\p{L} '\\-.]*$", message = "Last name contains invalid characters")
        String lastName,

        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 120, message = "Email must be at most 120 characters")
        String email,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^\\+?[0-9 ()\\-]{8,20}$", message = "Please enter a valid phone number")
        String phone,

        @Size(max = 30, message = "ID / passport number must be at most 30 characters")
        @Pattern(regexp = "^[A-Za-z0-9\\- ]*$", message = "ID / passport number contains invalid characters")
        String idDocumentNumber,

        @NotNull(message = "Pickup date and time are required")
        @Future(message = "Pickup date must be in the future")
        LocalDateTime pickupAt,

        @NotNull(message = "Return date and time are required")
        @Future(message = "Return date must be in the future")
        LocalDateTime returnAt,

        @NotBlank(message = "Pickup location is required")
        @Size(max = 120, message = "Pickup location must be at most 120 characters")
        String pickupLocation,

        @NotBlank(message = "Return location is required")
        @Size(max = 120, message = "Return location must be at most 120 characters")
        String returnLocation,

        /* Honeypot field: hidden in the UI, must stay empty. Bots tend to fill it. */
        @Size(max = 0, message = "Invalid submission")
        String website
) {
}
