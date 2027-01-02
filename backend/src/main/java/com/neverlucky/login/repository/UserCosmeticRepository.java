package com.neverlucky.login.repository;

import com.neverlucky.login.model.UserCosmetic;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserCosmeticRepository extends JpaRepository<UserCosmetic, Long> {
    Optional<UserCosmetic> findByUserIdAndItemId(Long userId, String itemId);
    List<UserCosmetic> findByUserIdAndRevokedAtIsNullOrderByGrantedAt(Long userId);
    List<UserCosmetic> findByUserIdInAndRevokedAtIsNull(Collection<Long> userIds);
    boolean existsByUserIdAndItemIdAndRevokedAtIsNull(Long userId, String itemId);
}
