package com.carrental.backend.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cars")
@Getter
@Setter
@NoArgsConstructor
public class Car {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_id", nullable = false)
    private Brand brand;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(nullable = false, length = 80)
    private String model;

    @Column(name = "trim_level", length = 80)
    private String trimLevel;

    @Column(name = "manufacture_year", nullable = false)
    private Short year;

    @Column(name = "price_per_day", nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerDay;

    @Column(nullable = false)
    private Short seats;

    @Column(nullable = false)
    private Short doors;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Transmission transmission;

    @Enumerated(EnumType.STRING)
    @Column(name = "fuel_type", nullable = false, length = 20)
    private FuelType fuelType;

    @Column(nullable = false, length = 40)
    private String engine;

    @Column(nullable = false)
    private Short horsepower;

    @Column(name = "luggage_capacity", nullable = false)
    private Short luggageCapacity;

    @Column(nullable = false, length = 40)
    private String color;

    @Column(name = "air_conditioning", nullable = false)
    private boolean airConditioning = true;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CarAvailability availability = CarAvailability.AVAILABLE;

    @Column(precision = 2, scale = 1)
    private BigDecimal rating;

    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    @Column(nullable = false)
    private boolean featured;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "main_image_url", nullable = false, length = 255)
    private String mainImageUrl;

    @Column(name = "deposit_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal depositAmount;

    @Column(name = "min_driver_age", nullable = false)
    private Short minDriverAge;

    /** Daily mileage allowance in km; {@code null} means unlimited. */
    @Column(name = "mileage_limit_km")
    private Integer mileageLimitKm;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "car_images", joinColumns = @JoinColumn(name = "car_id"))
    @OrderColumn(name = "position")
    @Column(name = "image_url", nullable = false, length = 255)
    private List<String> images = new ArrayList<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "car_features", joinColumns = @JoinColumn(name = "car_id"))
    @OrderColumn(name = "position")
    @Column(name = "feature", nullable = false, length = 80)
    private List<String> features = new ArrayList<>();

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

    public boolean isBookable() {
        return availability == CarAvailability.AVAILABLE;
    }
}
