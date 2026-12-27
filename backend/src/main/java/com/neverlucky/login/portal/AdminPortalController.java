package com.neverlucky.login.portal;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.cosmetics.AdminAccess;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Writing the portal's news and polls. Only the accounts in ADMIN_USERNAMES, checked on every call
 * (AdminAccess): anyone else gets 403 and nothing changes.
 */
@RestController
@RequestMapping("/api/admin/portal")
public class AdminPortalController {

    public record ActiveRequest(Boolean active) {}

    private final AdminAccess admins;
    private final PortalService portal;
    private final UserService users;

    public AdminPortalController(AdminAccess admins, PortalService portal, UserService users) {
        this.admins = admins;
        this.portal = portal;
        this.users = users;
    }

    @GetMapping("/news")
    public List<PortalService.NewsView> news(Authentication auth) {
        admin(auth);
        return portal.allNews();
    }

    @PostMapping("/news")
    public PortalService.NewsView create(@RequestBody PortalService.NewsInput input, Authentication auth) {
        admin(auth);
        return portal.createNews(input);
    }

    @PutMapping("/news/{id}")
    public PortalService.NewsView update(@PathVariable Long id, @RequestBody PortalService.NewsInput input, Authentication auth) {
        admin(auth);
        return portal.updateNews(id, input);
    }

    @DeleteMapping("/news/{id}")
    public Map<String, Object> delete(@PathVariable Long id, Authentication auth) {
        admin(auth);
        portal.deleteNews(id);
        return Map.of("deleted", true);
    }

    @GetMapping("/polls")
    public List<PortalService.PollView> polls(Authentication auth) {
        admin(auth);
        return portal.allPolls();
    }

    @PostMapping("/polls")
    public PortalService.PollView createPoll(@RequestBody PortalService.PollInput input, Authentication auth) {
        admin(auth);
        return portal.createPoll(input);
    }

    @PutMapping("/polls/{id}/active")
    public PortalService.PollView setActive(@PathVariable Long id, @RequestBody ActiveRequest req, Authentication auth) {
        admin(auth);
        if (req == null || req.active() == null) throw new IllegalArgumentException("Missing active");
        return portal.setPollActive(id, req.active());
    }

    @DeleteMapping("/polls/{id}")
    public Map<String, Object> deletePoll(@PathVariable Long id, Authentication auth) {
        admin(auth);
        portal.deletePoll(id);
        return Map.of("deleted", true);
    }

    private User admin(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        admins.require(user);
        return user;
    }
}
