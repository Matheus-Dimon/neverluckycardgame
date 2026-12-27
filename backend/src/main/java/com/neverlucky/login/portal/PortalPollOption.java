package com.neverlucky.login.portal;

import jakarta.persistence.*;
import lombok.Data;

/** One answer of a poll, in both languages, in its place in the list. */
@Entity
@Data
@Table(name = "portal_poll_options")
public class PortalPollOption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long pollId;

    @Column(nullable = false, length = 100)
    private String labelPt;

    @Column(nullable = false, length = 100)
    private String labelEn;

    @Column(nullable = false)
    private Integer position;
}
