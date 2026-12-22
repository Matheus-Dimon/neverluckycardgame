package com.neverlucky.login.service;

import com.neverlucky.login.model.NicknameChange;
import com.neverlucky.login.model.User;
import com.neverlucky.login.payments.ProductCatalog;
import com.neverlucky.login.payments.ShopOrder;
import com.neverlucky.login.payments.ShopOrderRepository;
import com.neverlucky.login.repository.NicknameChangeRepository;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * The nickname: the name the other players see, while the username is only for logging in. The first
 * one is free, at sign-up or later; each one after it spends a change bought in the shop.
 *
 * A nickname is never another player's nickname or username, whatever the capitals, so nobody can
 * pass for somebody else and one name always means one player (see UserRepository.findByPublicName).
 */
@Service
public class NicknameService {

    public static final int MIN = 3, MAX = 20;
    /** Letters of the Latin alphabet with or without accents, digits, _ and single spaces inside. */
    private static final Pattern ALLOWED = Pattern.compile("^[A-Za-zÀ-ÖØ-öø-ÿ0-9_]+( [A-Za-zÀ-ÖØ-öø-ÿ0-9_]+)*$");
    private static final Set<String> RESERVED = Set.of("admin", "administrador", "moderador", "moderator", "suporte", "support",
            "neverlucky", "equipe", "staff", "bot");

    /** name: what the others see. chosen: whether it is a nickname already. changes: bought and not spent. */
    public record Status(String name, boolean chosen, long changes) {}

    private final UserRepository users;
    private final NicknameChangeRepository history;
    private final ShopOrderRepository orders;
    private final Clock clock;

    public NicknameService(UserRepository users, NicknameChangeRepository history, ShopOrderRepository orders, Clock clock) {
        this.users = users;
        this.history = history;
        this.orders = orders;
        this.clock = clock;
    }

    public static String key(String name) {
        return name.toLowerCase(Locale.ROOT);
    }

    /** A name of the staff, whatever the capitals: no nickname, and no username at sign-up (whose name is shown without one). */
    public static boolean isReserved(String name) {
        return name != null && RESERVED.contains(key(name.trim()));
    }

    /** The name as it will be kept, or an error the player understands. userId: whose it will be, null at sign-up. */
    public String check(String wanted, Long userId) {
        String name = wanted == null ? "" : wanted.trim();
        if (name.length() < MIN || name.length() > MAX || !ALLOWED.matcher(name).matches()) {
            throw new IllegalArgumentException("Invalid nickname");
        }
        String key = key(name);
        if (RESERVED.contains(key) || key.startsWith("bot ") || key.startsWith(AccountService.DELETED_PREFIX)) {
            throw new IllegalArgumentException("Nickname not allowed");
        }
        if (users.countOthersNamed(key, userId == null ? -1L : userId) > 0) throw new IllegalStateException("Nickname already in use");
        return name;
    }

    public boolean isNickname(String name) {
        return users.existsByNicknameKey(key(name));
    }

    public Status status(User user) {
        return new Status(user.getPublicName(), user.getNickname() != null, changes(user.getId()));
    }

    /** Bought and paid, less the ones spent. A refund takes the change back while it was not spent. */
    private long changes(Long userId) {
        long bought = orders.countByUserIdAndProductIdAndStatus(userId, ProductCatalog.NICKNAME, ShopOrder.Status.PAID);
        return Math.max(0, bought - history.countByUserIdAndPaidTrue(userId));
    }

    @Transactional
    public Status choose(Long userId, String wanted) {
        User user = users.lockById(userId).orElseThrow(); // two clicks at once must not share one change
        String name = check(wanted, userId);
        String old = user.getNickname();
        if (name.equals(old)) return status(user);
        boolean paid = old != null;
        if (paid && changes(userId) < 1) throw new IllegalStateException("No nickname change available");
        record(userId, old, name, paid);
        user.setNickname(name);
        users.saveAndFlush(user);
        return status(user);
    }

    /** The one chosen at sign-up: the free one. */
    public void record(Long userId, String old, String name, boolean paid) {
        NicknameChange change = new NicknameChange();
        change.setUserId(userId);
        change.setOldName(old);
        change.setNewName(name);
        change.setPaid(paid);
        change.setCreatedAt(clock.instant());
        history.save(change);
    }
}
