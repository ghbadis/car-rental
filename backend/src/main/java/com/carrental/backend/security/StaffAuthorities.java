package com.carrental.backend.security;

import com.carrental.backend.entity.AdminRole;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

/** STAFF = any active back-office account; ADMIN = may also manage staff accounts. */
public final class StaffAuthorities {

    public static final String STAFF = "STAFF";
    public static final String ADMIN = "ADMIN";

    private StaffAuthorities() {
    }

    public static List<GrantedAuthority> of(AdminRole role) {
        return role == AdminRole.ADMIN
                ? List.of(new SimpleGrantedAuthority(STAFF), new SimpleGrantedAuthority(ADMIN))
                : List.of(new SimpleGrantedAuthority(STAFF));
    }
}
