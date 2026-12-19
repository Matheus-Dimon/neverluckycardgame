package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** A run of the Dungeon (roguelike mode): floor after floor until the first defeat. */
@Entity
@Data
@Table(name = "rogue_runs")
public class RogueRun {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 16)
    private String hero;

    /** The floor to face now; the floors cleared are one less. */
    @Column(nullable = false)
    private Integer floor = 1;

    @Column(nullable = false)
    private Integer score = 0;

    @Column(nullable = false)
    private Boolean finished = false;

    @Column(nullable = false)
    private Instant startedAt;

    private Instant endedAt;
}
