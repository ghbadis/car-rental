package com.carrental.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Rental agency details printed on contracts and invoices. */
@ConfigurationProperties(prefix = "app.company")
public record CompanyProperties(
        String name,
        String address,
        String phone,
        String email,
        String currencySymbol
) {
}
