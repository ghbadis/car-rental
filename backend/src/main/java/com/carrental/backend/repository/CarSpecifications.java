package com.carrental.backend.repository;

import com.carrental.backend.entity.Brand;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.Category;
import com.carrental.backend.entity.FuelType;
import com.carrental.backend.entity.Transmission;
import jakarta.persistence.criteria.Join;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.Locale;

/** Composable JPA criteria used by the public catalogue filters. */
public final class CarSpecifications {

    /** Escape character for LIKE patterns (avoids user input acting as wildcards). */
    private static final char ESCAPE = '!';

    private CarSpecifications() {
    }

    public static Specification<Car> all() {
        return (root, query, cb) -> cb.conjunction();
    }

    public static Specification<Car> notArchived() {
        return (root, query, cb) -> cb.isFalse(root.get("archived"));
    }

    public static Specification<Car> search(String term) {
        String pattern = "%" + escapeLike(term.trim().toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> {
            Join<Car, Brand> brand = root.join("brand");
            return cb.or(
                    cb.like(cb.lower(root.get("model")), pattern, ESCAPE),
                    cb.like(cb.lower(brand.get("name")), pattern, ESCAPE),
                    cb.like(cb.lower(cb.concat(cb.concat(brand.get("name"), " "), root.get("model"))), pattern, ESCAPE));
        };
    }

    /** Back office search: brand, model or plate number. */
    public static Specification<Car> adminSearch(String term) {
        String pattern = "%" + escapeLike(term.trim().toLowerCase(Locale.ROOT)) + "%";
        Specification<Car> plate = (root, query, cb) ->
                cb.like(cb.lower(cb.coalesce(root.<String>get("plateNumber"), "")), pattern, ESCAPE);
        return search(term).or(plate);
    }

    public static Specification<Car> categorySlug(String slug) {
        return (root, query, cb) -> {
            Join<Car, Category> category = root.join("category");
            return cb.equal(category.get("slug"), slug.toLowerCase(Locale.ROOT));
        };
    }

    public static Specification<Car> brandSlugs(Collection<String> slugs) {
        return (root, query, cb) -> {
            Join<Car, Brand> brand = root.join("brand");
            return brand.get("slug").in(slugs.stream().map(s -> s.toLowerCase(Locale.ROOT)).toList());
        };
    }

    public static Specification<Car> transmission(Transmission transmission) {
        return (root, query, cb) -> cb.equal(root.get("transmission"), transmission);
    }

    public static Specification<Car> fuelTypes(Collection<FuelType> fuelTypes) {
        return (root, query, cb) -> root.get("fuelType").in(fuelTypes);
    }

    public static Specification<Car> minPrice(BigDecimal min) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("pricePerDay"), min);
    }

    public static Specification<Car> maxPrice(BigDecimal max) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("pricePerDay"), max);
    }

    public static Specification<Car> availability(CarAvailability availability) {
        return (root, query, cb) -> cb.equal(root.get("availability"), availability);
    }

    private static String escapeLike(String value) {
        String esc = String.valueOf(ESCAPE);
        return value.replace(esc, esc + esc).replace("%", esc + "%").replace("_", esc + "_");
    }
}
