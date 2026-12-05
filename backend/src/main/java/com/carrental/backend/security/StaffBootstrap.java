package com.carrental.backend.security;

import com.carrental.backend.config.AdminProperties;
import com.carrental.backend.entity.AdminRole;
import com.carrental.backend.entity.AdminUser;
import com.carrental.backend.repository.AdminUserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Locale;

/**
 * Creates the first administrator from ADMIN_USERNAME / ADMIN_PASSWORD when the
 * admin_users table is empty. Afterwards, accounts are managed from the back office.
 */
@Component
@RequiredArgsConstructor
public class StaffBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StaffBootstrap.class);

    private final AdminUserRepository users;
    private final AdminProperties properties;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.count() > 0) {
            return;
        }
        if (!StringUtils.hasText(properties.password())) {
            log.warn("No back-office account exists yet. Set ADMIN_PASSWORD (and optionally ADMIN_USERNAME) "
                    + "and restart to create the first administrator.");
            return;
        }
        AdminUser admin = new AdminUser();
        admin.setUsername(properties.username().trim().toLowerCase(Locale.ROOT));
        admin.setFullName("Administrator");
        admin.setPasswordHash(properties.password().startsWith("{")
                ? properties.password()            // already encoded, e.g. {bcrypt}$2a$...
                : passwordEncoder.encode(properties.password()));
        admin.setRole(AdminRole.ADMIN);
        users.save(admin);
        log.info("Created the first administrator account '{}'.", admin.getUsername());
    }
}
