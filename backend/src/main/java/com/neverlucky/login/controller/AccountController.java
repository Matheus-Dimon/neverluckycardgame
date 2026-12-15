package com.neverlucky.login.controller;

import com.neverlucky.login.cosmetics.AdminAccess;
import com.neverlucky.login.dto.AccountRequests;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.AccountService;
import com.neverlucky.login.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/** The player's own account: see it, set the e-mail, delete it. */
@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final UserService users;
    private final AccountService accounts;
    private final AdminAccess admins;

    public AccountController(UserService users, AccountService accounts, AdminAccess admins) {
        this.users = users;
        this.accounts = accounts;
        this.admins = admins;
    }

    @GetMapping
    public Map<String, Object> me(Authentication auth) {
        User user = current(auth);
        Map<String, Object> body = new HashMap<>();
        body.put("id", user.getId());
        body.put("username", user.getUsername());
        body.put("email", user.getEmail());
        body.put("admin", admins.isAdmin(user)); // shows the orders page; the server checks again on every call
        return body;
    }

    @PutMapping("/email")
    public ResponseEntity<?> changeEmail(@RequestBody AccountRequests.ChangeEmail req, Authentication auth) {
        accounts.changeEmail(current(auth), req.email(), req.password());
        return ResponseEntity.ok(Map.of("message", "Email saved"));
    }

    @PostMapping("/delete")
    public ResponseEntity<?> delete(@RequestBody AccountRequests.DeleteAccount req, Authentication auth) {
        accounts.delete(current(auth), req.password(), req.confirmUsername());
        return ResponseEntity.ok(Map.of("message", "Account deleted"));
    }

    private User current(Authentication auth) {
        User user = auth == null ? null : users.findByUsername(auth.getName());
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
