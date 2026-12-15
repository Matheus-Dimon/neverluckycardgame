package com.neverlucky.login.repository;

import com.neverlucky.login.model.AnalyticsEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface AnalyticsEventRepository extends JpaRepository<AnalyticsEvent, Long> {

    List<AnalyticsEvent> findByOccurredOnBetween(LocalDate from, LocalDate to);

    long countByName(String name);
}
