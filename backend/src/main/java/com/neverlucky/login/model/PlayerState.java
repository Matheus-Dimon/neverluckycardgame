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

    // Powers used in the current turn: each one works once per turn.
    @Convert(converter = StringListConverter.class)
    @Column(nullable = false)
    private List<String> usedHeroPowers = new ArrayList<>();

    // Each collection uses its OWN FK column in the cards table so that
    // Hibernate does not mix cards across collections when loading.
    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER, orphanRemoval = true)
    @JoinColumn(name = "hand_state_id")
    private List<Card> hand;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER, orphanRemoval = true)
    @JoinColumn(name = "deck_state_id")
    // The chosen order IS the draw order. Without ORDER BY, PostgreSQL returns rows in physical
    // order, which gets shuffled as it reuses the space of finished games. Ids follow the chosen
    // order because the deck is inserted in sequence.
    @OrderBy("id")
    private List<Card> deck;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER, orphanRemoval = true)
    @JoinColumn(name = "melee_state_id")
    private List<Card> meleeField;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER, orphanRemoval = true)
    @JoinColumn(name = "ranged_state_id")
    private List<Card> rangedField;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER, orphanRemoval = true)
    @JoinColumn(name = "graveyard_state_id")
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
