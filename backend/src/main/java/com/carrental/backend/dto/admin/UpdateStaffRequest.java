package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.AdminRole;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Partial update by an administrator: null fields are left unchanged. */
public record UpdateStaffRequest(
        @Size(min = 1, max = 100, message = "Full name must be 1 to 100 characters")
        @Pattern(regexp = ".*\\S.*", message = "Full name is required")
        String fullName,

        AdminRole role,

        Boolean active,

        /** Reset the password (the employee should change it at first login). */
        @Size(min = 8, max = 100, message = "Password must be 8 to 100 characters")
        String password
) {
}
