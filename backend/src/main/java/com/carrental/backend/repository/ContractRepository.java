package com.carrental.backend.repository;

import com.carrental.backend.entity.Contract;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ContractRepository extends JpaRepository<Contract, Long> {

    @EntityGraph(attributePaths = {"booking", "booking.car", "booking.car.brand", "booking.car.category", "issuedBy"})
    Optional<Contract> findByBookingId(Long bookingId);

    boolean existsByBookingId(Long bookingId);

    @EntityGraph(attributePaths = {"booking", "booking.car", "booking.car.brand", "issuedBy"})
    @Query(value = """
            select c from Contract c join c.booking b join b.car car join car.brand br
            where :search is null
               or lower(c.contractNumber) like :search
               or lower(b.reference) like :search
               or lower(concat(b.firstName, ' ', b.lastName)) like :search
               or lower(concat(br.name, ' ', car.model)) like :search
            """,
            countQuery = """
            select count(c) from Contract c join c.booking b join b.car car join car.brand br
            where :search is null
               or lower(c.contractNumber) like :search
               or lower(b.reference) like :search
               or lower(concat(b.firstName, ' ', b.lastName)) like :search
               or lower(concat(br.name, ' ', car.model)) like :search
            """)
    Page<Contract> search(@Param("search") String likePattern, Pageable pageable);
}
