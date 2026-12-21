package com.neverlucky.login.repository;

import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.TalentBuild;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TalentBuildRepository extends JpaRepository<TalentBuild, Long> {

    List<TalentBuild> findByUserId(Long userId);

    Optional<TalentBuild> findByUserIdAndHero(Long userId, Hero hero);

    @Modifying
    @Query("DELETE FROM TalentBuild t WHERE t.userId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
