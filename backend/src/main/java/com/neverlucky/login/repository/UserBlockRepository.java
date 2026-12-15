package com.neverlucky.login.repository;

import com.neverlucky.login.model.UserBlock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserBlockRepository extends JpaRepository<UserBlock, Long> {
    boolean existsByBlockerIdAndBlockedId(Long blockerId, Long blockedId);
    List<UserBlock> findByBlockerIdOrderByCreatedAtDesc(Long blockerId);
    void deleteByBlockerIdAndBlockedId(Long blockerId, Long blockedId);

    @Modifying
    @Query("DELETE FROM UserBlock b WHERE b.blockerId = :userId OR b.blockedId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
