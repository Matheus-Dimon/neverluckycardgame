package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;

/** An account in a season: its xp, today's xp (for the daily cap) and the paid track, if bought. */
@Entity
@Data
@Table(name = "season_progress", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "season_id"}))
public class SeasonProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 20)
    private String seasonId;

    @Column(nullable = false)
    private int xp;

    private Long premiumOrderId;

    private Instant premiumAt;

    private LocalDate xpDay;

    @Column(nullable = false)
    private int xpToday;

    private Instant lastLocalAt;

    public boolean isPremium() {
        return premiumAt != null;
    }
}
