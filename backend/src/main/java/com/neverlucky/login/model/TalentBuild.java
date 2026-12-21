package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.util.List;

/** The talent tree a player built for a hero, kept in the account. */
@Entity
@Data
@Table(name = "talent_builds", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "hero"}))
public class TalentBuild {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Hero hero;

    /** As ["w_hide:3", ...]; empty when the player took every point back. */
    @Convert(converter = StringListConverter.class)
    @Column(nullable = false)
    private List<String> talents;
}
