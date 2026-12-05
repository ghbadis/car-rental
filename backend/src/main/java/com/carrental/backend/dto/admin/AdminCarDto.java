package com.carrental.backend.dto.admin;

import com.carrental.backend.dto.BrandDto;
import com.carrental.backend.dto.CategoryDto;
import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.FuelType;
import com.carrental.backend.entity.Transmission;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record AdminCarDto(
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
        OperationalStatus operationalStatus,
        boolean featured,
        String description,
        String mainImageUrl,
        List<String> images,
        List<String> features,
        BigDecimal depositAmount,
        int minDriverAge,
        Integer mileageLimitKm,
        String plateNumber,
        int currentMileage,
        LocalDate nextServiceDate,
        Integer nextServiceMileage,
        BigDecimal rating,
        int reviewCount
) {
}
