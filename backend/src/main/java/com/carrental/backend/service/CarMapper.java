package com.carrental.backend.service;

import com.carrental.backend.dto.BrandDto;
import com.carrental.backend.dto.CarDetailDto;
import com.carrental.backend.dto.CarSummaryDto;
import com.carrental.backend.dto.CategoryDto;
import com.carrental.backend.entity.Brand;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.Category;

import java.util.List;

final class CarMapper {

    private CarMapper() {
    }

    static BrandDto toDto(Brand b) {
        return new BrandDto(b.getId(), b.getName(), b.getSlug(), b.getCountry());
    }

    static CategoryDto toDto(Category c) {
        return new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDescription());
    }

    static CarSummaryDto toSummary(Car c) {
        return new CarSummaryDto(
                c.getId(), toDto(c.getBrand()), toDto(c.getCategory()),
                c.getModel(), c.getTrimLevel(), c.getYear(), c.getPricePerDay(),
                c.getSeats(), c.getTransmission(), c.getFuelType(), c.getEngine(),
                c.getAvailability(), c.getRating(), c.getReviewCount(), c.isFeatured(),
                c.getMainImageUrl());
    }

    static CarDetailDto toDetail(Car c, int maxRentalDays) {
        List<String> images = c.getImages().isEmpty() ? List.of(c.getMainImageUrl()) : List.copyOf(c.getImages());
        return new CarDetailDto(
                c.getId(), toDto(c.getBrand()), toDto(c.getCategory()),
                c.getModel(), c.getTrimLevel(), c.getYear(), c.getPricePerDay(),
                c.getSeats(), c.getDoors(), c.getTransmission(), c.getFuelType(), c.getEngine(),
                c.getHorsepower(), c.getLuggageCapacity(), c.getColor(), c.isAirConditioning(),
                c.getAvailability(), c.getRating(), c.getReviewCount(), c.isFeatured(),
                c.getDescription(), c.getMainImageUrl(), images, List.copyOf(c.getFeatures()),
                new CarDetailDto.RentalConditionsDto(
                        c.getDepositAmount(), c.getMinDriverAge(), c.getMileageLimitKm(), maxRentalDays));
    }
}
