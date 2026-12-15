package com.neverlucky.login.ads;

import com.neverlucky.login.cosmetics.CosmeticCatalog;
import com.neverlucky.login.cosmetics.CosmeticItem;
import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.cosmetics.CosmeticType;
import com.neverlucky.login.model.CosmeticTrial;
import com.neverlucky.login.repository.CosmeticTrialRepository;
import com.neverlucky.login.supporter.SupporterService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HexFormat;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Set;

/**
 * Trying a hero skin for a day. A player asks (start), watches an optional ad outside the match,
 * and the server lends the skin (complete). A supporter skips the ad. An ad closed or failed
 * (abandon) lends nothing and takes nothing away. At most ADS_REWARDED_DAILY_CAP loans a day per
 * account, counted on the server, and each start can be completed once. A loan is only a look:
 * it is never ownership, never currency, and a match's rules never read it.
 */
@Service
public class TrialService {

    private static final Logger log = LoggerFactory.getLogger(TrialService.class);
    static final ZoneId BRAZIL = ZoneId.of("America/Sao_Paulo");
    public static final Duration LENGTH = Duration.ofHours(24);
    /** Starts allowed in a day, counting ads closed early, so the table cannot be flooded. */
    static final int STARTS_PER_CAP = 3;
    /** Founder items stay exclusive: only skins sold in the shop or given by the pass can be tried. */
    static final Set<CosmeticItem.Origin> TRIABLE = Set.of(CosmeticItem.Origin.SHOP, CosmeticItem.Origin.PASS);

    public record Started(String token, String itemId, boolean needsAd, int minSeconds) {}
    public record Granted(String itemId, Instant expiresAt, int left) {}
    public record Status(boolean enabled, int cap, int left, boolean needsAd, List<String> triable) {}

    private final AdsConfig config;
    private final CosmeticTrialRepository trials;
    private final CosmeticCatalog catalog;
    private final CosmeticService cosmetics;
    private final SupporterService supporter;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public TrialService(AdsConfig config, CosmeticTrialRepository trials, CosmeticCatalog catalog,
                        CosmeticService cosmetics, SupporterService supporter, Clock clock) {
        this.config = config;
        this.trials = trials;
        this.catalog = catalog;
        this.cosmetics = cosmetics;
        this.supporter = supporter;
        this.clock = clock;
    }

    private LocalDate today() {
        return LocalDate.ofInstant(clock.instant(), BRAZIL);
    }

    public List<String> triable() {
        return catalog.all().stream()
                .filter(i -> i.active() && i.type() == CosmeticType.HERO_SKIN && TRIABLE.contains(i.origin()))
                .map(CosmeticItem::id).toList();
    }

    public Status status(Long userId) {
        int granted = (int) trials.countByUserIdAndDayAndStatus(userId, today(), CosmeticTrial.Status.GRANTED);
        int left = config.rewardedEnabled() ? Math.max(0, config.rewardedDailyCap() - granted) : 0;
        return new Status(config.rewardedEnabled(), config.rewardedDailyCap(), left, !supporter.activeNow(userId),
                config.rewardedEnabled() ? triable() : List.of());
    }

    /** Asks to try a skin. Refused when it is off, the day's loans are used up, or the skin is not triable. */
    @Transactional
    public Started start(Long userId, String itemId) {
        if (!config.rewardedEnabled()) throw new IllegalStateException("Rewarded off");
        CosmeticItem item = catalog.find(itemId == null ? "" : itemId.trim())
                .filter(i -> triable().contains(i.id()))
                .orElseThrow(() -> new IllegalArgumentException("Not triable"));
        if (cosmetics.owns(userId, item.id())) throw new IllegalStateException("Already owned");
        Instant now = clock.instant();
        LocalDate day = today();
        List<CosmeticTrial> mine = trials.findByUserIdAndDayOrderById(userId, day);
        long granted = mine.stream().filter(t -> t.getStatus() == CosmeticTrial.Status.GRANTED).count();
        if (granted >= config.rewardedDailyCap()) throw new IllegalStateException("Daily limit");
        if (mine.size() >= (long) config.rewardedDailyCap() * STARTS_PER_CAP) throw new IllegalStateException("Daily limit");
        if (mine.stream().anyMatch(t -> t.getItemId().equals(item.id()) && t.activeAt(now))) {
            throw new IllegalStateException("Already trying");
        }
        boolean viaSupporter = supporter.activeNow(userId);
        CosmeticTrial trial = new CosmeticTrial();
        trial.setUserId(userId);
        trial.setItemId(item.id());
        trial.setToken(newToken());
        trial.setVia(viaSupporter ? CosmeticTrial.Via.SUPPORTER : CosmeticTrial.Via.AD);
        trial.setStatus(CosmeticTrial.Status.STARTED);
        trial.setDay(day);
        trial.setCreatedAt(now);
        trials.save(trial);
        return new Started(trial.getToken(), item.id(), !viaSupporter, viaSupporter ? 0 : AdsConfig.MIN_AD_SECONDS);
    }

    /**
     * The ad ended (or, for a supporter, there was none): lends the skin for a day. A second call
     * with the same token is refused, and so is one that comes before the ad could have ended.
     */
    @Transactional
    public Granted complete(Long userId, String token) {
        LocalDate day = dayOf(userId, token);
        List<CosmeticTrial> sameDay = trials.lockDay(userId, day);
        CosmeticTrial trial = pick(sameDay, token);
        if (trial.getStatus() == CosmeticTrial.Status.GRANTED) throw new IllegalStateException("Already granted");
        if (trial.getStatus() == CosmeticTrial.Status.ABANDONED) throw new IllegalStateException("Ad not completed");
        Instant now = clock.instant();
        if (!day.equals(today())) throw new IllegalStateException("Trial expired");
        if (trial.getVia() == CosmeticTrial.Via.AD
                && Duration.between(trial.getCreatedAt(), now).getSeconds() < AdsConfig.MIN_AD_SECONDS) {
            throw new IllegalStateException("Ad not completed");
        }
        long granted = sameDay.stream().filter(t -> t.getStatus() == CosmeticTrial.Status.GRANTED).count();
        if (granted >= config.rewardedDailyCap()) throw new IllegalStateException("Daily limit");
        trial.setStatus(CosmeticTrial.Status.GRANTED);
        trial.setGrantedAt(now);
        trial.setExpiresAt(now.plus(LENGTH));
        trials.save(trial);
        log.info("Trial {} lent {} to user {} via {}", trial.getId(), trial.getItemId(), userId, trial.getVia());
        return new Granted(trial.getItemId(), trial.getExpiresAt(), (int) Math.max(0, config.rewardedDailyCap() - granted - 1));
    }

    /** The ad was closed or failed: nothing is lent and nothing is taken. Repeating it changes nothing. */
    @Transactional
    public void abandon(Long userId, String token) {
        CosmeticTrial trial = pick(trials.lockDay(userId, dayOf(userId, token)), token);
        if (trial.getStatus() != CosmeticTrial.Status.STARTED) return;
        trial.setStatus(CosmeticTrial.Status.ABANDONED);
        trials.save(trial);
    }

    /**
     * Every change locks the account's whole day, rows in id order, before reading any of them:
     * two calls of one player take turns and never wait on each other crosswise. Someone else's
     * token reads as unknown, so it says nothing about other accounts.
     */
    private LocalDate dayOf(Long userId, String token) {
        return trials.dayOf(token == null ? "" : token.trim(), userId)
                .orElseThrow(() -> new NoSuchElementException("Trial not found"));
    }

    private static CosmeticTrial pick(List<CosmeticTrial> sameDay, String token) {
        return sameDay.stream().filter(t -> t.getToken().equals(token.trim())).findFirst()
                .orElseThrow(() -> new NoSuchElementException("Trial not found"));
    }

    private String newToken() {
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }
}
