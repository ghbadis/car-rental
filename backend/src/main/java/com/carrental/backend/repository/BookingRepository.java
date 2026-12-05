package com.carrental.backend.repository;

import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long>, JpaSpecificationExecutor<Booking> {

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

    // ---------------------------------------------------------------- admin back office

    @Override
    @EntityGraph(attributePaths = {"car", "car.brand", "car.category", "statusChangedBy"})
    Page<Booking> findAll(Specification<Booking> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"car", "car.brand", "car.category", "statusChangedBy"})
    @Query("select b from Booking b where b.id = :id")
    Optional<Booking> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"car", "car.brand", "car.category", "statusChangedBy"})
    List<Booking> findTop5ByOrderByCreatedAtDesc();

    /** Rows of [BookingStatus, Long]. */
    @Query("select b.status, count(b) from Booking b group by b.status")
    List<Object[]> countGroupedByStatus();

    @Query("select coalesce(sum(b.totalPrice), 0) from Booking b where b.status in :statuses")
    BigDecimal sumTotalPriceByStatusIn(@Param("statuses") Collection<BookingStatus> statuses);

    long countByStatusAndPickupAtBetween(BookingStatus status, LocalDateTime from, LocalDateTime to);

    /** Same as {@link #existsOverlapping} but ignores the booking being updated. */
    @Query("""
            select count(b) > 0 from Booking b
            where b.car.id = :carId
              and b.id <> :excludedId
              and b.status in :statuses
              and b.pickupAt < :returnAt
              and b.returnAt > :pickupAt
            """)
    boolean existsOverlappingExcluding(@Param("carId") Long carId,
                                       @Param("pickupAt") LocalDateTime pickupAt,
                                       @Param("returnAt") LocalDateTime returnAt,
                                       @Param("statuses") Collection<BookingStatus> statuses,
                                       @Param("excludedId") Long excludedId);

    // ---------------------------------------------------------------- fleet operations

    /** Periods during which a car is not bookable (for the public calendar). */
    @Query("""
            select b from Booking b
            where b.car.id = :carId and b.status in :statuses and b.returnAt > :after
            order by b.pickupAt
            """)
    List<Booking> findBlockingPeriods(@Param("carId") Long carId,
                                      @Param("statuses") Collection<BookingStatus> statuses,
                                      @Param("after") LocalDateTime after);

    /** All rentals of one car, newest first (vehicle history). */
    @EntityGraph(attributePaths = {"statusChangedBy"})
    List<Booking> findByCarIdOrderByPickupAtDesc(Long carId);

    boolean existsByCarId(Long carId);

    boolean existsByCarIdAndStatusAndIdNot(Long carId, BookingStatus status, Long id);

    boolean existsByCarIdAndStatus(Long carId, BookingStatus status);

    long countByStatus(BookingStatus status);

    long countByStatusAndReturnAtBefore(BookingStatus status, LocalDateTime before);

    /** Confirmed bookings picking up within the window and not yet reminded. */
    @EntityGraph(attributePaths = {"car", "car.brand"})
    @Query("""
            select b from Booking b
            where b.status = com.carrental.backend.entity.BookingStatus.CONFIRMED
              and b.reminderSentAt is null
              and b.pickupAt > :from and b.pickupAt <= :to
            """)
    List<Booking> findPickupsToRemind(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    /** Rentals still out after their planned return, not yet reported. */
    @EntityGraph(attributePaths = {"car", "car.brand"})
    @Query("""
            select b from Booking b
            where b.status = com.carrental.backend.entity.BookingStatus.IN_PROGRESS
              and b.lateNotifiedAt is null
              and b.returnAt < :now
            """)
    List<Booking> findLateNotNotified(@Param("now") LocalDateTime now);

    /** Car ids currently rented out. */
    @Query("select distinct b.car.id from Booking b where b.status = com.carrental.backend.entity.BookingStatus.IN_PROGRESS")
    List<Long> findRentedCarIds();

    /** Car ids with a confirmed booking that starts within the window or is already running. */
    @Query("""
            select distinct b.car.id from Booking b
            where b.status = com.carrental.backend.entity.BookingStatus.CONFIRMED
              and b.pickupAt <= :until and b.returnAt > :now
            """)
    List<Long> findReservedCarIds(@Param("now") LocalDateTime now, @Param("until") LocalDateTime until);

    // ---------------------------------------------------------------- customers (grouped by e-mail)

    /** Rows: email, firstName, lastName, phone, bookings, spent, lastBookingAt. */
    @Query(value = """
            select lower(b.email), max(b.firstName), max(b.lastName), max(b.phone), count(b),
                   coalesce(sum(case when b.status in (com.carrental.backend.entity.BookingStatus.CONFIRMED,
                                                      com.carrental.backend.entity.BookingStatus.IN_PROGRESS,
                                                      com.carrental.backend.entity.BookingStatus.COMPLETED)
                                     then b.totalPrice else 0 end), 0),
                   max(b.createdAt)
            from Booking b
            where :search is null
               or lower(b.email) like :search
               or lower(concat(b.firstName, ' ', b.lastName)) like :search
               or b.phone like :search
            group by lower(b.email)
            order by max(b.createdAt) desc
            """,
            countQuery = """
            select count(distinct lower(b.email)) from Booking b
            where :search is null
               or lower(b.email) like :search
               or lower(concat(b.firstName, ' ', b.lastName)) like :search
               or b.phone like :search
            """)
    Page<Object[]> findCustomers(@Param("search") String likePattern, Pageable pageable);

    @EntityGraph(attributePaths = {"car", "car.brand", "car.category", "statusChangedBy"})
    @Query("select b from Booking b where lower(b.email) = lower(:email) order by b.pickupAt desc")
    List<Booking> findByEmailIgnoreCase(@Param("email") String email);

    // ---------------------------------------------------------------- reports

    /** Bookings (not cancelled) whose pickup falls in [from, to). */
    @EntityGraph(attributePaths = {"car", "car.brand"})
    @Query("""
            select b from Booking b
            where b.status <> com.carrental.backend.entity.BookingStatus.CANCELLED
              and b.pickupAt >= :from and b.pickupAt < :to
            """)
    List<Booking> findActiveWithPickupBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("select b.status, count(b) from Booking b where b.createdAt >= :from and b.createdAt < :to group by b.status")
    List<Object[]> countByStatusCreatedBetween(@Param("from") java.time.Instant from, @Param("to") java.time.Instant to);
}
