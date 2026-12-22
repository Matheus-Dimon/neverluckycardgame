package com.neverlucky.login.service;

import com.neverlucky.login.dto.FriendRequestDTO;
import com.neverlucky.login.dto.UserDTO;
import com.neverlucky.login.model.FriendRequest;
import com.neverlucky.login.model.Friendship;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.FriendRequestRepository;
import com.neverlucky.login.repository.FriendshipRepository;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class FriendService {

    private final FriendRequestRepository friendRequestRepository;
    private final FriendshipRepository friendshipRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public FriendService(FriendRequestRepository friendRequestRepository,
                         FriendshipRepository friendshipRepository,
                         UserRepository userRepository,
                         NotificationService notificationService) {
        this.friendRequestRepository = friendRequestRepository;
        this.friendshipRepository = friendshipRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    /** The fewest characters a search needs (after trimming), and the most players it returns. */
    static final int MIN_QUERY = 3;
    static final int MAX_RESULTS = 20;
    /** The longest name there is (User.username): a longer search finds nobody. */
    private static final int MAX_QUERY = 50;

    /**
     * Players whose name, as the others see it, has `query` in it. Fewer than MIN_QUERY characters
     * find nobody, and % and _ are only characters: the search never lists every player.
     */
    public List<UserDTO> searchUsers(String query, User currentUser) {
        String text = query == null ? "" : query.trim();
        if (text.length() < MIN_QUERY || text.length() > MAX_QUERY) return List.of();
        String pattern = "%" + text.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        return userRepository.searchByPublicName(pattern, currentUser.getId(), PageRequest.of(0, MAX_RESULTS))
                .stream()
                .map(UserDTO::from)
                .collect(Collectors.toList());
    }

    public Optional<FriendRequest> sendFriendRequest(User sender, User receiver) {
        if (areFriends(sender, receiver)) return Optional.empty();

        Optional<FriendRequest> existing = friendRequestRepository.findBySenderAndReceiver(sender, receiver);
        if (existing.isPresent() && existing.get().getStatus() == FriendRequest.Status.PENDING) {
            return Optional.empty();
        }

        existing = friendRequestRepository.findBySenderAndReceiver(receiver, sender);
        if (existing.isPresent() && existing.get().getStatus() == FriendRequest.Status.PENDING) {
            return Optional.empty();
        }

        FriendRequest request = new FriendRequest();
        request.setSender(sender);
        request.setReceiver(receiver);
        FriendRequest saved = friendRequestRepository.save(request);

        notificationService.notifyUser(receiver.getUsername(), "FRIEND_REQUEST",
                UserDTO.from(sender));

        return Optional.of(saved);
    }

    @Transactional
    public boolean acceptFriendRequest(Long requestId, User receiver) {
        Optional<FriendRequest> opt = friendRequestRepository.findById(requestId);
        if (opt.isEmpty() || !opt.get().getReceiver().getId().equals(receiver.getId())) {
            return false;
        }

        FriendRequest request = opt.get();
        if (request.getStatus() != FriendRequest.Status.PENDING) return false;

        request.setStatus(FriendRequest.Status.ACCEPTED);
        friendRequestRepository.save(request);

        Friendship friendship = new Friendship();
        friendship.setUser1(request.getSender());
        friendship.setUser2(request.getReceiver());
        friendshipRepository.save(friendship);

        notificationService.notifyUser(request.getSender().getUsername(), "FRIEND_ACCEPTED",
                UserDTO.from(receiver));

        return true;
    }

    public boolean rejectFriendRequest(Long requestId, User receiver) {
        Optional<FriendRequest> opt = friendRequestRepository.findById(requestId);
        if (opt.isEmpty() || !opt.get().getReceiver().getId().equals(receiver.getId())) {
            return false;
        }

        FriendRequest request = opt.get();
        if (request.getStatus() != FriendRequest.Status.PENDING) return false;

        request.setStatus(FriendRequest.Status.REJECTED);
        friendRequestRepository.save(request);
        return true;
    }

    public List<FriendRequestDTO> getPendingRequests(User user) {
        return friendRequestRepository.findByReceiverAndStatus(user, FriendRequest.Status.PENDING)
                .stream().map(FriendRequestDTO::from).collect(Collectors.toList());
    }

    public List<FriendRequestDTO> getSentRequests(User user) {
        return friendRequestRepository.findBySenderAndStatus(user, FriendRequest.Status.PENDING)
                .stream().map(FriendRequestDTO::from).collect(Collectors.toList());
    }

    public List<UserDTO> getFriends(User user) {
        return friendshipRepository.findFriendsByUser(user)
                .stream()
                .map(f -> f.getUser1().getId().equals(user.getId()) ? f.getUser2() : f.getUser1())
                .map(UserDTO::from)
                .collect(Collectors.toList());
    }

    public boolean areFriends(User user1, User user2) {
        return friendshipRepository.findByUser1AndUser2(user1, user2).isPresent() ||
               friendshipRepository.findByUser1AndUser2(user2, user1).isPresent();
    }

    @Transactional
    public boolean removeFriend(User user, Long friendId) {
        User friend = userRepository.findById(friendId).orElse(null);
        if (friend == null) return false;

        Optional<Friendship> friendship = friendshipRepository.findByUser1AndUser2(user, friend);
        if (friendship.isEmpty()) {
            friendship = friendshipRepository.findByUser1AndUser2(friend, user);
        }

        if (friendship.isPresent()) {
            friendshipRepository.delete(friendship.get());
            return true;
        }

        return false;
    }
}
