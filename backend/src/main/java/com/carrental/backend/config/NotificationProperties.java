package com.carrental.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * @param adminEmail     where staff alerts are e-mailed (optional; notifications are always shown in the back office)
 * @param fromEmail      sender address of outgoing e-mails
 * @param reminderBefore how long before pickup the reminder is sent
 */
@ConfigurationProperties(prefix = "app.notifications")
public record NotificationProperties(
        String adminEmail,
        String fromEmail,
        Duration reminderBefore
) {
}
