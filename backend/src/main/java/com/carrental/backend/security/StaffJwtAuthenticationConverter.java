package com.carrental.backend.security;

import com.carrental.backend.entity.AdminUser;
import com.carrental.backend.repository.AdminUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Turns a valid admin token into an authentication, re-checking the account on every request:
 * a deactivated account, or a token issued before the last password change, is rejected (401),
 * and the role always comes from the database.
 */
@Component
@RequiredArgsConstructor
public class StaffJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    public static final String USER_ID_CLAIM = "uid";

    private final AdminUserRepository users;

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Object claim = jwt.getClaim(USER_ID_CLAIM);
        if (!(claim instanceof Number id)) {
            throw new DisabledException("Invalid token");
        }
        AdminUser user = users.findById(id.longValue())
                .filter(AdminUser::isActive)
                .orElseThrow(() -> new DisabledException("Account disabled"));
        Instant issuedAt = jwt.getIssuedAt();
        if (issuedAt == null
                || issuedAt.isBefore(user.getCredentialsChangedAt().truncatedTo(ChronoUnit.SECONDS))) {
            throw new DisabledException("Session expired");
        }
        return new JwtAuthenticationToken(jwt, StaffAuthorities.of(user.getRole()), user.getUsername());
    }
}
