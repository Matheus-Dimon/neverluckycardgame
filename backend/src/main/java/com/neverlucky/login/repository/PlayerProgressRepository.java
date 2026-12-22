package com.neverlucky.login.repository;

import com.neverlucky.login.model.PlayerProgress;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PlayerProgressRepository extends JpaRepository<PlayerProgress, Long> {

    /** Two results of the same player at once are counted one after the other (WinPace). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PlayerProgress p where p.userId = :id")
    Optional<PlayerProgress> lockById(@Param("id") Long id);
}
