package com.neverlucky.login.repository;

import com.neverlucky.login.model.PlayerProgress;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlayerProgressRepository extends JpaRepository<PlayerProgress, Long> {
}
