package com.neverlucky.login.portal;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** A poll of the community. The portal shows the newest active one. */
@Entity
@Data
@Table(name = "portal_polls")
public class PortalPoll {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String questionPt;

    @Column(nullable = false, length = 200)
    private String questionEn;

    @Column(nullable = false)
    private Boolean active = false;

    @Column(nullable = false)
    private Instant createdAt;
}
