package com.neverlucky.login.service;

import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Collections;

@Service
public class UserService implements UserDetailsService {

    @Autowired
    private UserRepository userRepository;

    private BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public User register(User user) {
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    public User findByUsername(String username) {
        return userRepository.findByUsername(username);
    }

    /** Whether an account already has this name, with these capitals or any others. */
    public boolean isUsernameTaken(String username) {
        return userRepository.countByUsernameKey(username.toLowerCase(java.util.Locale.ROOT)) > 0;
    }

    public User findByPublicName(String name) {
        return userRepository.findByPublicName(name);
    }

    /** For the owner's tools: by the name seen in the game or, failing that, by the one used to log in. */
    public User findByAnyName(String name) {
        User user = userRepository.findByPublicName(name);
        return user != null ? user : userRepository.findByUsername(name);
    }

    public User findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public java.util.Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }

    public boolean authenticate(String username, String password) {
        User user = findByUsername(username);
        return user != null && !user.isDeleted() && passwordEncoder.matches(password, user.getPassword());
    }

    public void setOnlineStatus(String username, boolean online) {
        User user = findByUsername(username);
        if (user != null) {
            user.setOnline(online);
            userRepository.save(user);
        }
    }

    public void logout(String username) {
        setOnlineStatus(username, false);
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = findByUsername(username);
        if (user == null) {
            throw new UsernameNotFoundException("User not found: " + username);
        }
        return new org.springframework.security.core.userdetails.User(
                user.getUsername(),
                user.getPassword(),
                Collections.emptyList()
        );
    }
}
