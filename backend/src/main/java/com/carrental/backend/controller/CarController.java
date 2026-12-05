package com.carrental.backend.controller;

import com.carrental.backend.dto.BookedPeriodDto;
import com.carrental.backend.dto.CarDetailDto;
import com.carrental.backend.dto.CarSearchCriteria;
import com.carrental.backend.dto.CarSummaryDto;
import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.FuelType;
import com.carrental.backend.entity.Transmission;
import com.carrental.backend.service.CarService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/cars")
@RequiredArgsConstructor
@Validated
public class CarController {

    private final CarService carService;

    /**
     * Paginated, filterable catalogue.
     * Example: /api/cars?search=bmw&category=suv&brand=audi&brand=bmw&transmission=AUTOMATIC
     *          &fuelType=DIESEL&minPrice=50&maxPrice=150&availability=AVAILABLE&sort=PRICE_ASC&page=0&size=9
     */
    @GetMapping
    public PageResponse<CarSummaryDto> search(
            @RequestParam(required = false) @Size(max = 80) String search,
            @RequestParam(required = false) @Size(max = 60) String category,
            @RequestParam(name = "brand", required = false) @Size(max = 20) List<String> brands,
            @RequestParam(required = false) Transmission transmission,
            @RequestParam(name = "fuelType", required = false) List<FuelType> fuelTypes,
            @RequestParam(required = false) @PositiveOrZero BigDecimal minPrice,
            @RequestParam(required = false) @PositiveOrZero BigDecimal maxPrice,
            @RequestParam(required = false) CarAvailability availability,
            @RequestParam(required = false) CarSearchCriteria.CarSort sort,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "9") @Min(1) @Max(CarService.MAX_PAGE_SIZE) int size) {
        CarSearchCriteria criteria = new CarSearchCriteria(
                search, category, brands, transmission, fuelTypes, minPrice, maxPrice, availability, sort);
        return carService.search(criteria, page, size);
    }

    @GetMapping("/featured")
    public List<CarSummaryDto> featured() {
        return carService.getFeatured();
    }

    @GetMapping("/{id}")
    public CarDetailDto byId(@PathVariable Long id) {
        return carService.getById(id);
    }

    @GetMapping("/{id}/booked-periods")
    public List<BookedPeriodDto> bookedPeriods(@PathVariable Long id) {
        return carService.bookedPeriods(id);
    }
}
