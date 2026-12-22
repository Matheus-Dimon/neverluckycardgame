package com.neverlucky.login.controller;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.dto.FriendRequestDTO;
import com.neverlucky.login.dto.UserDTO;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.FriendService;
import com.neverlucky.login.service.ModerationService;
import org.springframework.beans.factory.annotation.Autowired;
import com.neverlucky.login.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friendService;
    private final UserService userService;
    @Autowired private ModerationService moderation;

    public FriendController(FriendService friendService, UserService userService) {
        this.friendService = friendService;
        this.userService = userService;
    }

    private User currentUser(Authentication auth) {
        if (auth == null) throw new SecurityException("Not authenticated");
        User u = SignedInAccount.of(auth, userService::findByUsername);
        if (u == null) throw new SecurityException("User not found");
        return u;
    }

    private ResponseEntity<ProblemDetail> notFound(String detail) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, detail);
        p.setType(URI.create("/errors/not-found"));
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(p);
    }

    private ResponseEntity<ProblemDetail> conflict(String detail) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, detail);
        p.setType(URI.create("/errors/conflict"));
        return ResponseEntity.status(HttpStatus.CONFLICT).body(p);
    }

    private ResponseEntity<ProblemDetail> badRequest(String detail) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail);
        p.setType(URI.create("/errors/bad-request"));
        return ResponseEntity.badRequest().body(p);
    }

    @GetMapping("/search")
    public ResponseEntity<List<UserDTO>> searchUsers(
            @RequestParam String query,
            Authentication auth
    ) {
        User me = currentUser(auth);
        return ResponseEntity.ok(friendService.searchUsers(query, me));
    }

    @PostMapping("/request/{receiverId}")
    public ResponseEntity<?> sendFriendRequest(
            @PathVariable Long receiverId,
            Authentication auth
    ) {
        User sender = currentUser(auth);

        if (sender.getId().equals(receiverId)) {
            return badRequest("Cannot send a friend request to yourself");
        }

        User receiver = userService.findById(receiverId).orElse(null);
        if (receiver == null || receiver.isDeleted()) return notFound("User not found");
        if (moderation.isBlockedEitherWay(sender.getId(), receiver.getId())) return conflict("Blocked");

        if (friendService.sendFriendRequest(sender, receiver).isEmpty()) {
            return conflict("Request already exists or users are already friends");
        }

        return ResponseEntity.ok(Map.of("message", "Friend request sent"));
    }

    @GetMapping("/requests/pending")
    public ResponseEntity<List<FriendRequestDTO>> getPendingRequests(Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(friendService.getPendingRequests(user));
    }

    @GetMapping("/requests/sent")
    public ResponseEntity<List<FriendRequestDTO>> getSentRequests(Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(friendService.getSentRequests(user));
    }

    @PostMapping("/requests/{requestId}/accept")
    public ResponseEntity<?> acceptFriendRequest(
            @PathVariable Long requestId,
            Authentication auth
    ) {
        User user = currentUser(auth);
        if (!friendService.acceptFriendRequest(requestId, user)) {
            return badRequest("Invalid or already-processed request");
        }
        return ResponseEntity.ok(Map.of("message", "Friend request accepted"));
    }

    @PostMapping("/requests/{requestId}/reject")
    public ResponseEntity<?> rejectFriendRequest(
            @PathVariable Long requestId,
            Authentication auth
    ) {
        User user = currentUser(auth);
        if (!friendService.rejectFriendRequest(requestId, user)) {
            return badRequest("Invalid or already-processed request");
        }
        return ResponseEntity.ok(Map.of("message", "Friend request rejected"));
    }

    @GetMapping("/list")
    public ResponseEntity<List<UserDTO>> getFriends(Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(friendService.getFriends(user));
    }

    @DeleteMapping("/remove/{friendId}")
    public ResponseEntity<?> removeFriend(
            @PathVariable Long friendId,
            Authentication auth
    ) {
        User user = currentUser(auth);
        if (!friendService.removeFriend(user, friendId)) {
            return badRequest("Could not remove friend — friendship not found");
        }
        return ResponseEntity.ok(Map.of("message", "Friend removed"));
    }
}
