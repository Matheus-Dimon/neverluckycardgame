package com.neverlucky.login.repository;

import com.neverlucky.login.model.CosmeticTrial;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CosmeticTrialRepository extends JpaRepository<CosmeticTrial, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM CosmeticTrial t WHERE t.token = :token")
    Optional<CosmeticTrial> lockByToken(@Param("token") String token);

    /**
     * Locks every trial of the account on that day, always in the same order: two rewards finishing
     * at once for one player take turns, so the daily cap cannot be passed by asking in parallel.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM CosmeticTrial t WHERE t.userId = :user AND t.day = :day ORDER BY t.id")
    List<CosmeticTrial> lockDay(@Param("user") Long user, @Param("day") LocalDate day);

    List<CosmeticTrial> findByUserIdAndDayOrderById(Long userId, LocalDate day);

    /** The day of a token of this account, read without loading (nor locking) the row. */
    @Query("SELECT t.day FROM CosmeticTrial t WHERE t.token = :token AND t.userId = :user")
    Optional<LocalDate> dayOf(@Param("token") String token, @Param("user") Long user);

    long countByUserIdAndDayAndStatus(Long userId, LocalDate day, CosmeticTrial.Status status);

    long countByUserIdAndDay(Long userId, LocalDate day);

    @Query("SELECT t FROM CosmeticTrial t WHERE t.userId IN :users AND t.status = :status AND t.expiresAt > :now")
    List<CosmeticTrial> findLive(@Param("users") Collection<Long> users, @Param("status") CosmeticTrial.Status status,
                                 @Param("now") Instant now);

    /** The trials going on now for these accounts. */
    default List<CosmeticTrial> activeOf(Collection<Long> users, Instant now) {
        return findLive(users, CosmeticTrial.Status.GRANTED, now);
    }

    @Modifying
    @Query("DELETE FROM CosmeticTrial x WHERE x.userId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
