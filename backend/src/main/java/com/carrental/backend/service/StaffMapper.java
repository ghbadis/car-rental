package com.carrental.backend.service;

import com.carrental.backend.dto.admin.StaffDto;
import com.carrental.backend.dto.admin.StaffRef;
import com.carrental.backend.entity.AdminUser;

final class StaffMapper {

    private StaffMapper() {
    }

    static StaffDto toDto(AdminUser u) {
        return new StaffDto(u.getId(), u.getUsername(), u.getFullName(), u.getRole(), u.isActive(),
                u.getLastLoginAt(), u.getCreatedAt());
    }

    static StaffRef toRef(AdminUser u) {
        return u == null ? null : new StaffRef(u.getId(), u.getUsername(), u.getFullName());
    }
}
