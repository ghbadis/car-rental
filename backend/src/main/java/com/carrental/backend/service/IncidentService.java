package com.carrental.backend.service;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.IncidentDto;
import com.carrental.backend.dto.admin.IncidentRequest;
import com.carrental.backend.dto.admin.IncidentUpdateRequest;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.Incident;
import com.carrental.backend.entity.IncidentStatus;
import com.carrental.backend.entity.IncidentType;
import com.carrental.backend.exception.InvalidFieldException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.AdminUserRepository;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.CarRepository;
import com.carrental.backend.repository.IncidentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;

/** Incidents (damage, accident, breakdown) and customer claims. */
@Service
@RequiredArgsConstructor
public class IncidentService {

    private final IncidentRepository incidentRepository;
    private final CarRepository carRepository;
    private final BookingRepository bookingRepository;
    private final AdminUserRepository staffRepository;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public PageResponse<IncidentDto> search(IncidentStatus status, IncidentType type, Long carId, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), AdminBookingService.MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "reportedAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.from(incidentRepository.search(status, type, carId, pageable), AdminMapper::incident);
    }

    @Transactional
    public IncidentDto create(IncidentRequest r, long staffId) {
        Car car = carRepository.findById(r.carId())
                .orElseThrow(() -> new InvalidFieldException("carId", "Unknown car"));
        Booking booking = null;
        if (r.bookingId() != null) {
            booking = bookingRepository.findById(r.bookingId())
                    .orElseThrow(() -> new InvalidFieldException("bookingId", "Unknown booking"));
            if (!booking.getCar().getId().equals(car.getId())) {
                throw new InvalidFieldException("bookingId", "This booking is for another car");
            }
        }
        Incident i = new Incident();
        i.setCar(car);
        i.setBooking(booking);
        i.setType(r.type());
        i.setTitle(r.title().trim());
        i.setDescription(StringUtils.hasText(r.description()) ? r.description().trim() : null);
        i.setCost(r.cost());
        i.setChargedToCustomer(r.chargedToCustomer() && booking != null);
        i.setReportedBy(staffRepository.getReferenceById(staffId));
        incidentRepository.saveAndFlush(i);
        notificationService.incidentReported(car, booking, i.getTitle());
        return AdminMapper.incident(load(i.getId()));
    }

    @Transactional
    public IncidentDto update(Long id, IncidentUpdateRequest r, long staffId) {
        Incident i = load(id);
        if (r.title() != null) {
            i.setTitle(r.title().trim());
        }
        if (r.description() != null) {
            i.setDescription(r.description().trim());
        }
        if (r.cost() != null) {
            i.setCost(r.cost());
        }
        if (r.chargedToCustomer() != null) {
            if (r.chargedToCustomer() && i.getBooking() == null) {
                throw new InvalidFieldException("chargedToCustomer", "Only an incident linked to a booking can be billed");
            }
            i.setChargedToCustomer(r.chargedToCustomer());
        }
        if (r.resolution() != null) {
            i.setResolution(r.resolution().trim());
        }
        if (r.status() != null && r.status() != i.getStatus()) {
            i.setStatus(r.status());
            if (r.status() == IncidentStatus.RESOLVED) {
                i.setResolvedAt(Instant.now());
                i.setResolvedBy(staffRepository.getReferenceById(staffId));
            } else {
                i.setResolvedAt(null);
                i.setResolvedBy(null);
            }
        }
        incidentRepository.saveAndFlush(i);
        return AdminMapper.incident(load(id));
    }

    private Incident load(Long id) {
        return incidentRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Incident not found"));
    }
}
