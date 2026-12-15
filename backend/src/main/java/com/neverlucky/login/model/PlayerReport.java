package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** One player telling the owner about another (see ModerationService). */
@Entity
@Data
@Table(name = "player_reports")
public class PlayerReport {

    public enum Reason { CHEATING, OFFENSIVE_NAME, HARASSMENT, OTHER }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long reporterId;

    @Column(nullable = false)
    private Long reportedId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Reason reason;

    @Column(length = 500)
    private String details;

    @Column(nullable = false)
    private Instant createdAt;
}
