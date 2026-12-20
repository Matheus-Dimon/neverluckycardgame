package com.neverlucky.login.service;

import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.FriendshipRepository;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class PresenceService {

    private final UserRepository userRepository;
    private final FriendshipRepository friendshipRepository;
    private final NotificationService notificationService;

    public PresenceService(UserRepository userRepository,
                           FriendshipRepository friendshipRepository,
                           NotificationService notificationService) {
        this.userRepository = userRepository;
        this.friendshipRepository = friendshipRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public void markOnline(String username) {
        User user = userRepository.findByUsername(username);
        if (user == null) return;
        user.setOnline(true);
        userRepository.save(user);
        broadcastPresence(user, true);
    }

    @Transactional
    public void markOffline(String username) {
        User user = userRepository.findByUsername(username);
        if (user == null) return;
        user.setOnline(false);
        userRepository.save(user);
        broadcastPresence(user, false);
    }

    private void broadcastPresence(User user, boolean online) {
        Map<String, Object> payload = Map.of(
                "userId", user.getId(),
                "username", user.getPublicName(),
                "online", online);

        friendshipRepository.findFriendsByUser(user).forEach(f -> {
            User friend = f.getUser1().getId().equals(user.getId()) ? f.getUser2() : f.getUser1();
            notificationService.notifyUser(friend.getUsername(), "PRESENCE_UPDATE", payload);
        });
    }
}
