package com.neverlucky.login.cosmetics;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.model.CosmeticAudit;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/**
 * Giving and taking items by hand, for tests and community rewards. Only the accounts in
 * ADMIN_USERNAMES; every change goes to the audit with the admin and the reason.
 */
@RestController
@RequestMapping("/api/admin/cosmetics")
public class AdminCosmeticController {

    public record GrantRequest(String username, String itemId, String reason) {}

    private final AdminAccess admins;
    private final CosmeticService cosmetics;
    private final UserService users;

    public AdminCosmeticController(AdminAccess admins, CosmeticService cosmetics, UserService users) {
        this.admins = admins;
        this.cosmetics = cosmetics;
        this.users = users;
    }

    @PostMapping("/grant")
    public Map<String, Object> grant(@RequestBody GrantRequest req, Authentication auth) {
        User admin = admin(auth);
        User player = player(req.username());
        boolean changed = cosmetics.grant(player.getId(), req.itemId(), CosmeticService.Cause.admin(admin.getId(), req.reason()));
        return Map.of("granted", changed, "message", changed ? "Granted" : "Already owned");
    }

    @PostMapping("/revoke")
    public Map<String, Object> revoke(@RequestBody GrantRequest req, Authentication auth) {
        User admin = admin(auth);
        User player = player(req.username());
        boolean changed = cosmetics.revoke(player.getId(), req.itemId(), CosmeticService.Cause.admin(admin.getId(), req.reason()));
        return Map.of("revoked", changed, "message", changed ? "Revoked" : "Not owned");
    }

    @GetMapping("/history")
    public List<CosmeticAudit> history(@RequestParam String username, Authentication auth) {
        admin(auth);
        return cosmetics.history(player(username).getId());
    }

    private User admin(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        admins.require(user);
        return user;
    }

    private User player(String username) {
        User user = username == null ? null : users.findByAnyName(username.trim());
        if (user == null || user.isDeleted()) throw new NoSuchElementException("Player not found");
        return user;
    }
}
