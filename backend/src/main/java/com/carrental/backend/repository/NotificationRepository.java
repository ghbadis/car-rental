package com.carrental.backend.repository;

import com.carrental.backend.entity.Notification;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("select n from Notification n order by n.createdAt desc, n.id desc")
    List<Notification> findLatest(Pageable pageable);

    long countByReadAtIsNull();

    @Modifying
    @Query("update Notification n set n.readAt = :now where n.readAt is null")
    int markAllRead(@Param("now") Instant now);

    @Query("select n.booking.id from Notification n where n.booking.id is not null and n.id = :id")
    Long bookingIdOf(@Param("id") Long id);
}
