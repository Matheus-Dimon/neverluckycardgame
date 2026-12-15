package com.neverlucky.login.repository;

import com.neverlucky.login.model.SupporterPeriod;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SupporterPeriodRepository extends JpaRepository<SupporterPeriod, Long> {

    List<SupporterPeriod> findByUserIdOrderByStartsAt(Long userId);

    Optional<SupporterPeriod> findByOrderId(Long orderId);

    /** Everyone who supported and was not refunded, by when they first did. */
    @Query("SELECT p.userId FROM SupporterPeriod p WHERE p.status <> :refunded GROUP BY p.userId ORDER BY MIN(p.startsAt)")
    List<Long> supporters(@Param("refunded") SupporterPeriod.Status refunded);
}
