package com.neverlucky.login.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import com.neverlucky.login.model.FriendRequest;
import com.neverlucky.login.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FriendRequestRepository extends JpaRepository<FriendRequest, Long> {

    Optional<FriendRequest> findBySenderAndReceiver(User sender, User receiver);

    List<FriendRequest> findByReceiverAndStatus(User receiver, FriendRequest.Status status);

    List<FriendRequest> findBySenderAndStatus(User sender, FriendRequest.Status status);

    @Modifying
    @Query("DELETE FROM FriendRequest r WHERE r.sender = :user OR r.receiver = :user")
    void deleteAllOf(@Param("user") User user);

    @Modifying
    @Query("DELETE FROM FriendRequest r WHERE (r.sender = :a AND r.receiver = :b) OR (r.sender = :b AND r.receiver = :a)")
    void deleteBetween(@Param("a") User a, @Param("b") User b);
}
