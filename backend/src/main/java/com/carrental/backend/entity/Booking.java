package com.carrental.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20, updatable = false)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "car_id", nullable = false)
    private Car car;

    @Column(name = "first_name", nullable = false, length = 60)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 60)
    private String lastName;

    @Column(nullable = false, length = 120)
    private String email;

    @Column(nullable = false, length = 30)
    private String phone;

    /** CIN or passport number - never exposed through public APIs. */
    @Column(name = "id_document_number", length = 30)
    private String idDocumentNumber;

    @Column(name = "pickup_at", nullable = false)
    private LocalDateTime pickupAt;

    @Column(name = "return_at", nullable = false)
    private LocalDateTime returnAt;

    @Column(name = "pickup_location", nullable = false, length = 120)
    private String pickupLocation;

    @Column(name = "return_location", nullable = false, length = 120)
    private String returnLocation;

    @Column(name = "rental_days", nullable = false)
    private Integer rentalDays;

    @Column(name = "daily_rate", nullable = false, precision = 10, scale = 2)
    private BigDecimal dailyRate;

    @Column(name = "total_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalPrice;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BookingStatus status = BookingStatus.PENDING;

    /** Real handover / return times, recorded by staff. */
    @Column(name = "actual_pickup_at")
    private LocalDateTime actualPickupAt;

    @Column(name = "actual_return_at")
    private LocalDateTime actualReturnAt;

    /** Odometer readings at handover and at return (km). */
    @Column(name = "start_mileage")
    private Integer startMileage;

    @Column(name = "end_mileage")
    private Integer endMileage;

    @Column(name = "reminder_sent_at")
    private Instant reminderSentAt;

    @Column(name = "late_notified_at")
    private Instant lateNotifiedAt;

    /** Staff member who made the latest status change (null while untouched). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "status_changed_by_id")
    private AdminUser statusChangedBy;

    @Column(name = "status_changed_at")
    private Instant statusChangedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = updatedAt = Instant.now();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    /** Kilometres driven during the rental, once both readings are known. */
    public Integer getDistanceKm() {
        return startMileage != null && endMileage != null ? endMileage - startMileage : null;
    }
}
