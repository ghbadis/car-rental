package com.carrental.backend.repository;

import com.carrental.backend.entity.Payment;
import com.carrental.backend.entity.PaymentKind;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @EntityGraph(attributePaths = "recordedBy")
    List<Payment> findByBookingIdOrderByPaidAtAscIdAsc(Long bookingId);

    @EntityGraph(attributePaths = {"booking", "recordedBy"})
    @Query(value = """
            select p from Payment p join p.booking b
            where (:kind is null or p.kind = :kind)
              and p.paidAt >= :from and p.paidAt < :to
            """,
            countQuery = """
            select count(p) from Payment p
            where (:kind is null or p.kind = :kind)
              and p.paidAt >= :from and p.paidAt < :to
            """)
    Page<Payment> search(@Param("kind") PaymentKind kind, @Param("from") Instant from, @Param("to") Instant to,
                         Pageable pageable);

    @Query("""
            select coalesce(sum(p.amount), 0) from Payment p
            where p.kind in :kinds and p.paidAt >= :from and p.paidAt < :to
            """)
    BigDecimal sumByKindsBetween(@Param("kinds") Collection<PaymentKind> kinds,
                                 @Param("from") Instant from, @Param("to") Instant to);
}
