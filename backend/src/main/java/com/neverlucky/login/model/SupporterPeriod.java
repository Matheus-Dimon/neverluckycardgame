package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/**
 * Supporter time bought by one order: a renewal is another row, so every start, renewal,
 * cancellation and refund stays on record. An ACTIVE row past endsAt simply expired.
 */
@Entity
@Data
@Table(name = "supporter_periods")
public class SupporterPeriod {

    public enum Status { ACTIVE, CANCELED, REFUNDED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    private Long orderId;

    @Column(nullable = false)
    private Instant startsAt;

    @Column(nullable = false)
    private Instant endsAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private Status status;

    /** What this purchase gave (comma-separated): taken back only if it is refunded. */
    @Column(nullable = false, length = 400)
    private String grantedItems = "";

    @Column(nullable = false)
    private Instant createdAt;

    private Instant endedAt;

    @Column(length = 300)
    private String endReason;

    private Long actorId;

    public boolean coversAt(Instant now) {
        return status == Status.ACTIVE && !now.isBefore(startsAt) && now.isBefore(endsAt);
    }
}
