package com.neverlucky.login.supporter;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.cosmetics.AdminAccess;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/**
 * Being a supporter: the player's own state and time paid, the names in the credits (public), and
 * for an admin, an account's history and ending its time with a reason (written to the record).
 */
@RestController
public class SupporterController {

    public record CancelRequest(String reason) {}

    private final SupporterService supporter;
    private final UserService users;
    private final AdminAccess admins;

    public SupporterController(SupporterService supporter, UserService users, AdminAccess admins) {
        this.supporter = supporter;
        this.users = users;
        this.admins = admins;
    }

    @GetMapping("/api/supporter")
    public Map<String, Object> mine(Authentication auth) {
        Long id = current(auth).getId();
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("status", supporter.status(id));
        answer.put("history", supporter.history(id));
        return answer;
    }

    @GetMapping("/api/supporter/credits")
    public Map<String, Object> credits() {
        List<String> names = supporter.credits();
        return Map.of("count", names.size(), "names", names);
    }

    @GetMapping("/api/admin/supporters/{username}")
    public Map<String, Object> history(@PathVariable String username, Authentication auth) {
        admins.require(current(auth));
        Long id = target(username).getId();
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("status", supporter.status(id));
        answer.put("history", supporter.history(id));
        return answer;
    }

    @PostMapping("/api/admin/supporters/{username}/cancel")
    public List<SupporterService.PeriodView> cancel(@PathVariable String username, @RequestBody CancelRequest req,
                                                    Authentication auth) {
        User admin = current(auth);
        admins.require(admin);
        return supporter.cancel(target(username).getId(), admin.getId(), req == null ? null : req.reason());
    }

    private User target(String username) {
        User user = users.findByAnyName(username == null ? "" : username.trim());
        if (user == null) throw new NoSuchElementException("User not found");
        return user;
    }

    private User current(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
