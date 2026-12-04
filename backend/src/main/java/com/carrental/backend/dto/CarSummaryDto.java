package com.carrental.backend.dto;

import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.FuelType;
import com.carrental.backend.entity.Transmission;

import java.math.BigDecimal;

/** Lightweight representation used by catalogue grids and featured lists. */
public record CarSummaryDto(
        Long id,
        BrandDto brand,
        CategoryDto category,
        String model,
        String trimLevel,
        int year,
        BigDecimal pricePerDay,
        int seats,
        Transmission transmission,
        FuelType fuelType,
        String engine,
        CarAvailability availability,
        BigDecimal rating,
        int reviewCount,
        boolean featured,
        String mainImageUrl
) {
}
