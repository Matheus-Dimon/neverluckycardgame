package com.neverlucky.login.repository;

import com.neverlucky.login.model.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    User findByUsername(String username);

    /** Accounts with this username whatever the capitals; key in lowercase (index of V18 in PostgreSQL). */
    @Query("select count(u) from User u where lower(u.username) = :key")
    long countByUsernameKey(@Param("key") String key);

    /** Players whose name, as the others see it, has this in it. */
    @Query("select u from User u where lower(coalesce(u.nickname, u.username)) like concat('%', lower(:query), '%')")
    List<User> searchByPublicName(@Param("query") String query);

    /** The player the others know by this name: the nickname, or the username of who has none. */
    @Query("select u from User u where u.nickname = :name or (u.nickname is null and u.username = :name)")
    User findByPublicName(@Param("name") String name);

    /** Other players with this name (lowercase), as nickname or as username. */
    @Query("select count(u) from User u where u.id <> :userId and (u.nicknameKey = :key or lower(u.username) = :key)")
    long countOthersNamed(@Param("key") String key, @Param("userId") Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> lockById(@Param("id") Long id);

    /** Every login token issued until now stops working (User.tokenVersion), in one UPDATE. */
    @Modifying(flushAutomatically = true)
    @Query(value = "UPDATE users SET token_version = token_version + 1 WHERE id = :id", nativeQuery = true)
    int endSessions(@Param("id") Long id);

    boolean existsByNicknameKey(String key);
    /** E-mails are kept lowercase (see AccountService.normalizeEmail). */
    User findByEmail(String email);
}
