package com.neverlucky.login.repository;

import com.neverlucky.login.model.SeasonClaim;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SeasonClaimRepository extends JpaRepository<SeasonClaim, Long> {

    List<SeasonClaim> findByUserIdAndSeasonId(Long userId, String seasonId);

    List<SeasonClaim> findByUserIdAndSeasonIdAndTrack(Long userId, String seasonId, String track);

    @Modifying
    @Query("DELETE FROM SeasonClaim x WHERE x.userId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
