package com.carrental.backend.dto;

import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.FuelType;
import com.carrental.backend.entity.Transmission;

import java.math.BigDecimal;
import java.util.List;

public record CarDetailDto(
        Long id,
        BrandDto brand,
        CategoryDto category,
        String model,
        String trimLevel,
        int year,
        BigDecimal pricePerDay,
        int seats,
        int doors,
        Transmission transmission,
        FuelType fuelType,
        String engine,
        int horsepower,
        int luggageCapacity,
        String color,
        boolean airConditioning,
        CarAvailability availability,
        BigDecimal rating,
        int reviewCount,
        boolean featured,
        String description,
        String mainImageUrl,
        List<String> images,
        List<String> features,
        RentalConditionsDto rentalConditions
) {
    public record RentalConditionsDto(
            BigDecimal depositAmount,
            int minDriverAge,
            /* null = unlimited mileage */
            Integer mileageLimitKmPerDay,
            int maxRentalDays
    ) {
    }
}
