package com.neverlucky.login.repository;

import com.neverlucky.login.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {
    User findByUsername(String username);
    List<User> findByUsernameContainingIgnoreCase(String username);
    /** E-mails are kept lowercase (see AccountService.normalizeEmail). */
    User findByEmail(String email);
}
