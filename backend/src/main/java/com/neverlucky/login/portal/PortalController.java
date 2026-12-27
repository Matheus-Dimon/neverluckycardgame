package com.neverlucky.login.portal;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * What the portal reads (open to anyone: SecurityConfig) and the vote (an account only). The poll is
 * read with or without an account; with one, it also says which option this account voted for.
 */
@RestController
@RequestMapping("/api/portal")
public class PortalController {

    public record VoteRequest(Long optionId) {}

    private final PortalService portal;
    private final UserService users;

    public PortalController(PortalService portal, UserService users) {
        this.portal = portal;
        this.users = users;
    }

    @GetMapping("/news")
    public List<PortalService.NewsView> news() {
        return portal.publishedNews();
    }

    /** The active poll; 204 when there is none (the portal then hides its section). */
    @GetMapping("/poll")
    public ResponseEntity<PortalService.PollView> poll(Authentication auth) {
        return portal.activePoll(SignedInAccount.of(auth, users::findByUsername))
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping("/poll/{pollId}/vote")
    public PortalService.PollView vote(@PathVariable Long pollId, @RequestBody VoteRequest req, Authentication auth) {
        User voter = SignedInAccount.of(auth, users::findByUsername);
        if (voter == null) throw new SecurityException("Not authenticated");
        return portal.vote(voter, pollId, req == null ? null : req.optionId());
    }
}
