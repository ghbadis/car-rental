package com.carrental.backend.service;

import com.carrental.backend.config.BookingProperties;
import com.carrental.backend.dto.BookedPeriodDto;
import com.carrental.backend.dto.CarDetailDto;
import com.carrental.backend.dto.CarSearchCriteria;
import com.carrental.backend.dto.CarSummaryDto;
import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.entity.Car;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.CarRepository;
import com.carrental.backend.repository.CarSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CarService {

    public static final int MAX_PAGE_SIZE = 48;
    private static final int FEATURED_LIMIT = 6;

    private final CarRepository carRepository;
    private final BookingProperties bookingProperties;
    private final BookingRepository bookingRepository;

    public PageResponse<CarSummaryDto> search(CarSearchCriteria criteria, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        PageRequest pageable = PageRequest.of(safePage, safeSize, toSort(criteria.sort()));
        Page<Car> result = carRepository.findAll(toSpecification(criteria), pageable);
        return PageResponse.from(result, CarMapper::toSummary);
    }

    public List<CarSummaryDto> getFeatured() {
        return carRepository.findFeatured(PageRequest.of(0, FEATURED_LIMIT)).stream()
                .map(CarMapper::toSummary)
                .toList();
    }

    public CarDetailDto getById(Long id) {
        Car car = carRepository.findDetailedById(id)
                .filter(c -> !c.isArchived())
                .orElseThrow(() -> new ResourceNotFoundException("Car not found"));
        return CarMapper.toDetail(car, bookingProperties.maxRentalDays());
    }

    /** Upcoming periods during which the car cannot be booked (no customer data is exposed). */
    public List<BookedPeriodDto> bookedPeriods(Long carId) {
        if (!carRepository.existsById(carId)) {
            throw new ResourceNotFoundException("Car not found");
        }
        return bookingRepository.findBlockingPeriods(carId, BookingService.BLOCKING_STATUSES, LocalDateTime.now())
                .stream()
                .map(b -> new BookedPeriodDto(b.getPickupAt(), b.getReturnAt()))
                .toList();
    }

    private Specification<Car> toSpecification(CarSearchCriteria c) {
        Specification<Car> spec = CarSpecifications.notArchived();
        if (StringUtils.hasText(c.search())) {
            spec = spec.and(CarSpecifications.search(c.search()));
        }
        if (StringUtils.hasText(c.category())) {
            spec = spec.and(CarSpecifications.categorySlug(c.category()));
        }
        if (c.brands() != null && !c.brands().isEmpty()) {
            spec = spec.and(CarSpecifications.brandSlugs(c.brands()));
        }
        if (c.transmission() != null) {
            spec = spec.and(CarSpecifications.transmission(c.transmission()));
        }
        if (c.fuelTypes() != null && !c.fuelTypes().isEmpty()) {
            spec = spec.and(CarSpecifications.fuelTypes(c.fuelTypes()));
        }
        if (c.minPrice() != null) {
            spec = spec.and(CarSpecifications.minPrice(c.minPrice()));
        }
        if (c.maxPrice() != null) {
            spec = spec.and(CarSpecifications.maxPrice(c.maxPrice()));
        }
        if (c.availability() != null) {
            spec = spec.and(CarSpecifications.availability(c.availability()));
        }
        return spec;
    }

    private Sort toSort(CarSearchCriteria.CarSort sort) {
        Sort tieBreaker = Sort.by("id");
        if (sort == null) {
            sort = CarSearchCriteria.CarSort.POPULARITY;
        }
        return switch (sort) {
            case PRICE_ASC -> Sort.by(Sort.Direction.ASC, "pricePerDay").and(tieBreaker);
            case PRICE_DESC -> Sort.by(Sort.Direction.DESC, "pricePerDay").and(tieBreaker);
            case RATING -> Sort.by(Sort.Order.desc("rating").nullsLast(), Sort.Order.desc("reviewCount")).and(tieBreaker);
            case NEWEST -> Sort.by(Sort.Direction.DESC, "year").and(tieBreaker);
            case POPULARITY -> Sort.by(Sort.Order.desc("reviewCount"), Sort.Order.desc("rating").nullsLast()).and(tieBreaker);
        };
    }
}
