package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.AdminRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateStaffRequest(
        @NotBlank(message = "Username is required")
        @Pattern(regexp = "^[A-Za-z0-9._-]{3,40}$",
                message = "3-40 characters: letters, digits, dot, dash or underscore")
        String username,

        @NotBlank(message = "Full name is required")
        @Size(max = 100, message = "At most 100 characters")
        String fullName,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 100, message = "Password must be 8 to 100 characters")
        String password,

        @NotNull(message = "Role is required")
        AdminRole role
) {
}
