package com.carrental.backend.dto;

import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.FuelType;
import com.carrental.backend.entity.Transmission;

import java.math.BigDecimal;
import java.util.List;

/** Query parameters accepted by GET /api/cars. All fields are optional. */
public record CarSearchCriteria(
        String search,
        String category,
        List<String> brands,
        Transmission transmission,
        List<FuelType> fuelTypes,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        CarAvailability availability,
        CarSort sort
) {
    public enum CarSort {
        POPULARITY,
        PRICE_ASC,
        PRICE_DESC,
        RATING,
        NEWEST
    }
}
