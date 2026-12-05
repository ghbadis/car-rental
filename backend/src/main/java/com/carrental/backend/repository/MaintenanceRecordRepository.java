package com.carrental.backend.repository;

import com.carrental.backend.entity.MaintenanceRecord;
import com.carrental.backend.entity.MaintenanceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MaintenanceRecordRepository extends JpaRepository<MaintenanceRecord, Long> {

    @EntityGraph(attributePaths = {"car", "car.brand", "createdBy"})
    @Query(value = """
            select m from MaintenanceRecord m
            where (:status is null or m.status = :status)
              and (:carId is null or m.car.id = :carId)
            """,
            countQuery = """
            select count(m) from MaintenanceRecord m
            where (:status is null or m.status = :status)
              and (:carId is null or m.car.id = :carId)
            """)
    Page<MaintenanceRecord> search(@Param("status") MaintenanceStatus status, @Param("carId") Long carId,
                                   Pageable pageable);

    @EntityGraph(attributePaths = {"car", "car.brand", "createdBy"})
    @Query("select m from MaintenanceRecord m where m.id = :id")
    Optional<MaintenanceRecord> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"car", "car.brand", "createdBy"})
    List<MaintenanceRecord> findByCarIdOrderByScheduledDateDescIdDesc(Long carId);

    long countByStatusInAndScheduledDateLessThanEqual(Collection<MaintenanceStatus> statuses, LocalDate date);

    boolean existsByCarIdAndStatusAndIdNot(Long carId, MaintenanceStatus status, Long id);
}
