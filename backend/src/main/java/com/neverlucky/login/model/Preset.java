package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.util.List;

/** A setup saved by a player, ready to be used when entering a game. */
@Entity
@Data
@Table(name = "presets", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "slot"}))
public class Preset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Integer slot;

    @Column(nullable = false, length = 30)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Hero hero = Hero.WARRIOR;

    @Convert(converter = StringListConverter.class)
    @Column(nullable = false)
    private List<String> passiveSkills;

    @Convert(converter = StringListConverter.class)
    @Column(nullable = false)
    private List<String> deckCards;

    @Convert(converter = StringListConverter.class)
    @Column(nullable = false)
    private List<String> heroPowers;

    /** The deck's own talent tree, as ["w_hide:3", ...]; empty when no point is spent. */
    @Convert(converter = StringListConverter.class)
    @Column(nullable = false)
    private List<String> talents = List.of();

    /** The look worn with this deck, "SLOT=item" comma-separated (PresetService.LOOK_SLOTS); null: none. */
    @Column(length = 600)
    private String looks;
}
