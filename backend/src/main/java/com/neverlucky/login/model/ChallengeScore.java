package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

/** A player's best result at one level of the Challenge. */
@Entity
@Data
@Table(name = "challenge_scores", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "level"}))
public class ChallengeScore {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Integer level;

    @Column(nullable = false)
    private Integer points = 0;

    @Column(nullable = false)
    private Integer defeats = 0; // since the last victory
}
