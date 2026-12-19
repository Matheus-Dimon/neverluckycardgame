package com.neverlucky.login.dto;

import com.neverlucky.login.model.Hero;
import lombok.Data;
import java.util.List;

@Data
public class PlayerStateDTO {
    private Long id;
    private Integer hp;
    private Integer mana;
    private Integer maxMana;
    private Integer armor;
    private List<String> usedHeroPowers; // used this turn

    // Always visible
    private Hero hero;
    private List<CardDTO> meleeField;
    private List<CardDTO> rangedField;
    private List<String> heroPowers;
    private List<String> passiveSkills;
    // The hero's talent tree, as ["w_hide:3", ...]: the client works out the hero's power and bonuses
    private List<String> talents;
    private Integer diceRoll;     // only when a die decided who plays first

    // Own view: full hand; opponent view: empty list
    private List<CardDTO> hand;

    // Own view only: null until the player chooses to play first or second
    private Boolean wantsFirst;

    // Always a count, never the full deck list (even for the owner)
    private List<CardDTO> deck;   // always empty — use deckSize
    private Integer deckSize;
    private Integer handSize;     // set only for the opponent view
    private Integer graveyardSize;
}
