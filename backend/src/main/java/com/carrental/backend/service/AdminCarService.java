package com.carrental.backend.service;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.AdminCarDto;
import com.carrental.backend.dto.admin.CarFormRequest;
import com.carrental.backend.dto.admin.CarHistoryDto;
import com.carrental.backend.dto.admin.CarUpdateRequest;
import com.carrental.backend.dto.admin.OperationalStatus;
import com.carrental.backend.dto.admin.RentalHistoryItem;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.exception.ConflictException;
import com.carrental.backend.exception.InvalidFieldException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.BrandRepository;
import com.carrental.backend.repository.CarRepository;
import com.carrental.backend.repository.CarSpecifications;
import com.carrental.backend.repository.CategoryRepository;
import com.carrental.backend.repository.IncidentRepository;
import com.carrental.backend.repository.MaintenanceRecordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Fleet management: CRUD, photos, live status and full vehicle history. */
@Service
@RequiredArgsConstructor
public class AdminCarService {

    public static final int MAX_PHOTOS = 12;

    private final CarRepository carRepository;
    private final BrandRepository brandRepository;
    private final CategoryRepository categoryRepository;
    private final BookingRepository bookingRepository;
    private final MaintenanceRecordRepository maintenanceRepository;
    private final IncidentRepository incidentRepository;
    private final PhotoStorage photoStorage;

    @Transactional(readOnly = true)
    public PageResponse<AdminCarDto> search(String search, CarAvailability availability, int page, int size) {
        Specification<Car> spec = CarSpecifications.notArchived();
        if (StringUtils.hasText(search)) {
            spec = spec.and(CarSpecifications.adminSearch(search));
        }
        if (availability != null) {
            spec = spec.and(CarSpecifications.availability(availability));
        }
        PageRequest pageable = PageRequest.of(Math.max(page, 0),
                Math.min(Math.max(size, 1), AdminBookingService.MAX_PAGE_SIZE), Sort.by("id"));
        Page<Car> result = carRepository.findAll(spec, pageable);
        StatusContext ctx = statusContext();
        return PageResponse.from(result, c -> AdminMapper.car(c, ctx.of(c)));
    }

    @Transactional(readOnly = true)
    public AdminCarDto get(Long id) {
        Car car = loadDetailed(id);
        return AdminMapper.car(car, statusContext().of(car));
    }

    @Transactional
    public AdminCarDto create(CarFormRequest request) {
        Car car = new Car();
        car.setMainImageUrl("");
        apply(car, request);
        car.setReviewCount(0);
        return AdminMapper.car(carRepository.saveAndFlush(car), OperationalStatus.AVAILABLE);
    }

    @Transactional
    public AdminCarDto update(Long id, CarFormRequest request) {
        Car car = loadDetailed(id);
        apply(car, request);
        carRepository.saveAndFlush(car);
        return AdminMapper.car(car, statusContext().of(car));
    }

    /** Quick inline changes from the list (price, availability, featured). */
    @Transactional
    public AdminCarDto quickUpdate(Long id, CarUpdateRequest request) {
        Car car = loadDetailed(id);
        if (request.pricePerDay() != null) {
            car.setPricePerDay(request.pricePerDay());
        }
        if (request.availability() != null) {
            car.setAvailability(request.availability());
        }
        if (request.featured() != null) {
            car.setFeatured(request.featured());
        }
        carRepository.saveAndFlush(car);
        return AdminMapper.car(car, statusContext().of(car));
    }

    /**
     * Deletes a car. A car that already has bookings, maintenance or incidents is archived instead
     * (hidden everywhere, history kept), since its rentals, contracts and invoices must remain available.
     *
     * @return true when the car was permanently deleted, false when it was archived
     */
    @Transactional
    public boolean delete(Long id) {
        Car car = loadDetailed(id);
        boolean hasHistory = bookingRepository.existsByCarId(id)
                || !maintenanceRepository.findByCarIdOrderByScheduledDateDescIdDesc(id).isEmpty()
                || !incidentRepository.findByCarIdOrderByReportedAtDesc(id).isEmpty();
        if (hasHistory) {
            boolean active = bookingRepository.findByCarIdOrderByPickupAtDesc(id).stream()
                    .anyMatch(b -> AdminBookingService.HOLDING.contains(b.getStatus())
                            || b.getStatus() == BookingStatus.PENDING);
            if (active) {
                throw new ConflictException(
                        "This car has pending, confirmed or ongoing bookings. Cancel or complete them first.");
            }
            car.setArchived(true);
            car.setFeatured(false);
            car.setAvailability(CarAvailability.UNAVAILABLE);
            return false;
        }
        List<String> photos = new ArrayList<>(car.getImages());
        photos.add(car.getMainImageUrl());
        carRepository.delete(car);
        afterCommit(() -> photos.forEach(photoStorage::deleteIfOwned));
        return true;
    }

    // ---------------------------------------------------------------- photos

    @Transactional
    public AdminCarDto addPhotos(Long id, List<MultipartFile> files) {
        Car car = loadDetailed(id);
        if (files == null || files.isEmpty()) {
            throw new InvalidFieldException("files", "Select at least one photo");
        }
        if (car.getImages().size() + files.size() > MAX_PHOTOS) {
            throw new InvalidFieldException("files", "A car can have at most " + MAX_PHOTOS + " photos");
        }
        List<String> stored = new ArrayList<>();
        try {
            for (MultipartFile file : files) {
                stored.add(photoStorage.store(file));
            }
        } catch (RuntimeException ex) {
            stored.forEach(photoStorage::deleteIfOwned);
            throw ex;
        }
        car.getImages().addAll(stored);
        syncMainImage(car);
        carRepository.saveAndFlush(car);
        return AdminMapper.car(car, statusContext().of(car));
    }

    @Transactional
    public AdminCarDto reorderPhotos(Long id, List<String> order) {
        Car car = loadDetailed(id);
        Set<String> current = new HashSet<>(car.getImages());
        Set<String> requested = new LinkedHashSet<>(order);
        if (!current.equals(requested)) {
            throw new InvalidFieldException("images", "The list must contain exactly the car's current photos");
        }
        car.getImages().clear();
        car.getImages().addAll(requested);
        syncMainImage(car);
        carRepository.saveAndFlush(car);
        return AdminMapper.car(car, statusContext().of(car));
    }

    @Transactional
    public AdminCarDto deletePhoto(Long id, String url) {
        Car car = loadDetailed(id);
        if (!car.getImages().remove(url)) {
            throw new ResourceNotFoundException("Photo not found");
        }
        syncMainImage(car);
        carRepository.saveAndFlush(car);
        afterCommit(() -> photoStorage.deleteIfOwned(url));
        return AdminMapper.car(car, statusContext().of(car));
    }

    // ---------------------------------------------------------------- history

    @Transactional(readOnly = true)
    public CarHistoryDto history(Long id) {
        Car car = loadDetailed(id);
        List<Booking> bookings = bookingRepository.findByCarIdOrderByPickupAtDesc(id);
        List<RentalHistoryItem> items = bookings.stream().map(AdminMapper::rental).toList();
        long rentals = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.IN_PROGRESS || b.getStatus() == BookingStatus.COMPLETED)
                .count();
        long distance = bookings.stream().map(Booking::getDistanceKm).filter(d -> d != null).mapToLong(Integer::longValue).sum();
        BigDecimal revenue = bookings.stream()
                .filter(b -> EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED)
                        .contains(b.getStatus()))
                .map(Booking::getTotalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CarHistoryDto(
                AdminMapper.car(car, statusContext().of(car)),
                rentals, distance, revenue, items,
                maintenanceRepository.findByCarIdOrderByScheduledDateDescIdDesc(id).stream()
                        .map(AdminMapper::maintenance).toList(),
                incidentRepository.findByCarIdOrderByReportedAtDesc(id).stream().map(AdminMapper::incident).toList());
    }

    // ---------------------------------------------------------------- helpers

    private void apply(Car car, CarFormRequest r) {
        car.setBrand(brandRepository.findById(r.brandId())
                .orElseThrow(() -> new InvalidFieldException("brandId", "Unknown brand")));
        car.setCategory(categoryRepository.findById(r.categoryId())
                .orElseThrow(() -> new InvalidFieldException("categoryId", "Unknown category")));
        String plate = StringUtils.hasText(r.plateNumber()) ? r.plateNumber().trim().toUpperCase(Locale.ROOT) : null;
        if (plate != null && (car.getId() == null
                ? carRepository.existsByPlateNumberIgnoreCase(plate)
                : carRepository.existsByPlateNumberIgnoreCaseAndIdNot(plate, car.getId()))) {
            throw new InvalidFieldException("plateNumber", "Another car already has this plate number");
        }
        car.setModel(clean(r.model()));
        car.setTrimLevel(StringUtils.hasText(r.trimLevel()) ? clean(r.trimLevel()) : null);
        car.setYear(r.year().shortValue());
        car.setPricePerDay(r.pricePerDay());
        car.setSeats(r.seats().shortValue());
        car.setDoors(r.doors().shortValue());
        car.setTransmission(r.transmission());
        car.setFuelType(r.fuelType());
        car.setEngine(clean(r.engine()));
        car.setHorsepower(r.horsepower().shortValue());
        car.setLuggageCapacity(r.luggageCapacity().shortValue());
        car.setColor(clean(r.color()));
        car.setAirConditioning(r.airConditioning());
        car.setAvailability(r.availability());
        car.setFeatured(r.featured());
        car.setDescription(r.description().trim());
        car.setDepositAmount(r.depositAmount());
        car.setMinDriverAge(r.minDriverAge().shortValue());
        car.setMileageLimitKm(r.mileageLimitKm());
        car.setPlateNumber(plate);
        car.setCurrentMileage(r.currentMileage());
        car.setNextServiceDate(r.nextServiceDate());
        car.setNextServiceMileage(r.nextServiceMileage());
        car.getFeatures().clear();
        if (r.features() != null) {
            r.features().stream().map(AdminCarService::clean).filter(StringUtils::hasText).distinct()
                    .forEach(car.getFeatures()::add);
        }
    }

    /** The main photo is always the first one of the gallery (empty when there is none). */
    private static void syncMainImage(Car car) {
        car.setMainImageUrl(car.getImages().isEmpty() ? "" : car.getImages().getFirst());
    }

    private Car loadDetailed(Long id) {
        return carRepository.findDetailedById(id)
                .filter(c -> !c.isArchived())
                .orElseThrow(() -> new ResourceNotFoundException("Car not found"));
    }

    private static String clean(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }

    private static void afterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }

    /** Snapshot of which cars are rented out / reserved right now. */
    private StatusContext statusContext() {
        LocalDateTime now = LocalDateTime.now();
        return new StatusContext(
                new HashSet<>(bookingRepository.findRentedCarIds()),
                new HashSet<>(bookingRepository.findReservedCarIds(now, now.plusHours(24))));
    }

    private record StatusContext(Set<Long> rented, Set<Long> reserved) {
        OperationalStatus of(Car c) {
            if (c.getAvailability() == CarAvailability.MAINTENANCE) {
                return OperationalStatus.MAINTENANCE;
            }
            if (rented.contains(c.getId())) {
                return OperationalStatus.RENTED;
            }
            if (c.getAvailability() == CarAvailability.UNAVAILABLE) {
                return OperationalStatus.UNAVAILABLE;
            }
            return reserved.contains(c.getId()) ? OperationalStatus.RESERVED : OperationalStatus.AVAILABLE;
        }
    }
}
