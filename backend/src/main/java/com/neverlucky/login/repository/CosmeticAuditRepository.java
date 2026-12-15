package com.neverlucky.login.repository;

import com.neverlucky.login.model.CosmeticAudit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CosmeticAuditRepository extends JpaRepository<CosmeticAudit, Long> {
    List<CosmeticAudit> findByUserIdOrderByCreatedAtDesc(Long userId);
}
