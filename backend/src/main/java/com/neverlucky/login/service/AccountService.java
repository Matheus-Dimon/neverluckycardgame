package com.neverlucky.login.service;

import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.payments.ShopOrderRepository;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * What a player does with their own account: the e-mail for recovering the password, and deleting it.
 *
 * Deleting keeps the row of the user, so the matches of other players still have an opponent, but
 * takes away everything personal: the name becomes "deleted_<id>", the e-mail and password go, and
 * so do friends, requests, blocks, decks, progress and places in the rankings.
 */
@Service
public class AccountService {

    public static final String DELETED_PREFIX = "deleted_";
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]{1,64}@[^@\\s]+\\.[^@\\s]{2,}$");

    private final UserRepository users;
    private final PresetRepository presets;
    private final PlayerProgressRepository progress;
    private final ChallengeScoreRepository challengeScores;
    private final com.neverlucky.login.repository.RogueRunRepository rogueRuns;
    private final com.neverlucky.login.repository.TalentBuildRepository talentBuilds;
    private final RankedStatsRepository rankedStats;
    private final FriendshipRepository friendships;
    private final FriendRequestRepository friendRequests;
    private final UserBlockRepository blocks;
    private final PasswordResetTokenRepository resetTokens;
    private final GameRepository games;
    private final GameService gameService;
    private final MatchmakingService matchmaking;
    private final CosmeticService cosmetics;
    private final ShopOrderRepository orders;
    private final SeasonProgressRepository seasonProgress;
    private final SeasonClaimRepository seasonClaims;
    private final CosmeticTrialRepository trials;
    private final NicknameChangeRepository nicknames;
    private final Clock clock;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();

    public AccountService(UserRepository users, PresetRepository presets, PlayerProgressRepository progress,
                          ChallengeScoreRepository challengeScores, RankedStatsRepository rankedStats,
                          FriendshipRepository friendships, FriendRequestRepository friendRequests,
                          UserBlockRepository blocks, PasswordResetTokenRepository resetTokens,
                          GameRepository games, GameService gameService, MatchmakingService matchmaking,
                          CosmeticService cosmetics, ShopOrderRepository orders,
                          SeasonProgressRepository seasonProgress, SeasonClaimRepository seasonClaims,
                          CosmeticTrialRepository trials, com.neverlucky.login.repository.RogueRunRepository rogueRuns,
                          com.neverlucky.login.repository.TalentBuildRepository talentBuilds,
                          NicknameChangeRepository nicknames, Clock clock) {
        this.users = users;
        this.presets = presets;
        this.progress = progress;
        this.challengeScores = challengeScores;
        this.rogueRuns = rogueRuns;
        this.talentBuilds = talentBuilds;
        this.rankedStats = rankedStats;
        this.friendships = friendships;
        this.friendRequests = friendRequests;
        this.blocks = blocks;
        this.resetTokens = resetTokens;
        this.games = games;
        this.gameService = gameService;
        this.matchmaking = matchmaking;
        this.cosmetics = cosmetics;
        this.orders = orders;
        this.seasonProgress = seasonProgress;
        this.seasonClaims = seasonClaims;
        this.trials = trials;
        this.nicknames = nicknames;
        this.clock = clock;
    }

    /** Lowercase and trimmed, or null when it is not an e-mail. */
    public static String normalizeEmail(String email) {
        if (email == null) return null;
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        return normalized.length() <= 254 && EMAIL.matcher(normalized).matches() ? normalized : null;
    }

    /** Sets (or, with a blank one, removes) the e-mail. The password confirms it is the owner. */
    @Transactional
    public void changeEmail(User account, String email, String password) {
        User user = asItIsNow(account);
        requirePassword(user, password);
        if (email == null || email.isBlank()) {
            user.setEmail(null);
        } else {
            String normalized = normalizeEmail(email);
            if (normalized == null) throw new IllegalArgumentException("Invalid email");
            User other = users.findByEmail(normalized);
            if (other != null && !other.getId().equals(user.getId())) throw new IllegalStateException("Email already in use");
            user.setEmail(normalized);
        }
        users.save(user);
    }

    /** confirmUsername must be the player's name, typed again, besides the password. */
    @Transactional
    public void delete(User account, String password, String confirmUsername) {
        User user = asItIsNow(account);
        requirePassword(user, password);
        if (!user.getUsername().equals(confirmUsername)) throw new IllegalArgumentException("Type your username to confirm");
        Long id = user.getId();

        matchmaking.leave(id);
        for (GameDTO game : gameService.getActiveGamesForUser(id)) {
            gameService.surrender(game.getId(), id.equals(game.getPlayer1Id()) ? "player1" : "player2", id);
        }
        for (Game invite : games.findByInvitedUserIdAndStatus(id, Game.GameStatus.PENDING)) invite.setStatus(Game.GameStatus.DECLINED);
        for (Game invite : games.findByStatusAndPlayer1Id(Game.GameStatus.PENDING, id)) invite.setStatus(Game.GameStatus.DECLINED);

        friendships.deleteAll(friendships.findFriendsByUser(user));
        friendRequests.deleteAllOf(user);
        blocks.deleteAllOf(id);
        presets.deleteAll(presets.findByUserIdOrderBySlot(id));
        progress.deleteById(id);
        challengeScores.deleteAllOf(id);
        rogueRuns.deleteAllOf(id);
        talentBuilds.deleteAllOf(id);
        rankedStats.deleteById(id);
        resetTokens.deleteByUserId(id);
        cosmetics.forget(id);
        // The season and the skins tried go with the progress; supporter time stays, like the orders
        seasonProgress.deleteAllOf(id);
        seasonClaims.deleteAllOf(id);
        trials.deleteAllOf(id);
        orders.forgetEmailOf(id);
        nicknames.deleteAllOf(id);

        byte[] secret = new byte[32];
        random.nextBytes(secret);
        user.setUsername(DELETED_PREFIX + id);
        user.setNickname(null);
        user.setPassword(encoder.encode(Base64.getEncoder().encodeToString(secret))); // nobody knows it
        user.setEmail(null);
        user.setOnline(false);
        user.setDeletedAt(clock.instant());
        users.save(user);
    }

    /**
     * The account read again and held until the change is saved: the one the request brought
     * (SignedInAccount) was read at its start, and saving it would undo what changed meanwhile.
     */
    private User asItIsNow(User account) {
        return users.lockById(account.getId()).orElseThrow(() -> new SecurityException("Not authenticated"));
    }

    private void requirePassword(User user, String password) {
        if (password == null || !encoder.matches(password, user.getPassword())) {
            throw new SecurityException("Wrong password");
        }
    }
}
