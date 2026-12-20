package com.neverlucky.login.payments;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ShopOrderRepository extends JpaRepository<ShopOrder, Long> {

    Optional<ShopOrder> findByUserIdAndIdempotencyKey(Long userId, String idempotencyKey);

    Optional<ShopOrder> findByProviderAndProviderRef(String provider, String providerRef);

    /** One change at a time per order: a webhook and a check by the player never cross. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM ShopOrder o WHERE o.id = :id")
    Optional<ShopOrder> lockById(@Param("id") Long id);

    List<ShopOrder> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<ShopOrder> findByUserIdAndProductIdAndStatusIn(Long userId, String productId, Collection<ShopOrder.Status> statuses);

    long countByUserIdAndProductIdAndStatus(Long userId, String productId, ShopOrder.Status status);

    long countByProductIdAndStatus(String productId, ShopOrder.Status status);

    long countByProductIdAndStatusInAndCreatedAtAfter(String productId, Collection<ShopOrder.Status> statuses, Instant after);

    List<ShopOrder> findByProductIdAndStatusOrderByPaidAt(String productId, ShopOrder.Status status);

    List<ShopOrder> findByStatusInAndExpiresAtBefore(Collection<ShopOrder.Status> statuses, Instant before, Pageable page);

    List<ShopOrder> findAllByOrderByCreatedAtDesc(Pageable page);

    List<ShopOrder> findByStatusOrderByCreatedAtDesc(ShopOrder.Status status, Pageable page);

    List<ShopOrder> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable page);

    /** A deleted account: its orders stay for the tax records, without the receipt e-mail. */
    @org.springframework.data.jpa.repository.Modifying
    @Query("UPDATE ShopOrder o SET o.receiptEmail = NULL WHERE o.userId = :userId")
    void forgetEmailOf(@Param("userId") Long userId);
}
