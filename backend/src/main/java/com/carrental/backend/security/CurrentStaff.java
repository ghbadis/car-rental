package com.carrental.backend.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

/** Id of the staff member behind the current admin API request. */
public final class CurrentStaff {

    private CurrentStaff() {
    }

    public static long id() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken token
                && token.getToken().getClaim(StaffJwtAuthenticationConverter.USER_ID_CLAIM) instanceof Number id) {
            return id.longValue();
        }
        throw new IllegalStateException("No authenticated staff member");
    }
}
