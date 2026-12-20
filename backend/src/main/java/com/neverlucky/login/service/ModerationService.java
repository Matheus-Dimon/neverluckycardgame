package com.neverlucky.login.service;

import com.neverlucky.login.model.PlayerReport;
import com.neverlucky.login.model.User;
import com.neverlucky.login.model.UserBlock;
import com.neverlucky.login.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.util.List;

/**
 * Reporting and blocking players, the minimum: a report is only kept for the owner to read (see
 * docs/OPERACAO.md); a block ends the friendship and stops requests and invites both ways.
 */
@Service
public class ModerationService {

    /** Reports one player may send in a day, so the table is not flooded. */
    static final int REPORTS_PER_DAY = 10;

    private final UserRepository users;
    private final PlayerReportRepository reports;
    private final UserBlockRepository blocks;
    private final FriendshipRepository friendships;
    private final FriendRequestRepository friendRequests;
    private final Clock clock;

    public ModerationService(UserRepository users, PlayerReportRepository reports, UserBlockRepository blocks,
                             FriendshipRepository friendships, FriendRequestRepository friendRequests, Clock clock) {
        this.users = users;
        this.reports = reports;
        this.blocks = blocks;
        this.friendships = friendships;
        this.friendRequests = friendRequests;
        this.clock = clock;
    }

    public boolean isBlockedEitherWay(Long a, Long b) {
        return blocks.existsByBlockerIdAndBlockedId(a, b) || blocks.existsByBlockerIdAndBlockedId(b, a);
    }

    @Transactional
    public void report(User reporter, String username, PlayerReport.Reason reason, String details) {
        User reported = target(reporter, username);
        if (reports.countByReporterIdAndCreatedAtAfter(reporter.getId(), clock.instant().minus(Duration.ofDays(1))) >= REPORTS_PER_DAY) {
            throw new IllegalStateException("Too many reports today");
        }
        PlayerReport report = new PlayerReport();
        report.setReporterId(reporter.getId());
        report.setReportedId(reported.getId());
        report.setReason(reason == null ? PlayerReport.Reason.OTHER : reason);
        report.setDetails(details == null || details.isBlank() ? null : details.strip().substring(0, Math.min(500, details.strip().length())));
        report.setCreatedAt(clock.instant());
        reports.save(report);
    }

    @Transactional
    public void block(User blocker, String username) {
        User blocked = target(blocker, username);
        if (!blocks.existsByBlockerIdAndBlockedId(blocker.getId(), blocked.getId())) {
            UserBlock block = new UserBlock();
            block.setBlockerId(blocker.getId());
            block.setBlockedId(blocked.getId());
            block.setCreatedAt(clock.instant());
            blocks.save(block);
        }
        friendships.findByUser1AndUser2OrUser2AndUser1(blocker, blocked, blocker, blocked).ifPresent(friendships::delete);
        friendRequests.deleteBetween(blocker, blocked);
    }

    @Transactional
    public void unblock(User blocker, String username) {
        User blocked = users.findByPublicName(username);
        if (blocked != null) blocks.deleteByBlockerIdAndBlockedId(blocker.getId(), blocked.getId());
    }

    public List<String> blockedBy(User blocker) {
        return blocks.findByBlockerIdOrderByCreatedAtDesc(blocker.getId()).stream()
                .map(b -> users.findById(b.getBlockedId()).map(User::getPublicName).orElse(null))
                .filter(name -> name != null)
                .toList();
    }

    private User target(User me, String username) {
        User other = users.findByPublicName(username);
        if (other == null || other.isDeleted()) throw new IllegalArgumentException("User not found");
        if (other.getId().equals(me.getId())) throw new IllegalArgumentException("Not yourself");
        return other;
    }
}
