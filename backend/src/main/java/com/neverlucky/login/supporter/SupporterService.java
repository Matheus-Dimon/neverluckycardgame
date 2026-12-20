package com.neverlucky.login.supporter;

import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.model.SupporterPeriod;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.SupporterPeriodRepository;
import com.neverlucky.login.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;

/**
 * Supporters: people who keep the dungeon lit. 30 days per purchase (Pix has no automatic renewal:
 * renewing is buying again, and the new time starts where the current one ends). It gives the
 * supporter seal, the item of the month, the name in the credits and, among the rest, no ads.
 *
 * Every purchase is a row (start, end, order, what it gave), and so is how it ended: expired,
 * canceled by an admin (with a reason) or refunded. Expiring or being canceled keeps every
 * cosmetic already given; only a refund takes back what that purchase gave.
 *
 * Nothing here is read by a match.
 */
@Service
public class SupporterService {

    private static final Logger log = LoggerFactory.getLogger(SupporterService.class);
    static final ZoneId BRAZIL = ZoneId.of("America/Sao_Paulo");

    public static final String SEAL = "badge_apoiador";

    /** The item of each month: given with a purchase whose time starts in that month (Brasília). */
    static final Map<YearMonth, String> MONTHLY = Map.of(
            YearMonth.of(2026, 12), "title_lanterna",
            YearMonth.of(2027, 1), "frame_lanterna",
            YearMonth.of(2027, 2), "board_lanterna");

    /** No more than this much time paid ahead. */
    static final Duration MAX_AHEAD = Duration.ofDays(62);

    public record PeriodView(Long id, Long orderId, Instant startsAt, Instant endsAt, String status,
                             String endReason, List<String> granted) {}

    public record Status(boolean enabled, boolean active, Instant since, Instant endsAt, String monthlyItem,
                         int priceBrlCents, int priceUsdCents, String product, boolean canRenew) {}

    private final SupporterConfig config;
    private final SupporterPeriodRepository periods;
    private final CosmeticService cosmetics;
    private final UserRepository users;
    private final Clock clock;

    public SupporterService(SupporterConfig config, SupporterPeriodRepository periods, CosmeticService cosmetics,
                            UserRepository users, Clock clock) {
        this.config = config;
        this.periods = periods;
        this.cosmetics = cosmetics;
        this.users = users;
        this.clock = clock;
    }

    public boolean activeNow(Long userId) {
        Instant now = clock.instant();
        return periods.findByUserIdOrderByStartsAt(userId).stream().anyMatch(p -> p.coversAt(now));
    }

    public Status status(Long userId) {
        Instant now = clock.instant();
        List<SupporterPeriod> mine = periods.findByUserIdOrderByStartsAt(userId);
        boolean active = mine.stream().anyMatch(p -> p.coversAt(now));
        Instant end = paidUntil(mine, now);
        Instant since = mine.stream().filter(p -> p.getStatus() != SupporterPeriod.Status.REFUNDED)
                .map(SupporterPeriod::getStartsAt).min(Comparator.naturalOrder()).orElse(null);
        String monthly = MONTHLY.get(YearMonth.from(now.atZone(BRAZIL)));
        boolean canRenew = config.enabled() && (end == null || end.isBefore(now.plus(MAX_AHEAD).minus(SupporterConfig.PERIOD)));
        return new Status(config.enabled(), active, since, active ? end : null, monthly,
                config.priceBrlCents(), config.priceUsdCents(), SupporterConfig.PRODUCT, canRenew);
    }

    /** Until when the time already paid lasts (null if none from now on). */
    private static Instant paidUntil(List<SupporterPeriod> mine, Instant now) {
        return mine.stream().filter(p -> p.getStatus() == SupporterPeriod.Status.ACTIVE && p.getEndsAt().isAfter(now))
                .map(SupporterPeriod::getEndsAt).max(Comparator.naturalOrder()).orElse(null);
    }

    /** Refuses a purchase that would pay too far ahead. Called before the order is made. */
    public void checkCanBuy(Long userId) {
        if (!status(userId).canRenew()) throw new IllegalStateException("Already a supporter");
    }

    public List<PeriodView> history(Long userId) {
        return periods.findByUserIdOrderByStartsAt(userId).stream().map(SupporterService::view).toList();
    }

    private static PeriodView view(SupporterPeriod p) {
        List<String> granted = p.getGrantedItems() == null || p.getGrantedItems().isBlank() ? List.of()
                : List.of(p.getGrantedItems().split(","));
        return new PeriodView(p.getId(), p.getOrderId(), p.getStartsAt(), p.getEndsAt(), p.getStatus().name(),
                p.getEndReason(), granted);
    }

    // ── called by the order, inside its transaction ─────────────────────────

    /** An order for supporter was paid: 30 more days, starting where the paid time ends. Once per order. */
    @Transactional
    public void onPaid(Long userId, Long orderId) {
        if (periods.findByOrderId(orderId).isPresent()) return;
        Instant now = clock.instant();
        Instant until = paidUntil(periods.findByUserIdOrderByStartsAt(userId), now);
        Instant start = until == null ? now : until;
        SupporterPeriod period = new SupporterPeriod();
        period.setUserId(userId);
        period.setOrderId(orderId);
        period.setStartsAt(start);
        period.setEndsAt(start.plus(SupporterConfig.PERIOD));
        period.setStatus(SupporterPeriod.Status.ACTIVE);
        period.setCreatedAt(now);
        List<String> given = new ArrayList<>();
        CosmeticService.Cause cause = new CosmeticService.Cause(CosmeticService.Source.SUPPORTER, null, orderId, "supporter order paid");
        if (cosmetics.grant(userId, SEAL, cause)) given.add(SEAL);
        String monthly = MONTHLY.get(YearMonth.from(start.atZone(BRAZIL)));
        if (monthly != null && cosmetics.grant(userId, monthly, cause)) given.add(monthly);
        period.setGrantedItems(String.join(",", given));
        periods.save(period);
        log.info("Supporter period for user {}: {} to {} (order {})", userId, period.getStartsAt(), period.getEndsAt(), orderId);
    }

    /** The order was refunded: its time ends now and what it gave is taken back. */
    @Transactional
    public void onRefunded(Long userId, Long orderId, String detail) {
        SupporterPeriod period = periods.findByOrderId(orderId).orElse(null);
        if (period == null || period.getStatus() == SupporterPeriod.Status.REFUNDED) return;
        Instant now = clock.instant();
        period.setStatus(SupporterPeriod.Status.REFUNDED);
        period.setEndedAt(now);
        period.setEndReason(detail);
        if (period.getEndsAt().isAfter(now)) period.setEndsAt(now.isAfter(period.getStartsAt()) ? now : period.getStartsAt());
        for (String item : view(period).granted()) {
            cosmetics.revoke(userId, item, new CosmeticService.Cause(CosmeticService.Source.SUPPORTER, null, orderId,
                    "supporter order " + detail));
        }
    }

    // ── admin ───────────────────────────────────────────────────────────────

    /**
     * Ends the account's supporter time now (time ahead included), with a reason. No money moves
     * here (a refund is done at the provider) and no cosmetic is taken.
     */
    @Transactional
    public List<PeriodView> cancel(Long userId, Long adminId, String reason) {
        if (reason == null || reason.isBlank()) throw new IllegalArgumentException("A reason is required");
        Instant now = clock.instant();
        for (SupporterPeriod p : periods.findByUserIdOrderByStartsAt(userId)) {
            if (p.getStatus() != SupporterPeriod.Status.ACTIVE || !p.getEndsAt().isAfter(now)) continue;
            p.setStatus(SupporterPeriod.Status.CANCELED);
            p.setEndedAt(now);
            p.setEndReason(reason.trim().length() > 300 ? reason.trim().substring(0, 300) : reason.trim());
            p.setActorId(adminId);
            if (p.getStartsAt().isBefore(now)) p.setEndsAt(now);
        }
        return history(userId);
    }

    /** The names in the credits: who supported (and was not refunded), by when they first did. */
    public List<String> credits() {
        List<Long> ids = periods.supporters(SupporterPeriod.Status.REFUNDED);
        Map<Long, User> byId = new HashMap<>();
        users.findAllById(ids).forEach(u -> byId.put(u.getId(), u));
        return ids.stream().map(byId::get).filter(u -> u != null && !u.isDeleted()).map(User::getPublicName).toList();
    }
}
