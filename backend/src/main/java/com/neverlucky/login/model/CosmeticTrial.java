package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;

/**
 * A skin tried for a day: after an optional ad, or straight away for a supporter. It is not
 * ownership: when it expires the look is simply not shown any more. Never read by a match's rules.
 */
@Entity
@Data
@Table(name = "cosmetic_trials")
public class CosmeticTrial {

    public enum Via { AD, SUPPORTER }
    public enum Status { STARTED, GRANTED, ABANDONED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 60)
    private String itemId;

    @Column(nullable = false, unique = true, length = 64)
    private String token;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private Via via;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private Status status;

    @Column(name = "trial_day", nullable = false)
    private LocalDate day;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant grantedAt;

    private Instant expiresAt;

    public boolean activeAt(Instant now) {
        return status == Status.GRANTED && expiresAt != null && expiresAt.isAfter(now);
    }
}
