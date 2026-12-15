package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** An item an account owns. revokedAt: taken back (refund, chargeback, a grant by mistake). */
@Entity
@Data
@Table(name = "user_cosmetics", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "item_id"}))
public class UserCosmetic {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 60)
    private String itemId;

    @Column(nullable = false, length = 20)
    private String source;

    @Column(nullable = false)
    private Instant grantedAt;

    private Instant revokedAt;

    public boolean isOwned() {
        return revokedAt == null;
    }
}
