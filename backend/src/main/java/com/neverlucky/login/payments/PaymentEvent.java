package com.neverlucky.login.payments;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** A notice from a payment provider, kept once by its key. */
@Entity
@Data
@Table(name = "payment_events")
public class PaymentEvent {

    public enum Outcome { APPLIED, DUPLICATE, IGNORED, UNKNOWN_ORDER, INVALID_SIGNATURE, ERROR }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String provider;

    @Column(nullable = false, length = 120, unique = true)
    private String eventKey;

    private Long orderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Outcome outcome;

    @Column(nullable = false)
    private Instant createdAt;
}
