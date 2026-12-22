package com.neverlucky.login.controller;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.config.ClientIp;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.config.LoginAttempts;
import com.neverlucky.login.dto.AccountRequests;
import com.neverlucky.login.dto.LoginRequest;
import com.neverlucky.login.dto.PasswordResetRequest;
import com.neverlucky.login.dto.RegisterRequest;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.AccountService;
import com.neverlucky.login.service.NicknameService;
import com.neverlucky.login.service.PasswordResetService;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final JwtUtil jwtUtil;
    private final PasswordResetService passwordReset;
    private final NicknameService nicknames;
    private final LoginAttempts loginAttempts;
    /** The owner's test account (TestAccountSeeder): it receives every item, so nobody else may take its name. */
    private final String testAccount;

    public AuthController(UserService userService, JwtUtil jwtUtil, PasswordResetService passwordReset,
                          NicknameService nicknames, LoginAttempts loginAttempts,
                          @Value("${admin.test-account.username:admin}") String testAccount) {
        this.userService = userService;
        this.jwtUtil = jwtUtil;
        this.passwordReset = passwordReset;
        this.nicknames = nicknames;
        this.loginAttempts = loginAttempts;
        this.testAccount = testAccount == null ? "" : testAccount.trim();
    }

    /**
     * Names nobody signs up with: the test account's, the staff's (NicknameService) and those of
     * deleted accounts (AccountService). The accounts that already have one keep it.
     */
    private boolean reserved(String username) {
        return username.equalsIgnoreCase(testAccount) || NicknameService.isReserved(username)
                || username.toLowerCase(Locale.ROOT).startsWith(AccountService.DELETED_PREFIX);
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest req) {
        // Whatever the capitals ("Admin" beside "admin"), nor somebody's nickname: one name is always one player
        if (userService.isUsernameTaken(req.getUsername()) || nicknames.isNickname(req.getUsername())) {
            ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                    HttpStatus.CONFLICT, "Username already exists");
            problem.setType(URI.create("/errors/conflict"));
            problem.setTitle("Conflict");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
        }

        if (reserved(req.getUsername())) {
            throw new IllegalArgumentException("Username not allowed");
        }
        String email = null;
        if (req.getEmail() != null && !req.getEmail().isBlank()) {
            email = AccountService.normalizeEmail(req.getEmail());
            if (email == null) throw new IllegalArgumentException("Invalid email");
            if (userService.findByEmail(email) != null) throw new IllegalStateException("Email already in use");
        }

        String nickname = req.getNickname() == null || req.getNickname().isBlank() ? null : nicknames.check(req.getNickname(), null);

        User user = new User();
        user.setUsername(req.getUsername());
        user.setPassword(req.getPassword());
        user.setEmail(email);
        user.setNickname(nickname);
        userService.register(user);
        if (nickname != null) nicknames.record(user.getId(), null, nickname, false);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "User registered successfully"));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req, HttpServletRequest request) {
        // Too many wrong passwords for this account: refused before the password is even looked at
        String address = ClientIp.of(request);
        long wait = loginAttempts.secondsBlocked(req.getUsername(), address);
        if (wait > 0) {
            ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many failed attempts for this account. Try again in " + Math.max(1, (wait + 59) / 60) + " minute(s).");
            problem.setType(URI.create("/errors/too-many-attempts"));
            problem.setTitle("Too Many Requests");
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(wait)).body(problem);
        }

        boolean authenticated = userService.authenticate(req.getUsername(), req.getPassword());

        if (!authenticated) {
            loginAttempts.failed(req.getUsername(), address);
            ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                    HttpStatus.UNAUTHORIZED, "Invalid username or password");
            problem.setType(URI.create("/errors/unauthorized"));
            problem.setTitle("Unauthorized");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(problem);
        }

        loginAttempts.succeeded(req.getUsername(), address);
        User user = userService.findByUsername(req.getUsername());
        userService.setOnlineStatus(req.getUsername(), true);

        // Valid until the next new password (User.tokenVersion)
        String token = jwtUtil.generateToken(user.getUsername(), user.getTokenVersion());

        return ResponseEntity.ok(Map.of(
                "token", token,
                "id", user.getId(),
                "username", user.getUsername(),
                "nickname", user.getPublicName()
        ));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(Authentication authentication) {
        if (authentication == null) {
            ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                    HttpStatus.UNAUTHORIZED, "Not authenticated");
            problem.setType(URI.create("/errors/unauthorized"));
            problem.setTitle("Unauthorized");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(problem);
        }

        userService.logout(authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        User user = SignedInAccount.of(authentication, userService::findByUsername);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "nickname", user.getPublicName()
        ));
    }

    /** Always the same answer, whether the e-mail has an account or not. */
    @PostMapping("/password/forgot")
    public ResponseEntity<?> forgotPassword(@RequestBody AccountRequests.ForgotPassword req) {
        passwordReset.requestReset(req == null ? null : req.email());
        return ResponseEntity.accepted().body(Map.of("message", "If the email has an account, a link was sent"));
    }

    @PostMapping("/password/reset")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody PasswordResetRequest req) {
        passwordReset.reset(req.token(), req.password());
        return ResponseEntity.ok(Map.of("message", "Password changed"));
    }
}
