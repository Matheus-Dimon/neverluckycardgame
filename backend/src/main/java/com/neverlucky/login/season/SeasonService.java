package com.neverlucky.login.season;

import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.model.SeasonClaim;
import com.neverlucky.login.model.SeasonProgress;
import com.neverlucky.login.repository.SeasonClaimRepository;
import com.neverlucky.login.repository.SeasonProgressRepository;
import com.neverlucky.login.season.SeasonTrack.Reward;
import com.neverlucky.login.season.SeasonTrack.Track;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

/**
 * The season pass. Any finished match gives xp: online matches are counted by the server when they
 * end; matches the game runs on the device (against the AI, Story, Challenge) are reported by it,
 * no more than one a minute. Both stop at DAILY_XP a day. Each level reached gives its rewards at
 * once (the claim is automatic and can be asked again any time: it never gives twice). Buying the
 * paid track mid-season gives at once every paid reward already reached.
 *
 * Only cosmetics: nothing here is read by a match, and xp never touches ranked points.
 */
@Service
public class SeasonService {

    private static final Logger log = LoggerFactory.getLogger(SeasonService.class);

    public static final int DAILY_XP = 300;
    static final Duration LOCAL_GAP = Duration.ofSeconds(60);
    static final Set<String> LOCAL_MODES = Set.of("solo", "story", "challenge");

    public record RewardView(int level, String track, String itemId, boolean reached, boolean claimed) {}

    public record View(boolean enabled, String id, String namePt, String nameEn, Instant start, Instant end,
                       boolean running, boolean ended, int xp, int level, int levels, int xpPerLevel,
                       int xpToday, int dailyXp, boolean premium, List<RewardView> rewards,
                       String passProduct, int priceBrlCents, int priceUsdCents) {}

    /** A match the server saw end: the two accounts and who won (null on a draw). */
    public record MatchFinished(Long gameId, Long player1, Long player2, Long winner) {}

    private final SeasonConfig config;
    private final SeasonProgressRepository progress;
    private final SeasonClaimRepository claims;
    private final CosmeticService cosmetics;
    private final TransactionTemplate tx;
    private final TransactionTemplate fresh;
    private final Clock clock;

    public SeasonService(SeasonConfig config, SeasonProgressRepository progress, SeasonClaimRepository claims,
                         CosmeticService cosmetics, PlatformTransactionManager transactions, Clock clock) {
        this.config = config;
        this.progress = progress;
        this.claims = claims;
        this.cosmetics = cosmetics;
        // Both always open their own transaction: xp also arrives after a match's transaction
        // committed (onMatchFinished), when joining it would write nothing
        this.tx = new TransactionTemplate(transactions);
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.fresh = new TransactionTemplate(transactions);
        this.fresh.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.clock = clock;
    }

    private SeasonTrack track() {
        return SeasonTrack.of(config.id()).orElseThrow();
    }

    private LocalDate today() {
        return LocalDate.ofInstant(clock.instant(), SeasonConfig.BRAZIL);
    }

    // ── reading ─────────────────────────────────────────────────────────────

    public View view(Long userId) {
        Instant now = clock.instant();
        if (!config.enabled()) {
            return new View(false, null, null, null, null, null, false, false, 0, 0, 0, SeasonTrack.XP_PER_LEVEL,
                    0, DAILY_XP, false, List.of(), null, 0, 0);
        }
        SeasonTrack track = track();
        SeasonProgress row = progress.findByUserIdAndSeasonId(userId, config.id()).orElse(null);
        int xp = row == null ? 0 : row.getXp();
        int level = track.levelOf(xp);
        boolean premium = row != null && row.isPremium();
        int xpToday = row != null && today().equals(row.getXpDay()) ? row.getXpToday() : 0;
        Set<String> got = new HashSet<>();
        claims.findByUserIdAndSeasonId(userId, config.id()).forEach(c -> got.add(c.getLevel() + ":" + c.getTrack()));
        List<RewardView> rewards = track.rewards().stream()
                .map(r -> new RewardView(r.level(), r.track().name(), r.itemId(), r.level() <= level,
                        got.contains(r.level() + ":" + r.track().name())))
                .toList();
        return new View(true, track.id(), track.namePt(), track.nameEn(), config.start(), config.end(),
                config.runningAt(now), config.endedAt(now), xp, level, track.levels(), SeasonTrack.XP_PER_LEVEL,
                xpToday, DAILY_XP, premium, rewards, config.passProductId(), config.priceBrlCents(), config.priceUsdCents());
    }

    /** Whether a season is on the calendar now (the menu shows the pass only then). */
    public boolean runningNow() {
        return config.runningAt(clock.instant());
    }

    /** The paid track of the running season: one of the things that hides ads. */
    public boolean premiumNow(Long userId) {
        if (!config.runningAt(clock.instant())) return false;
        return progress.findByUserIdAndSeasonId(userId, config.id()).map(SeasonProgress::isPremium).orElse(false);
    }

    // ── xp ──────────────────────────────────────────────────────────────────

    /** The server saw an online match end (ranked or between friends): both players get xp. */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onMatchFinished(MatchFinished match) {
        // Nobody stands for a bot (see GameService.finish): only the person gets xp
        if (match.player1() != null && match.player1().equals(match.player2())) return;
        for (Long player : java.util.stream.Stream.of(match.player1(), match.player2()).filter(java.util.Objects::nonNull).toList()) {
            try {
                int xp = player.equals(match.winner()) ? 40 : 25;
                fresh.executeWithoutResult(s -> addXp(player, xp));
            } catch (RuntimeException e) {
                // The match is over and saved whatever happens here
                log.warn("Season xp not given for game {}: {}", match.gameId(), e.getClass().getSimpleName());
            }
        }
    }

    /**
     * A match the game ran on the device. Trusted only so far: at most one a minute, inside the same
     * daily cap, and only xp for looks. Returns the xp given.
     */
    public int reportLocal(Long userId, String mode, boolean won) {
        if (!LOCAL_MODES.contains(mode)) throw new IllegalArgumentException("Unknown mode");
        if (!config.runningAt(clock.instant())) return 0;
        ensureRow(userId);
        Integer given = tx.execute(s -> {
            SeasonProgress row = progress.lock(userId, config.id()).orElseThrow();
            Instant now = clock.instant();
            if (row.getLastLocalAt() != null && row.getLastLocalAt().plus(LOCAL_GAP).isAfter(now)) {
                throw new IllegalStateException("Too soon");
            }
            row.setLastLocalAt(now);
            return credit(row, won ? 30 : 20);
        });
        sync(userId);
        return given == null ? 0 : given;
    }

    /** Adds xp, up to the daily cap; outside the season, nothing. Returns the xp given. */
    public int addXp(Long userId, int amount) {
        if (amount <= 0 || !config.runningAt(clock.instant())) return 0;
        ensureRow(userId);
        Integer given = tx.execute(s -> credit(progress.lock(userId, config.id()).orElseThrow(), amount));
        sync(userId);
        return given == null ? 0 : given;
    }

    private int credit(SeasonProgress row, int amount) {
        LocalDate today = today();
        if (!today.equals(row.getXpDay())) {
            row.setXpDay(today);
            row.setXpToday(0);
        }
        int given = Math.max(0, Math.min(amount, DAILY_XP - row.getXpToday()));
        row.setXp(row.getXp() + given);
        row.setXpToday(row.getXpToday() + given);
        return given;
    }

    /** The account's row in this season, made once even if two requests arrive together. */
    private void ensureRow(Long userId) {
        ensureRow(userId, config.id());
    }

    private void ensureRow(Long userId, String seasonId) {
        if (progress.findByUserIdAndSeasonId(userId, seasonId).isPresent()) return;
        try {
            fresh.executeWithoutResult(s -> {
                SeasonProgress row = new SeasonProgress();
                row.setUserId(userId);
                row.setSeasonId(seasonId);
                progress.saveAndFlush(row);
            });
        } catch (DataIntegrityViolationException raced) {
            // The other request made it
        }
    }

    // ── rewards ─────────────────────────────────────────────────────────────

    /**
     * Gives every reward reached and not given yet (the paid ones only with the paid track). Safe to
     * call any number of times, also at once: the unique claim lets each reward through once.
     * Also after the season ended, for what was reached while it ran.
     */
    public View claim(Long userId) {
        sync(userId);
        return view(userId);
    }

    void sync(Long userId) {
        if (!config.enabled()) return;
        sync(userId, config.id());
    }

    private void sync(Long userId, String seasonId) {
        SeasonTrack track = SeasonTrack.of(seasonId).orElse(null);
        if (track == null) return;
        SeasonProgress row = progress.findByUserIdAndSeasonId(userId, seasonId).orElse(null);
        if (row == null) return;
        int level = track.levelOf(row.getXp());
        Set<String> got = new HashSet<>();
        claims.findByUserIdAndSeasonId(userId, seasonId).forEach(c -> got.add(c.getLevel() + ":" + c.getTrack()));
        for (Reward reward : track.rewards()) {
            if (reward.level() > level || got.contains(reward.level() + ":" + reward.track().name())) continue;
            if (reward.track() == Track.PREMIUM && !row.isPremium()) continue;
            give(userId, seasonId, reward, row.getPremiumOrderId());
        }
    }

    private void give(Long userId, String seasonId, Reward reward, Long orderId) {
        try {
            fresh.executeWithoutResult(s -> {
                SeasonClaim claim = new SeasonClaim();
                claim.setUserId(userId);
                claim.setSeasonId(seasonId);
                claim.setLevel(reward.level());
                claim.setTrack(reward.track().name());
                claim.setItemId(reward.itemId());
                claim.setClaimedAt(clock.instant());
                claims.saveAndFlush(claim);
                cosmetics.grant(userId, reward.itemId(), new CosmeticService.Cause(CosmeticService.Source.PASS, null,
                        reward.track() == Track.PREMIUM ? orderId : null,
                        "season " + seasonId + " level " + reward.level() + " " + reward.track().name().toLowerCase()));
            });
        } catch (DataIntegrityViolationException alreadyGiven) {
            // Another request gave it a moment ago: once is enough
        }
    }

    // ── the paid track (called by the order, inside its transaction) ─────────

    /** The order for the paid track was paid. The rewards follow with sync, after the order is saved. */
    public void markPremium(Long userId, String seasonId, Long orderId) {
        ensureRow(userId, seasonId);
        SeasonProgress row = progress.lock(userId, seasonId).orElseThrow();
        if (row.isPremium()) return;
        row.setPremiumAt(clock.instant());
        row.setPremiumOrderId(orderId);
    }

    /** Gives what the paid track has reached (after markPremium's transaction). */
    public void syncSeason(Long userId, String seasonId) {
        sync(userId, seasonId);
    }

    /** The paid track was refunded: it ends, and its rewards are taken back. The free ones stay. */
    public void dropPremium(Long userId, String seasonId, Long orderId) {
        SeasonProgress row = progress.lock(userId, seasonId).orElse(null);
        if (row == null || !row.isPremium() || !Objects.equals(row.getPremiumOrderId(), orderId)) return;
        row.setPremiumAt(null);
        row.setPremiumOrderId(null);
        for (SeasonClaim claim : claims.findByUserIdAndSeasonIdAndTrack(userId, seasonId, Track.PREMIUM.name())) {
            cosmetics.revoke(userId, claim.getItemId(), new CosmeticService.Cause(CosmeticService.Source.PASS, null, orderId,
                    "season " + seasonId + " pass refunded"));
            claims.delete(claim);
        }
    }

    /** Whether this account already has the paid track of that season. */
    public boolean hasPremium(Long userId, String seasonId) {
        return progress.findByUserIdAndSeasonId(userId, seasonId).map(SeasonProgress::isPremium).orElse(false);
    }
}
