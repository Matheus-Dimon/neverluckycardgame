package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** One reward of the pass given to an account. Unique per level and track: never given twice. */
@Entity
@Data
@Table(name = "season_claims", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "season_id", "level", "track"}))
public class SeasonClaim {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 20)
    private String seasonId;

    @Column(nullable = false)
    private int level;

    @Column(nullable = false, length = 10)
    private String track;

    @Column(nullable = false, length = 60)
    private String itemId;

    @Column(nullable = false)
    private Instant claimedAt;
}
