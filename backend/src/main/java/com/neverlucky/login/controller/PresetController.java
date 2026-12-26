package com.neverlucky.login.controller;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.dto.PresetDTO;
import com.neverlucky.login.dto.PresetRequest;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.PresetService;
import com.neverlucky.login.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** The logged-in player's saved setups. The owner always comes from the token. */
@RestController
@RequestMapping("/api/presets")
public class PresetController {

    private final PresetService presets;
    private final UserService users;

    public PresetController(PresetService presets, UserService users) {
        this.presets = presets;
        this.users = users;
    }

    private Long userId(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("User not found");
        return user.getId();
    }

    @GetMapping
    public List<PresetDTO> list(Authentication auth) {
        return presets.list(userId(auth));
    }

    /** How many decks the account can keep: 3, and the ones bought in the shop. */
    @GetMapping("/slots")
    public java.util.Map<String, Integer> slots(Authentication auth) {
        return java.util.Map.of("slots", presets.slots(userId(auth)));
    }

    @PutMapping("/{slot}")
    public PresetDTO save(@PathVariable int slot, @Valid @RequestBody PresetRequest request,
                          Authentication auth) {
        return presets.save(userId(auth), slot, request);
    }

    /** Wears the look saved with the deck; answers what is worn afterwards. */
    @PostMapping("/{slot}/wear")
    public java.util.Map<String, String> wear(@PathVariable int slot, Authentication auth) {
        return presets.wear(userId(auth), slot);
    }

    @DeleteMapping("/{slot}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable int slot, Authentication auth) {
        presets.delete(userId(auth), slot);
    }
}
