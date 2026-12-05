package com.carrental.backend.config;

import com.carrental.backend.security.StaffAuthorities;
import com.carrental.backend.security.StaffJwtAuthenticationConverter;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.util.StringUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.List;

/**
 * Two filter chains:
 * <ul>
 *   <li>{@code /api/admin/**}: back office (staff accounts stored in admin_users), authenticated with a
 *       short-lived HS256 bearer token obtained from {@code POST /api/admin/auth/login}.</li>
 *   <li>everything else: the anonymous public API; only the listed endpoints are reachable.</li>
 * </ul>
 */
@Configuration
@EnableConfigurationProperties({CorsProperties.class, BookingProperties.class, AdminProperties.class})
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

    @Bean
    @Order(1)
    SecurityFilterChain adminApiSecurity(HttpSecurity http, StaffJwtAuthenticationConverter jwtConverter)
            throws Exception {
        http
                .securityMatcher("/api/admin/**")
                // Bearer token in the Authorization header (no cookies) -> no CSRF exposure.
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> {})
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(h -> h
                        .contentTypeOptions(c -> {})
                        .frameOptions(f -> f.deny()))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/api/admin/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/admin/auth/login").permitAll()
                        // Staff accounts: administrators only.
                        .requestMatchers("/api/admin/users", "/api/admin/users/**").hasAuthority(StaffAuthorities.ADMIN)
                        // Deleting cars and payments: administrators only.
                        .requestMatchers(HttpMethod.DELETE, "/api/admin/cars/*", "/api/admin/payments/*")
                        .hasAuthority(StaffAuthorities.ADMIN)
                        .anyRequest().hasAuthority(StaffAuthorities.STAFF))
                .oauth2ResourceServer(rs -> rs.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter)))
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)));
        return http.build();
    }

    @Bean
    @Order(2)
    SecurityFilterChain publicApiSecurity(HttpSecurity http) throws Exception {
        http
                // Stateless JSON API without cookies/sessions -> CSRF tokens are not applicable.
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> {})
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(h -> h
                        .contentTypeOptions(c -> {})
                        .frameOptions(f -> f.deny()))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/api/**").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/cars", "/api/cars/featured", "/api/cars/*", "/api/cars/*/booked-periods",
                                "/api/categories", "/api/brands",
                                "/api/bookings/*").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/bookings").permitAll()
                        // Car photos uploaded from the back office.
                        .requestMatchers(HttpMethod.GET, "/uploads/cars/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        .anyRequest().denyAll());
        return http.build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    AuthenticationManager adminAuthenticationManager(UserDetailsService users, PasswordEncoder encoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(encoder);
        return new ProviderManager(provider);
    }

    @Bean
    SecretKey adminJwtKey(AdminProperties props) {
        byte[] secret;
        if (StringUtils.hasText(props.jwtSecret())) {
            secret = props.jwtSecret().getBytes(StandardCharsets.UTF_8);
            if (secret.length < 32) {
                throw new IllegalStateException("ADMIN_JWT_SECRET must be at least 32 characters long");
            }
        } else {
            log.warn("ADMIN_JWT_SECRET is not set: using a random key, admin sessions end on restart.");
            secret = new byte[32];
            new SecureRandom().nextBytes(secret);
        }
        return new SecretKeySpec(secret, "HmacSHA256");
    }

    @Bean
    JwtEncoder adminJwtEncoder(SecretKey adminJwtKey) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(adminJwtKey));
    }

    @Bean
    JwtDecoder adminJwtDecoder(SecretKey adminJwtKey) {
        return NimbusJwtDecoder.withSecretKey(adminJwtKey).macAlgorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(CorsProperties props) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(props.allowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Content-Type", "Accept", "Authorization"));
        config.setExposedHeaders(List.of("Retry-After", "Content-Disposition"));
        config.setAllowCredentials(false);
        config.setMaxAge(Duration.ofHours(1));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
