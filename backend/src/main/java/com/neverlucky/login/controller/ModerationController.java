package com.neverlucky.login.controller;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.dto.AccountRequests;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.ModerationService;
import com.neverlucky.login.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Reporting and blocking another player, by name (see ModerationService). */
@RestController
@RequestMapping("/api/players")
public class ModerationController {

    private final UserService users;
    private final ModerationService moderation;

    public ModerationController(UserService users, ModerationService moderation) {
        this.users = users;
        this.moderation = moderation;
    }

    @PostMapping("/{username}/report")
    public ResponseEntity<?> report(@PathVariable String username, @RequestBody AccountRequests.Report req, Authentication auth) {
        moderation.report(current(auth), username, req.reason(), req.details());
        return ResponseEntity.ok(Map.of("message", "Report received"));
    }

    @PostMapping("/{username}/block")
    public ResponseEntity<?> block(@PathVariable String username, Authentication auth) {
        moderation.block(current(auth), username);
        return ResponseEntity.ok(Map.of("message", "Blocked"));
    }

    @DeleteMapping("/{username}/block")
    public ResponseEntity<?> unblock(@PathVariable String username, Authentication auth) {
        moderation.unblock(current(auth), username);
        return ResponseEntity.ok(Map.of("message", "Unblocked"));
    }

    @GetMapping("/blocked")
    public List<String> blocked(Authentication auth) {
        return moderation.blockedBy(current(auth));
    }

    private User current(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
