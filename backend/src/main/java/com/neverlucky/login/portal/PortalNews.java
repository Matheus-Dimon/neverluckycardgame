package com.neverlucky.login.portal;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** A piece of news of the portal, in both languages. Shown from publishedAt on, while visible. */
@Entity
@Data
@Table(name = "portal_news")
public class PortalNews {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 140)
    private String titlePt;

    @Column(nullable = false, length = 140)
    private String titleEn;

    @Column(nullable = false, length = 2000)
    private String bodyPt;

    @Column(nullable = false, length = 2000)
    private String bodyEn;

    @Column(nullable = false)
    private Instant publishedAt;

    @Column(nullable = false)
    private Boolean visible = true;
}
