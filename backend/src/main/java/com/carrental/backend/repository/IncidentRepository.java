package com.carrental.backend.repository;

import com.carrental.backend.entity.Incident;
import com.carrental.backend.entity.IncidentStatus;
import com.carrental.backend.entity.IncidentType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface IncidentRepository extends JpaRepository<Incident, Long> {

    @EntityGraph(attributePaths = {"car", "car.brand", "booking", "reportedBy", "resolvedBy"})
    @Query(value = """
            select i from Incident i
            where (:status is null or i.status = :status)
              and (:type is null or i.type = :type)
              and (:carId is null or i.car.id = :carId)
            """,
            countQuery = """
            select count(i) from Incident i
            where (:status is null or i.status = :status)
              and (:type is null or i.type = :type)
              and (:carId is null or i.car.id = :carId)
            """)
    Page<Incident> search(@Param("status") IncidentStatus status, @Param("type") IncidentType type,
                          @Param("carId") Long carId, Pageable pageable);

    @EntityGraph(attributePaths = {"car", "car.brand", "booking", "reportedBy", "resolvedBy"})
    @Query("select i from Incident i where i.id = :id")
    Optional<Incident> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"car", "car.brand", "booking", "reportedBy", "resolvedBy"})
    List<Incident> findByCarIdOrderByReportedAtDesc(Long carId);

    @EntityGraph(attributePaths = {"car", "car.brand", "booking", "reportedBy", "resolvedBy"})
    List<Incident> findByBookingIdOrderByReportedAtDesc(Long bookingId);

    long countByStatusNot(IncidentStatus status);
}
