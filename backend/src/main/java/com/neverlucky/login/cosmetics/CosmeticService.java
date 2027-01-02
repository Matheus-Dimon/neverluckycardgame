package com.neverlucky.login.cosmetics;

import com.neverlucky.login.model.CosmeticAudit;
import com.neverlucky.login.model.CosmeticTrial;
import com.neverlucky.login.model.EquippedCosmetic;
import com.neverlucky.login.model.UserCosmetic;
import com.neverlucky.login.repository.CosmeticAuditRepository;
import com.neverlucky.login.repository.CosmeticTrialRepository;
import com.neverlucky.login.repository.EquippedCosmeticRepository;
import com.neverlucky.login.repository.UserCosmeticRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.*;

/**
 * What each account owns and wears. The server is the only one who decides it: an item is owned
 * when a grant says so (an admin, an order paid, a pack, the pass) and stops being owned when it is
 * revoked. Every grant and revocation is written to the audit, with who did it and why.
 *
 * Nothing here is read by the rules of a match.
 */
@Service
public class CosmeticService {

    public enum Source { PURCHASE, GRANT, FOUNDER, PASS, SUPPORTER, REWARD }

    /** Who or what gave or took an item. actorId: the admin; orderId: the order. */
    public record Cause(Source source, Long actorId, Long orderId, String reason) {
        public static Cause admin(Long actorId, String reason) {
            return new Cause(Source.GRANT, actorId, null, reason);
        }
    }

    public record Owned(String itemId, String source, Instant grantedAt) {}

    /** A skin tried for a day (see TrialService): worn while it lasts, never owned. */
    public record Trial(String itemId, Instant expiresAt) {}

    public record Inventory(List<Owned> owned, Map<String, String> equipped, List<Trial> trials) {}

    private final CosmeticCatalog catalog;
    private final UserCosmeticRepository owned;
    private final EquippedCosmeticRepository equipped;
    private final CosmeticAuditRepository audit;
    private final CosmeticTrialRepository trials;
    private final Clock clock;

    public CosmeticService(CosmeticCatalog catalog, UserCosmeticRepository owned, EquippedCosmeticRepository equipped,
                           CosmeticAuditRepository audit, CosmeticTrialRepository trials, Clock clock) {
        this.catalog = catalog;
        this.owned = owned;
        this.equipped = equipped;
        this.audit = audit;
        this.trials = trials;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Inventory inventory(Long userId) {
        List<Owned> items = owned.findByUserIdAndRevokedAtIsNullOrderByGrantedAt(userId).stream()
                .map(o -> new Owned(o.getItemId(), o.getSource(), o.getGrantedAt()))
                .toList();
        List<Trial> trying = trials.activeOf(List.of(userId), clock.instant()).stream()
                .map(t -> new Trial(t.getItemId(), t.getExpiresAt()))
                .toList();
        return new Inventory(items, equippedOf(userId), trying);
    }

    public boolean owns(Long userId, String itemId) {
        return catalog.find(itemId).filter(CosmeticItem::free).isPresent()
                || owned.existsByUserIdAndItemIdAndRevokedAtIsNull(userId, itemId);
    }

    /** Owned, or being tried right now: what may be worn. */
    public boolean canWear(Long userId, String itemId) {
        return owns(userId, itemId) || trials.activeOf(List.of(userId), clock.instant()).stream()
                .anyMatch(t -> t.getItemId().equals(itemId));
    }

    /**
     * Gives the item. Owning it already changes nothing and returns false: a grant delivered twice
     * (a webhook retried, an admin clicking twice) gives it once. An item revoked before comes back.
     */
    @Transactional
    public boolean grant(Long userId, String itemId, Cause cause) {
        CosmeticItem item = catalog.find(itemId).orElseThrow(() -> new IllegalArgumentException("Unknown item"));
        requireReason(cause);
        Instant now = clock.instant();
        UserCosmetic row = owned.findByUserIdAndItemId(userId, item.id()).orElse(null);
        if (row != null && row.isOwned()) return false;
        if (row == null) {
            row = new UserCosmetic();
            row.setUserId(userId);
            row.setItemId(item.id());
        }
        row.setSource(cause.source().name());
        row.setGrantedAt(now);
        row.setRevokedAt(null);
        owned.save(row);
        record(userId, item.id(), "GRANT", cause, now);
        return true;
    }

    /** Takes the item back and out of its slot. Not owning it changes nothing and returns false. */
    @Transactional
    public boolean revoke(Long userId, String itemId, Cause cause) {
        requireReason(cause);
        UserCosmetic row = owned.findByUserIdAndItemId(userId, itemId).orElse(null);
        if (row == null || !row.isOwned()) return false;
        Instant now = clock.instant();
        row.setRevokedAt(now);
        owned.save(row);
        equipped.unequipItem(userId, itemId);
        record(userId, itemId, "REVOKE", cause, now);
        return true;
    }

    /** Wears an item the account owns, in place of the one in the same slot. */
    @Transactional
    public Map<String, String> equip(Long userId, String itemId) {
        CosmeticItem item = catalog.find(itemId).filter(CosmeticItem::wearable)
                .orElseThrow(() -> new IllegalArgumentException("Unknown item"));
        if (!canWear(userId, item.id())) throw new SecurityException("Item not owned");
        equipped.save(new EquippedCosmetic(userId, item.slot(), item.id()));
        return equippedOf(userId);
    }

    /** Back to the look everyone has, in one slot. */
    @Transactional
    public Map<String, String> unequip(Long userId, String slot) {
        if (slot == null || slot.isBlank()) throw new IllegalArgumentException("Unknown slot");
        equipped.deleteById(new EquippedCosmetic.Key(userId, slot));
        return equippedOf(userId);
    }

    /**
     * slot -> item of each of these accounts, only items still owned or still being tried (a trial
     * that ended just stops showing). Read once per match.
     */
    @Transactional(readOnly = true)
    public Map<Long, Map<String, String>> equippedOf(Collection<Long> userIds) {
        Map<Long, Map<String, String>> result = new HashMap<>();
        // Theirs, or being tried: asked once for all of them, not once for each item
        Set<String> theirs = new HashSet<>();
        for (CosmeticTrial t : trials.activeOf(userIds, clock.instant())) theirs.add(t.getUserId() + ":" + t.getItemId());
        for (UserCosmetic o : owned.findByUserIdInAndRevokedAtIsNull(userIds)) theirs.add(o.getUserId() + ":" + o.getItemId());
        for (EquippedCosmetic e : equipped.findByUserIdIn(userIds)) {
            CosmeticItem item = catalog.find(e.getItemId()).filter(CosmeticItem::wearable).orElse(null);
            if (item == null || !item.free() && !theirs.contains(e.getUserId() + ":" + e.getItemId())) continue;
            result.computeIfAbsent(e.getUserId(), k -> new TreeMap<>()).put(e.getSlot(), e.getItemId());
        }
        return result;
    }

    private Map<String, String> equippedOf(Long userId) {
        return equippedOf(List.of(userId)).getOrDefault(userId, Map.of());
    }

    @Transactional(readOnly = true)
    public List<CosmeticAudit> history(Long userId) {
        return audit.findByUserIdOrderByCreatedAtDesc(userId);
    }

    /** A deleted account keeps what it owned on record (orders point to it) but wears nothing. */
    @Transactional
    public void forget(Long userId) {
        equipped.deleteAllOf(userId);
    }

    private void record(Long userId, String itemId, String action, Cause cause, Instant now) {
        CosmeticAudit entry = new CosmeticAudit();
        entry.setUserId(userId);
        entry.setItemId(itemId);
        entry.setAction(action);
        entry.setSource(cause.source().name());
        entry.setActorId(cause.actorId());
        entry.setOrderId(cause.orderId());
        String reason = cause.reason().trim();
        entry.setReason(reason.length() > 300 ? reason.substring(0, 300) : reason);
        entry.setCreatedAt(now);
        audit.save(entry);
    }

    private static void requireReason(Cause cause) {
        if (cause == null || cause.source() == null || cause.reason() == null || cause.reason().isBlank()) {
            throw new IllegalArgumentException("A reason is required");
        }
    }
}
