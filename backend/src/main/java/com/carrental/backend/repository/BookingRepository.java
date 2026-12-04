package com.carrental.backend.repository;

import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @EntityGraph(attributePaths = {"car", "car.brand", "car.category"})
    Optional<Booking> findByReference(String reference);

    boolean existsByReference(String reference);

    /** True when another booking with one of the given statuses overlaps [pickupAt, returnAt). */
    @Query("""
            select count(b) > 0 from Booking b
            where b.car.id = :carId
              and b.status in :statuses
              and b.pickupAt < :returnAt
              and b.returnAt > :pickupAt
            """)
    boolean existsOverlapping(@Param("carId") Long carId,
                              @Param("pickupAt") LocalDateTime pickupAt,
                              @Param("returnAt") LocalDateTime returnAt,
                              @Param("statuses") Collection<BookingStatus> statuses);

    /** Detects an identical pending request (double submit / replay). */
    @Query("""
            select count(b) > 0 from Booking b
            where b.car.id = :carId
              and lower(b.email) = lower(:email)
              and b.pickupAt = :pickupAt
              and b.returnAt = :returnAt
              and b.status = com.carrental.backend.entity.BookingStatus.PENDING
            """)
    boolean existsDuplicatePending(@Param("carId") Long carId,
                                   @Param("email") String email,
                                   @Param("pickupAt") LocalDateTime pickupAt,
                                   @Param("returnAt") LocalDateTime returnAt);
}
