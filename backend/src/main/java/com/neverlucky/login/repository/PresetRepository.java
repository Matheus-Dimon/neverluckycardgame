package com.neverlucky.login.repository;

import com.neverlucky.login.model.Preset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PresetRepository extends JpaRepository<Preset, Long> {
    List<Preset> findByUserIdOrderBySlot(Long userId);
    Optional<Preset> findByUserIdAndSlot(Long userId, Integer slot);
    void deleteByUserIdAndSlot(Long userId, Integer slot);
}
