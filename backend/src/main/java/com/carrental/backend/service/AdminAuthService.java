package com.carrental.backend.service;

import com.carrental.backend.config.AdminProperties;
import com.carrental.backend.dto.admin.LoginResponse;
import com.carrental.backend.dto.admin.StaffDto;
import com.carrental.backend.entity.AdminUser;
import com.carrental.backend.exception.InvalidCredentialsException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.AdminUserRepository;
import com.carrental.backend.security.StaffJwtAuthenticationConverter;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class AdminAuthService {

    static final String ISSUER = "car-rental-admin";

    private final AuthenticationManager authenticationManager;
    private final JwtEncoder jwtEncoder;
    private final AdminProperties properties;
    private final AdminUserRepository users;
    private final StaffService staffService;
    private final BookingRateLimiter loginLimiter;

    public AdminAuthService(AuthenticationManager authenticationManager, JwtEncoder jwtEncoder,
                            AdminProperties properties, AdminUserRepository users, StaffService staffService) {
        this.authenticationManager = authenticationManager;
        this.jwtEncoder = jwtEncoder;
        this.properties = properties;
        this.users = users;
        this.staffService = staffService;
        this.loginLimiter = new BookingRateLimiter(
                properties.loginRateLimit().maxRequests(), properties.loginRateLimit().window(),
                Clock.systemUTC(), "Too many login attempts. Please try again later.");
    }

    @Transactional
    public LoginResponse login(String username, String password, String clientKey) {
        loginLimiter.check(clientKey);
        Authentication auth;
        try {
            auth = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(username.trim(), password));
        } catch (AuthenticationException ex) {
            throw new InvalidCredentialsException();
        }
        AdminUser user = users.findByUsername(auth.getName()).orElseThrow(InvalidCredentialsException::new);
        user.setLastLoginAt(Instant.now());
        return issueToken(users.save(user));
    }

    @Transactional
    public LoginResponse changePassword(long userId, String currentPassword, String newPassword) {
        // A new token is returned because the password change invalidates every existing one.
        return issueToken(staffService.changeOwnPassword(userId, currentPassword, newPassword));
    }

    @Transactional(readOnly = true)
    public StaffDto me(long userId) {
        return users.findById(userId).map(StaffMapper::toDto)
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found"));
    }

    private LoginResponse issueToken(AdminUser user) {
        // JWT times have second precision; the converter compares against the truncated change instant.
        Instant now = Instant.now().truncatedTo(ChronoUnit.SECONDS);
        Instant expiresAt = now.plus(properties.tokenTtl());
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(user.getUsername())
                .issuedAt(now)
                .expiresAt(expiresAt)
                .claim(StaffJwtAuthenticationConverter.USER_ID_CLAIM, user.getId())
                .build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return new LoginResponse(token, expiresAt, StaffMapper.toDto(user));
    }
}
