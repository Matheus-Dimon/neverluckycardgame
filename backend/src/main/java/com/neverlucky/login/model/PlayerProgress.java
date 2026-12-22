package com.neverlucky.login.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

import java.time.Instant;

/** What a player has reached in the modes against the computer. */
@Entity
@Data
@Table(name = "player_progress")
public class PlayerProgress {

    @Id
    private Long userId;

    @Column(nullable = false)
    private Integer challengeLevel = 1; // the rival to face now

    @Column(nullable = false)
    private Integer challengeBest = 1;  // the highest level ever unlocked

    @Column(nullable = false)
    private Integer storyChapters = 0;  // chapters already won

    /** Until when the wins already counted against the computer would take to play (WinPace); null: none. */
    private Instant winsPacedUntil;
}
