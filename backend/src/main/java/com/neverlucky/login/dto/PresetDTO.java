package com.neverlucky.login.dto;

import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.Preset;

import java.util.List;

public record PresetDTO(int slot, String name, Hero hero, List<String> passiveSkills,
                        List<String> deckCards, List<String> heroPowers) {

    public static PresetDTO from(Preset preset) {
        return new PresetDTO(preset.getSlot(), preset.getName(), preset.getHero(),
                preset.getPassiveSkills(), preset.getDeckCards(), preset.getHeroPowers());
    }
}
