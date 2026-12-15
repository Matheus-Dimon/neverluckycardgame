package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;

/** One product event (see AnalyticsService). Nothing in it says who the player is. */
@Entity
@Data
@Table(name = "analytics_events")
public class AnalyticsEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String name;

    @Column(nullable = false, length = 64)
    private String anonId;

    @Column(nullable = false, length = 300)
    private String props = "{}";

    @Column(nullable = false)
    private LocalDate occurredOn;

    @Column(nullable = false)
    private Instant createdAt;
}
