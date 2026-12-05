package com.carrental.backend.repository;

import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.CarAvailability;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CarRepository extends JpaRepository<Car, Long>, JpaSpecificationExecutor<Car> {

    @EntityGraph(attributePaths = {"brand", "category", "images", "features"})
    @Query("select c from Car c where c.id = :id")
    Optional<Car> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("select c from Car c where c.featured = true and c.archived = false order by c.rating desc nulls last, c.reviewCount desc")
    List<Car> findFeatured(Pageable pageable);

    /**
     * Locks the car row for the duration of the booking transaction so that two
     * concurrent requests for the same vehicle are checked for overlaps one after the other.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Car c where c.id = :id")
    Optional<Car> findByIdForUpdate(@Param("id") Long id);

    long countByAvailabilityAndArchivedFalse(CarAvailability availability);

    long countByArchivedFalse();

    boolean existsByPlateNumberIgnoreCase(String plateNumber);

    boolean existsByPlateNumberIgnoreCaseAndIdNot(String plateNumber, Long id);

    @Query("""
            select count(c) from Car c
            where c.archived = false and c.nextServiceDate is not null and c.nextServiceDate <= :date
            """)
    long countServiceDueBefore(@Param("date") java.time.LocalDate date);
}
