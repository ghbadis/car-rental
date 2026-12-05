package com.carrental.backend.controller.admin;

import com.carrental.backend.dto.admin.ChangePasswordRequest;
import com.carrental.backend.dto.admin.LoginRequest;
import com.carrental.backend.dto.admin.LoginResponse;
import com.carrental.backend.dto.admin.StaffDto;
import com.carrental.backend.security.CurrentStaff;
import com.carrental.backend.service.AdminAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/auth")
@RequiredArgsConstructor
public class AdminAuthController {

    private final AdminAuthService authService;

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return authService.login(request.username(), request.password(), http.getRemoteAddr());
    }

    @GetMapping("/me")
    public StaffDto me() {
        return authService.me(CurrentStaff.id());
    }

    /** Changes the caller's password and returns a new session (older tokens stop working). */
    @PutMapping("/password")
    public LoginResponse changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        return authService.changePassword(CurrentStaff.id(), request.currentPassword(), request.newPassword());
    }
}
