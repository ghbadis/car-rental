package com.carrental.backend.service;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.MaintenanceDto;
import com.carrental.backend.dto.admin.MaintenanceRequest;
import com.carrental.backend.dto.admin.MaintenanceUpdateRequest;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.entity.MaintenanceRecord;
import com.carrental.backend.entity.MaintenanceStatus;
import com.carrental.backend.exception.ConflictException;
import com.carrental.backend.exception.InvalidFieldException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.AdminUserRepository;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.CarRepository;
import com.carrental.backend.repository.MaintenanceRecordRepository;
import com.carrental.backend.entity.BookingStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;

/**
 * Maintenance operations. Starting one puts the car in MAINTENANCE (not bookable);
 * finishing or cancelling it makes the car available again and can plan the next service.
 */
@Service
@RequiredArgsConstructor
public class MaintenanceService {

    private final MaintenanceRecordRepository maintenanceRepository;
    private final CarRepository carRepository;
    private final BookingRepository bookingRepository;
    private final AdminUserRepository staffRepository;

    @Transactional(readOnly = true)
    public PageResponse<MaintenanceDto> search(MaintenanceStatus status, Long carId, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), AdminBookingService.MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "scheduledDate").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.from(maintenanceRepository.search(status, carId, pageable), AdminMapper::maintenance);
    }

    @Transactional
    public MaintenanceDto create(MaintenanceRequest r, long staffId) {
        Car car = carRepository.findById(r.carId())
                .filter(c -> !c.isArchived())
                .orElseThrow(() -> new InvalidFieldException("carId", "Unknown car"));
        MaintenanceRecord m = new MaintenanceRecord();
        m.setCar(car);
        m.setType(r.type());
        m.setDescription(r.description().trim());
        m.setScheduledDate(r.scheduledDate());
        m.setGarage(StringUtils.hasText(r.garage()) ? r.garage().trim() : null);
        m.setCost(r.cost());
        m.setCreatedBy(staffRepository.getReferenceById(staffId));
        maintenanceRepository.saveAndFlush(m);
        return AdminMapper.maintenance(load(m.getId()));
    }

    @Transactional
    public MaintenanceDto update(Long id, MaintenanceUpdateRequest r) {
        MaintenanceRecord m = load(id);
        Car car = m.getCar();
        if (r.type() != null) {
            m.setType(r.type());
        }
        if (r.description() != null) {
            m.setDescription(r.description().trim());
        }
        if (r.scheduledDate() != null) {
            m.setScheduledDate(r.scheduledDate());
        }
        if (r.garage() != null) {
            m.setGarage(r.garage().isBlank() ? null : r.garage().trim());
        }
        if (r.cost() != null) {
            m.setCost(r.cost());
        }
        if (r.mileage() != null) {
            m.setMileage(r.mileage());
        }
        if (r.completedDate() != null) {
            m.setCompletedDate(r.completedDate());
        }

        if (r.status() != null && r.status() != m.getStatus()) {
            switch (r.status()) {
                case IN_PROGRESS -> {
                    if (bookingRepository.existsByCarIdAndStatus(car.getId(), BookingStatus.IN_PROGRESS)) {
                        throw new ConflictException("The car is currently rented out.");
                    }
                    car.setAvailability(CarAvailability.MAINTENANCE);
                }
                case DONE -> {
                    if (m.getCompletedDate() == null) {
                        m.setCompletedDate(LocalDate.now());
                    }
                    if (m.getMileage() != null && m.getMileage() > car.getCurrentMileage()) {
                        car.setCurrentMileage(m.getMileage());
                    }
                    releaseCar(car, m);
                }
                case CANCELLED -> releaseCar(car, m);
                case SCHEDULED -> {
                    // back to planned: nothing to change on the car
                }
            }
            m.setStatus(r.status());
        }
        if (r.nextServiceDate() != null) {
            car.setNextServiceDate(r.nextServiceDate());
        }
        if (r.nextServiceMileage() != null) {
            car.setNextServiceMileage(r.nextServiceMileage());
        }
        maintenanceRepository.saveAndFlush(m);
        return AdminMapper.maintenance(load(id));
    }

    /** Makes the car available again unless another maintenance is still running on it. */
    private void releaseCar(Car car, MaintenanceRecord finished) {
        if (car.getAvailability() == CarAvailability.MAINTENANCE
                && !maintenanceRepository.existsByCarIdAndStatusAndIdNot(car.getId(), MaintenanceStatus.IN_PROGRESS,
                finished.getId())) {
            car.setAvailability(CarAvailability.AVAILABLE);
        }
    }

    private MaintenanceRecord load(Long id) {
        return maintenanceRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance record not found"));
    }
}
