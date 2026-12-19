package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;
import java.util.ArrayList;
import java.util.List;

@Entity
@Data
@Table(name = "player_states")
public class PlayerState {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer hp;
    private Integer mana;
    private Integer maxMana;
    private Integer armor;

    // Null in the matches that started before there were heroes.
    @Enumerated(EnumType.STRING)
    private Hero hero;

    // Powers used in the current turn: each one works once per turn.
    @Convert(converter = StringListConverter.class)
    @Column(nullable = false)
    private List<String> usedHeroPowers = new ArrayList<>();

    // The hero's talent tree (TalentTree), as ["w_hide:3", ...]; empty when no point was spent.
    @Convert(converter = StringListConverter.class)
    @Column(nullable = false)
    private List<String> talents = new ArrayList<>();

    // Whether the player wants to make the first move; null until they say it.
    private Boolean wantsFirst;

    // Rolled only when both players want the same: the higher one gets their wish.
    private Integer diceRoll;

    // Turns in a row that ran out of time without a move (see GameService.timeOutTurn).
    @Column(nullable = false)
    private Integer idleTurns = 0;

    // Each collection uses its OWN FK column in the cards table so that
    // Hibernate does not mix cards across collections when loading.
    // Every pile needs an explicit order: without ORDER BY, PostgreSQL returns rows in physical
    // order, which gets shuffled whenever a card is updated.
    // Only the deck removes orphans (it can be chosen again during the setup). In the other piles
    // cards just move around, and orphan removal deleted from the database the units that went
    // from the field to the graveyard.
    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @JoinColumn(name = "hand_state_id")
    @OrderBy("zoneOrder, id")
    private List<Card> hand;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER, orphanRemoval = true)
    @JoinColumn(name = "deck_state_id")
    // The chosen order IS the draw order. Ids follow it because the deck is inserted in sequence.
    @OrderBy("id")
    private List<Card> deck;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @JoinColumn(name = "melee_state_id")
    @OrderBy("zoneOrder, id")
    private List<Card> meleeField;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @JoinColumn(name = "ranged_state_id")
    @OrderBy("zoneOrder, id")
    private List<Card> rangedField;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @JoinColumn(name = "graveyard_state_id")
    @OrderBy("zoneOrder, id")
    private List<Card> graveyard;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "player_hero_powers", joinColumns = @JoinColumn(name = "player_state_id"))
    @Column(name = "hero_power_id")
    private List<String> heroPowers;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "player_passive_skills", joinColumns = @JoinColumn(name = "player_state_id"))
    @Column(name = "passive_skill_id")
    private List<String> passiveSkills;
}
