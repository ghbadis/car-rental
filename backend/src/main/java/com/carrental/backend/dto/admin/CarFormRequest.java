package com.carrental.backend.dto.admin;

import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.FuelType;
import com.carrental.backend.entity.Transmission;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Create or fully update a car (photos are managed separately). */
public record CarFormRequest(
        @NotNull(message = "Brand is required") Long brandId,
        @NotNull(message = "Category is required") Long categoryId,
        @NotBlank(message = "Model is required") @Size(max = 80) String model,
        @Size(max = 80) String trimLevel,
        @NotNull(message = "Year is required") @Min(value = 1990, message = "From 1990") @Max(value = 2100) Integer year,
        @NotNull(message = "Price is required") @DecimalMin(value = "1.00", message = "At least 1")
        @Digits(integer = 8, fraction = 2) BigDecimal pricePerDay,
        @NotNull @Min(1) @Max(20) Integer seats,
        @NotNull @Min(1) @Max(6) Integer doors,
        @NotNull(message = "Transmission is required") Transmission transmission,
        @NotNull(message = "Fuel type is required") FuelType fuelType,
        @NotBlank(message = "Engine is required") @Size(max = 40) String engine,
        @NotNull @Min(1) @Max(2000) Integer horsepower,
        @NotNull @Min(0) @Max(5000) Integer luggageCapacity,
        @NotBlank(message = "Color is required") @Size(max = 40) String color,
        boolean airConditioning,
        @NotNull CarAvailability availability,
        boolean featured,
        @NotBlank(message = "Description is required") @Size(max = 5000) String description,
        @NotNull @DecimalMin(value = "0") @Digits(integer = 8, fraction = 2) BigDecimal depositAmount,
        @NotNull @Min(18) @Max(99) Integer minDriverAge,
        @Min(value = 1, message = "Leave empty for unlimited") Integer mileageLimitKm,
        @Size(max = 30, message = "At most 30 features") List<@NotBlank @Size(max = 80) String> features,
        @Size(max = 20) String plateNumber,
        @NotNull(message = "Mileage is required") @Min(0) @Max(2_000_000) Integer currentMileage,
        LocalDate nextServiceDate,
        @Min(0) Integer nextServiceMileage
) {
}
