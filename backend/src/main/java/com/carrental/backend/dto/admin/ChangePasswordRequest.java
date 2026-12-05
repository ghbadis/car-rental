package com.carrental.backend.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        @NotBlank(message = "Current password is required") @Size(max = 200) String currentPassword,
        @NotBlank(message = "New password is required")
        @Size(min = 8, max = 100, message = "Password must be 8 to 100 characters")
        String newPassword
) {
}
