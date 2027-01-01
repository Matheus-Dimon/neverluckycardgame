package com.neverlucky.login.dto;

import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.Preset;

import java.util.List;

/** talents: the deck's own tree, as ["w_hide:3", ...]. looks: the look saved with the deck, "SLOT=item" (an empty list: everything as drawn); null when it has none. */
public record PresetDTO(int slot, String name, Hero hero, List<String> passiveSkills,
                        List<String> deckCards, List<String> heroPowers, List<String> talents, List<String> looks) {

    public static PresetDTO from(Preset preset, List<String> talents) {
        return new PresetDTO(preset.getSlot(), preset.getName(), preset.getHero(),
                preset.getPassiveSkills(), preset.getDeckCards(), preset.getHeroPowers(), talents, looksOf(preset.getLooks()));
    }

    public static List<String> looksOf(String column) {
        return column == null ? null : column.isEmpty() ? List.of() : List.of(column.split(","));
    }
}
