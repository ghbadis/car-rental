package com.carrental.backend.service;

import com.carrental.backend.config.NotificationProperties;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.env.Environment;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/**
 * Sends plain-text e-mails in the background. Does nothing unless SMTP is configured
 * (MAIL_HOST etc., see application.properties): notifications are then only shown in the back office.
 */
@Component
@RequiredArgsConstructor
public class Mailer {

    private static final Logger log = LoggerFactory.getLogger(Mailer.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final NotificationProperties properties;
    private final Environment environment;

    @Async
    public void send(String to, String subject, String body) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null || !StringUtils.hasText(environment.getProperty("spring.mail.host"))
                || !StringUtils.hasText(to)) {
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(properties.fromEmail());
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            sender.send(message);
        } catch (RuntimeException ex) {
            log.warn("Could not send e-mail '{}' to {}: {}", subject, to, ex.getMessage());
        }
    }
}
