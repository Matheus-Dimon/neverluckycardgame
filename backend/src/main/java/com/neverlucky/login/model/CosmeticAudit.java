package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** One grant or revocation of a cosmetic: by whom (an admin) or what (an order), and why. */
@Entity
@Data
@Table(name = "cosmetic_audit")
public class CosmeticAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 60)
    private String itemId;

    @Column(nullable = false, length = 10)
    private String action;

    @Column(nullable = false, length = 20)
    private String source;

    private Long actorId;

    private Long orderId;

    @Column(nullable = false, length = 300)
    private String reason;

    @Column(nullable = false)
    private Instant createdAt;
}
