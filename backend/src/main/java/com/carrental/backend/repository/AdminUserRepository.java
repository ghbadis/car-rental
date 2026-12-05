package com.carrental.backend.repository;

import com.carrental.backend.entity.AdminRole;
import com.carrental.backend.entity.AdminUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AdminUserRepository extends JpaRepository<AdminUser, Long> {

    Optional<AdminUser> findByUsername(String username);

    boolean existsByUsername(String username);

    long countByRoleAndActiveTrue(AdminRole role);

    List<AdminUser> findAllByOrderByActiveDescFullNameAsc();
}
