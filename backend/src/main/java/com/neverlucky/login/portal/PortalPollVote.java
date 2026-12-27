package com.neverlucky.login.portal;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** An account's vote in a poll: one per account and poll (changing it rewrites this row). */
@Entity
@Data
@Table(name = "portal_poll_votes", uniqueConstraints = @UniqueConstraint(columnNames = {"poll_id", "user_id"}))
public class PortalPollVote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long pollId;

    @Column(nullable = false)
    private Long optionId;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Instant votedAt;
}
