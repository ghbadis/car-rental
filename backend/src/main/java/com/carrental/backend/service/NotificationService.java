package com.carrental.backend.service;

import com.carrental.backend.config.CompanyProperties;
import com.carrental.backend.config.NotificationProperties;
import com.carrental.backend.dto.admin.NotificationDto;
import com.carrental.backend.dto.admin.NotificationsResponse;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.Notification;
import com.carrental.backend.entity.NotificationType;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Back-office notifications (stored, shown in the admin bell) plus optional e-mails.
 * A scheduled job sends the "pickup tomorrow" reminders and the late-return alerts.
 */
@Service
@RequiredArgsConstructor
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("EEE d MMM yyyy 'at' HH:mm", Locale.ENGLISH);
    private static final int LIST_LIMIT = 50;

    private final NotificationRepository notifications;
    private final BookingRepository bookings;
    private final Mailer mailer;
    private final NotificationProperties properties;
    private final CompanyProperties company;

    // ---------------------------------------------------------------- events

    /** A customer submitted a booking request (called inside the booking transaction). */
    public void bookingCreated(Booking b) {
        String title = "New booking " + b.getReference();
        String message = b.getFirstName() + " " + b.getLastName() + " requested the "
                + AdminMapper.carTitle(b.getCar()) + " from " + b.getPickupAt().format(WHEN)
                + " to " + b.getReturnAt().format(WHEN) + ".";
        create(NotificationType.BOOKING_CREATED, title, message, b, b.getCar());
        mailStaff(title, message + "\n\nOpen the back office to confirm or cancel it.");
    }

    public void incidentReported(Car car, Booking booking, String incidentTitle) {
        create(NotificationType.INCIDENT_REPORTED, "Incident on " + AdminMapper.carTitle(car),
                incidentTitle, booking, car);
    }

    // ---------------------------------------------------------------- scheduled checks

    @Scheduled(fixedDelayString = "${app.notifications.check-interval:10m}", initialDelayString = "30s")
    @Transactional
    public void runScheduledChecks() {
        LocalDateTime now = LocalDateTime.now();
        sendPickupReminders(now);
        reportLateReturns(now);
    }

    void sendPickupReminders(LocalDateTime now) {
        Duration ahead = properties.reminderBefore();
        for (Booking b : bookings.findPickupsToRemind(now, now.plus(ahead))) {
            String title = "Pickup soon: " + b.getReference();
            String message = AdminMapper.carTitle(b.getCar()) + " will be picked up by " + b.getFirstName() + " "
                    + b.getLastName() + " on " + b.getPickupAt().format(WHEN) + " at " + b.getPickupLocation() + ".";
            create(NotificationType.PICKUP_REMINDER, title, message, b, b.getCar());
            mailer.send(b.getEmail(), "Reminder: your car rental " + b.getReference(),
                    "Hello " + b.getFirstName() + ",\n\nThis is a reminder that your "
                            + AdminMapper.carTitle(b.getCar()) + " is ready for pickup on "
                            + b.getPickupAt().format(WHEN) + " at " + b.getPickupLocation() + ".\n"
                            + "Please bring your driving licence and ID document.\n\n"
                            + "Booking reference: " + b.getReference() + "\n\n" + company.name());
            b.setReminderSentAt(Instant.now());
        }
    }

    void reportLateReturns(LocalDateTime now) {
        for (Booking b : bookings.findLateNotNotified(now)) {
            String title = "Late return: " + b.getReference();
            String message = AdminMapper.carTitle(b.getCar()) + " rented by " + b.getFirstName() + " "
                    + b.getLastName() + " (" + b.getPhone() + ") was due back on " + b.getReturnAt().format(WHEN) + ".";
            create(NotificationType.LATE_RETURN, title, message, b, b.getCar());
            mailStaff(title, message);
            b.setLateNotifiedAt(Instant.now());
        }
    }

    // ---------------------------------------------------------------- reading

    @Transactional(readOnly = true)
    public NotificationsResponse latest() {
        var items = notifications.findLatest(PageRequest.of(0, LIST_LIMIT)).stream()
                .map(n -> new NotificationDto(n.getId(), n.getType(), n.getTitle(), n.getMessage(),
                        n.getBooking() == null ? null : n.getBooking().getId(),
                        n.getCar() == null ? null : n.getCar().getId(),
                        n.getCreatedAt(), n.getReadAt() != null))
                .toList();
        return new NotificationsResponse(notifications.countByReadAtIsNull(), items);
    }

    @Transactional
    public void markRead(Long id) {
        Notification n = notifications.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (n.getReadAt() == null) {
            n.setReadAt(Instant.now());
        }
    }

    @Transactional
    public void markAllRead() {
        notifications.markAllRead(Instant.now());
    }

    // ---------------------------------------------------------------- helpers

    private void create(NotificationType type, String title, String message, Booking booking, Car car) {
        Notification n = new Notification();
        n.setType(type);
        n.setTitle(truncate(title, 150));
        n.setMessage(truncate(message, 500));
        n.setBooking(booking);
        n.setCar(car);
        notifications.save(n);
        log.info("Notification {}: {}", type, title);
    }

    private void mailStaff(String subject, String body) {
        if (StringUtils.hasText(properties.adminEmail())) {
            mailer.send(properties.adminEmail(), "[" + company.name() + "] " + subject, body);
        }
    }

    private static String truncate(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max - 1) + "…";
    }
}
