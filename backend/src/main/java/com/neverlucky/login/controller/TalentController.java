package com.neverlucky.login.controller;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.dto.TalentsRequest;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.TalentService;
import com.neverlucky.login.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * One talent tree for each hero, as the game kept them until each deck had its own (PresetService). Only
 * the apps not yet updated still ask for them. The owner always comes from the token.
 */
@RestController
@RequestMapping("/api/talents")
public class TalentController {

    private final TalentService talents;
    private final UserService users;

    public TalentController(TalentService talents, UserService users) {
        this.talents = talents;
        this.users = users;
    }

    private Long userId(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("User not found");
        return user.getId();
    }

    @GetMapping
    public Map<Hero, List<String>> list(Authentication auth) {
        return talents.list(userId(auth));
    }

    @PutMapping("/{hero}")
    public List<String> save(@PathVariable Hero hero, @Valid @RequestBody TalentsRequest request, Authentication auth) {
        return talents.save(userId(auth), hero, request.talents());
    }
}
