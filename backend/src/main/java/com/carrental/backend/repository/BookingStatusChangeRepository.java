package com.carrental.backend.repository;

import com.carrental.backend.entity.BookingStatusChange;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingStatusChangeRepository extends JpaRepository<BookingStatusChange, Long> {

    @EntityGraph(attributePaths = "changedBy")
    List<BookingStatusChange> findByBookingIdOrderByChangedAtAscIdAsc(Long bookingId);
}
