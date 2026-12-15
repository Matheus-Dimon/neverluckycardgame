package com.neverlucky.login.repository;

import com.neverlucky.login.model.PlayerReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface PlayerReportRepository extends JpaRepository<PlayerReport, Long> {
    long countByReporterIdAndCreatedAtAfter(Long reporterId, Instant after);
    List<PlayerReport> findTop100ByOrderByCreatedAtDesc();
}
