package com.carrental.backend.controller.admin;

import com.carrental.backend.dto.admin.CreateStaffRequest;
import com.carrental.backend.dto.admin.StaffDto;
import com.carrental.backend.dto.admin.UpdateStaffRequest;
import com.carrental.backend.security.CurrentStaff;
import com.carrental.backend.service.StaffService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Staff accounts. Restricted to administrators in SecurityConfig. */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminStaffController {

    private final StaffService staffService;

    @GetMapping
    public List<StaffDto> list() {
        return staffService.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StaffDto create(@Valid @RequestBody CreateStaffRequest request) {
        return staffService.create(request, CurrentStaff.id());
    }

    @PatchMapping("/{id}")
    public StaffDto update(@PathVariable Long id, @Valid @RequestBody UpdateStaffRequest request) {
        return staffService.update(id, request, CurrentStaff.id());
    }
}
