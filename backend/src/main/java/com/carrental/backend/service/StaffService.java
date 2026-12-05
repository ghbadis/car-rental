package com.carrental.backend.service;

import com.carrental.backend.dto.admin.CreateStaffRequest;
import com.carrental.backend.dto.admin.StaffDto;
import com.carrental.backend.dto.admin.UpdateStaffRequest;
import com.carrental.backend.entity.AdminRole;
import com.carrental.backend.entity.AdminUser;
import com.carrental.backend.exception.ConflictException;
import com.carrental.backend.exception.InvalidFieldException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.AdminUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

/** Staff account management (administrators) and self-service password change. */
@Service
@RequiredArgsConstructor
public class StaffService {

    private final AdminUserRepository users;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<StaffDto> list() {
        return users.findAllByOrderByActiveDescFullNameAsc().stream().map(StaffMapper::toDto).toList();
    }

    @Transactional
    public StaffDto create(CreateStaffRequest request, long creatorId) {
        String username = request.username().trim().toLowerCase(Locale.ROOT);
        if (users.existsByUsername(username)) {
            throw new InvalidFieldException("username", "This username is already taken");
        }
        AdminUser user = new AdminUser();
        user.setUsername(username);
        user.setFullName(clean(request.fullName()));
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setCreatedBy(users.getReferenceById(creatorId));
        return StaffMapper.toDto(users.save(user));
    }

    @Transactional
    public StaffDto update(long id, UpdateStaffRequest request, long actorId) {
        AdminUser user = load(id);
        boolean self = user.getId() == actorId;

        if (request.fullName() != null) {
            user.setFullName(clean(request.fullName()));
        }
        if (request.role() != null && request.role() != user.getRole()) {
            if (self) {
                throw new ConflictException("You cannot change your own role.");
            }
            if (user.getRole() == AdminRole.ADMIN && user.isActive()) {
                ensureAnotherActiveAdmin();
            }
            user.setRole(request.role());
        }
        if (request.active() != null && request.active() != user.isActive()) {
            if (self) {
                throw new ConflictException("You cannot deactivate your own account.");
            }
            if (!request.active() && user.getRole() == AdminRole.ADMIN) {
                ensureAnotherActiveAdmin();
            }
            user.setActive(request.active());
            // Ends any session the account still has open.
            user.setCredentialsChangedAt(Instant.now());
        }
        if (request.password() != null) {
            user.setPasswordHash(passwordEncoder.encode(request.password()));
            user.setCredentialsChangedAt(Instant.now());
        }
        return StaffMapper.toDto(users.saveAndFlush(user));
    }

    /** Checks the current password, then stores the new one (this ends all existing sessions). */
    @Transactional
    public AdminUser changeOwnPassword(long userId, String currentPassword, String newPassword) {
        AdminUser user = load(userId);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new InvalidFieldException("currentPassword", "Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setCredentialsChangedAt(Instant.now());
        return users.saveAndFlush(user);
    }

    private void ensureAnotherActiveAdmin() {
        if (users.countByRoleAndActiveTrue(AdminRole.ADMIN) <= 1) {
            throw new ConflictException("At least one active administrator is required.");
        }
    }

    private AdminUser load(long id) {
        return users.findById(id).orElseThrow(() -> new ResourceNotFoundException("Staff member not found"));
    }

    private static String clean(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }
}
