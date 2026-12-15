package com.neverlucky.login.repository;

import com.neverlucky.login.model.SeasonProgress;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface SeasonProgressRepository extends JpaRepository<SeasonProgress, Long> {

    Optional<SeasonProgress> findByUserIdAndSeasonId(Long userId, String seasonId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM SeasonProgress p WHERE p.userId = :userId AND p.seasonId = :seasonId")
    Optional<SeasonProgress> lock(@Param("userId") Long userId, @Param("seasonId") String seasonId);

    @Modifying
    @Query("DELETE FROM SeasonProgress x WHERE x.userId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
