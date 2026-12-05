package com.carrental.backend.repository;

import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.entity.Brand;
import com.carrental.backend.entity.Car;
import jakarta.persistence.criteria.Join;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.Locale;

/** Filters for the admin booking list. */
public final class BookingSpecifications {

    private static final char ESCAPE = '!';

    private BookingSpecifications() {
    }

    public static Specification<Booking> all() {
        return (root, query, cb) -> cb.conjunction();
    }

    public static Specification<Booking> status(BookingStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    /** Rentals still out after their planned return. */
    public static Specification<Booking> late(LocalDateTime now) {
        return (root, query, cb) -> cb.and(
                cb.equal(root.get("status"), BookingStatus.IN_PROGRESS),
                cb.lessThan(root.get("returnAt"), now));
    }

    public static Specification<Booking> car(Long carId) {
        return (root, query, cb) -> cb.equal(root.get("car").get("id"), carId);
    }

    /** Matches the reference, customer name, email, phone or the car's brand/model. */
    public static Specification<Booking> search(String term) {
        String pattern = "%" + escapeLike(term.trim().toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> {
            Join<Booking, Car> car = root.join("car");
            Join<Car, Brand> brand = car.join("brand");
            return cb.or(
                    cb.like(cb.lower(root.get("reference")), pattern, ESCAPE),
                    cb.like(cb.lower(cb.concat(cb.concat(root.get("firstName"), " "), root.get("lastName"))), pattern, ESCAPE),
                    cb.like(cb.lower(root.get("email")), pattern, ESCAPE),
                    cb.like(root.get("phone"), pattern, ESCAPE),
                    cb.like(cb.lower(cb.concat(cb.concat(brand.get("name"), " "), car.get("model"))), pattern, ESCAPE));
        };
    }

    private static String escapeLike(String value) {
        return value.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }
}
