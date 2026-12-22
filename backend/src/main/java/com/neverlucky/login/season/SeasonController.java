package com.neverlucky.login.season;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * The season pass: progress, rewards and claiming. Online matches give xp on their own (the
 * server saw them end); a match played on this device (against the AI, the story, the challenge)
 * is reported here, limited per day and spaced out so it cannot be farmed.
 */
@RestController
@RequestMapping("/api/season")
public class SeasonController {

    public record LocalMatch(String mode, Boolean won) {}

    private final SeasonService season;
    private final UserService users;

    public SeasonController(SeasonService season, UserService users) {
        this.season = season;
        this.users = users;
    }

    @GetMapping
    public SeasonService.View view(Authentication auth) {
        return season.view(current(auth).getId());
    }

    @PostMapping("/local-match")
    public SeasonService.View localMatch(@RequestBody LocalMatch req, Authentication auth) {
        Long id = current(auth).getId();
        if (req == null) throw new IllegalArgumentException("Unknown mode");
        season.reportLocal(id, req.mode(), Boolean.TRUE.equals(req.won()));
        return season.view(id);
    }

    /** Gives every reward reached and not taken yet. Asking twice gives nothing more. */
    @PostMapping("/claim")
    public SeasonService.View claim(Authentication auth) {
        return season.claim(current(auth).getId());
    }

    private User current(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
