package com.neverlucky.login.dto;

import com.neverlucky.login.model.Hero;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PresetRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 30, message = "Name must have at most 30 characters")
        String name,
        Hero hero, // the warrior when it is missing
        @NotNull(message = "passiveSkills is required") List<String> passiveSkills,
        @NotNull(message = "deckCards is required") List<String> deckCards,
        @NotNull(message = "heroPowers is required") List<String> heroPowers,
        // The look to keep with the deck ("SLOT=item"); null keeps the one it had
        @Size(max = 12, message = "looks has too many entries") List<String> looks
) {
    public PresetRequest(String name, Hero hero, List<String> passiveSkills, List<String> deckCards, List<String> heroPowers) {
        this(name, hero, passiveSkills, deckCards, heroPowers, null);
    }
}
