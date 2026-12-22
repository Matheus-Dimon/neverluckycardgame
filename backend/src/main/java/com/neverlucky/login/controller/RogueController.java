package com.neverlucky.login.controller;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.dto.RogueDTO;
import com.neverlucky.login.dto.RogueRequests;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.RogueService;
import com.neverlucky.login.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** The Dungeon (roguelike mode) of the logged-in player. The owner always comes from the token. */
@RestController
@RequestMapping("/api/rogue")
public class RogueController {

    private final RogueService rogue;
    private final UserService users;

    public RogueController(RogueService rogue, UserService users) {
        this.rogue = rogue;
        this.users = users;
    }

    private Long userId(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("User not found");
        return user.getId();
    }

    @GetMapping
    public RogueDTO mine(Authentication auth) {
        return rogue.view(userId(auth));
    }

    @PostMapping("/start")
    public RogueDTO start(@Valid @RequestBody RogueRequests.Start request, Authentication auth) {
        return rogue.start(userId(auth), request);
    }

    @PostMapping("/result")
    public RogueDTO result(@Valid @RequestBody RogueRequests.Result result, Authentication auth) {
        return rogue.record(userId(auth), result);
    }

    @PostMapping("/abandon")
    public RogueDTO abandon(Authentication auth) {
        return rogue.abandon(userId(auth));
    }
}
