package com.neverlucky.login.repository;

import com.neverlucky.login.model.EquippedCosmetic;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface EquippedCosmeticRepository extends JpaRepository<EquippedCosmetic, EquippedCosmetic.Key> {
    List<EquippedCosmetic> findByUserId(Long userId);
    List<EquippedCosmetic> findByUserIdIn(Collection<Long> userIds);

    @Modifying
    @Query("DELETE FROM EquippedCosmetic e WHERE e.userId = :userId AND e.itemId = :itemId")
    void unequipItem(@Param("userId") Long userId, @Param("itemId") String itemId);

    @Modifying
    @Query("DELETE FROM EquippedCosmetic e WHERE e.userId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
