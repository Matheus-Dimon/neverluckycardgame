package com.neverlucky.login.controller;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.dto.ChallengeDTO;
import com.neverlucky.login.dto.ChallengeImportRequest;
import com.neverlucky.login.dto.ChallengeResultRequest;
import com.neverlucky.login.dto.RankedDTO;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.ProgressService;
import com.neverlucky.login.service.RankedService;
import com.neverlucky.login.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** The logged-in player's points and progress. The owner always comes from the token. */
@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    private final ProgressService progress;
    private final RankedService ranked;
    private final UserService users;

    public ProgressController(ProgressService progress, RankedService ranked, UserService users) {
        this.progress = progress;
        this.ranked = ranked;
        this.users = users;
    }

    private Long userId(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("User not found");
        return user.getId();
    }

    @GetMapping("/challenge")
    public ChallengeDTO challenge(Authentication auth) {
        return progress.challenge(userId(auth));
    }

    @PostMapping("/challenge/result")
    public ChallengeDTO result(@Valid @RequestBody ChallengeResultRequest result, Authentication auth) {
        return progress.record(userId(auth), result);
    }

    @PostMapping("/challenge/import")
    public ChallengeDTO bring(@Valid @RequestBody ChallengeImportRequest old, Authentication auth) {
        return progress.bring(userId(auth), old.level(), old.best());
    }

    @PostMapping("/challenge/restart")
    public ChallengeDTO restart(Authentication auth) {
        return progress.restart(userId(auth));
    }

    @GetMapping("/story")
    public Map<String, Integer> story(Authentication auth) {
        return Map.of("chapters", progress.storyChapters(userId(auth)));
    }

    @PostMapping("/story/{chapter}")
    public Map<String, Integer> finishChapter(@PathVariable int chapter, Authentication auth) {
        return Map.of("chapters", progress.finishChapter(userId(auth), chapter));
    }

    @GetMapping("/ranked")
    public RankedDTO ranked(Authentication auth) {
        return ranked.profile(userId(auth));
    }
}
