package com.neverlucky.login.controller;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.cosmetics.AdminAccess;
import com.neverlucky.login.dto.AccountRequests;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.AccountService;
import com.neverlucky.login.service.NicknameService;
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
    private final NicknameService nicknames;

    public AccountController(UserService users, AccountService accounts, AdminAccess admins, NicknameService nicknames) {
        this.users = users;
        this.accounts = accounts;
        this.admins = admins;
        this.nicknames = nicknames;
    }

    @GetMapping
    public Map<String, Object> me(Authentication auth) {
        User user = current(auth);
        Map<String, Object> body = new HashMap<>();
        body.put("id", user.getId());
        body.put("username", user.getUsername());
        body.put("nickname", user.getPublicName());
        body.put("email", user.getEmail());
        body.put("admin", admins.isAdmin(user)); // shows the orders page; the server checks again on every call
        return body;
    }

    /** The name the others see, and how many changes were bought and not spent. */
    @GetMapping("/nickname")
    public NicknameService.Status nickname(Authentication auth) {
        return nicknames.status(current(auth));
    }

    @PutMapping("/nickname")
    public NicknameService.Status chooseNickname(@RequestBody AccountRequests.Nickname req, Authentication auth) {
        return nicknames.choose(current(auth).getId(), req.nickname());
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
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
