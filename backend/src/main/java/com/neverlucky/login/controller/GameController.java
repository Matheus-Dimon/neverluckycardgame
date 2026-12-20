package com.neverlucky.login.controller;

import com.neverlucky.login.dto.*;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.GameService;
import com.neverlucky.login.service.InviteCodeStore;
import com.neverlucky.login.service.MatchmakingService;
import com.neverlucky.login.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Autowired;
import com.neverlucky.login.service.ModerationService;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/game")
public class GameController {

    private final GameService       gameService;
    private final MatchmakingService matchmaking;
    private final UserService        userService;
    @Autowired private ModerationService moderation;
    @Autowired private com.neverlucky.login.service.MoveLedger moves;

    @Autowired private com.neverlucky.login.cosmetics.EmoteService emotes;

    private final InviteCodeStore    inviteCodes;

    public GameController(GameService gameService,
                           MatchmakingService matchmaking,
                           UserService userService,
                           InviteCodeStore inviteCodes) {
        this.gameService  = gameService;
        this.matchmaking  = matchmaking;
        this.userService  = userService;
        this.inviteCodes  = inviteCodes;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // HELPERS
    // ─────────────────────────────────────────────────────────────────────────

    private User currentUser(Authentication auth) {
        if (auth == null) throw new SecurityException("Not authenticated");
        User u = userService.findByUsername(auth.getName());
        if (u == null) throw new SecurityException("User not found");
        return u;
    }

    private ResponseEntity<ProblemDetail> forbidden(String detail) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, detail);
        p.setType(URI.create("/errors/forbidden"));
        p.setTitle("Forbidden");
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(p);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // INVITES (by friend)
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping("/invite/{friendId}")
    public ResponseEntity<GameDTO> inviteFriend(@PathVariable Long friendId,
                                                 Authentication auth) {
        User user = currentUser(auth);
        User friend = userService.findById(friendId).orElse(null);
        if (friend == null || friend.isDeleted()) throw new IllegalArgumentException("User not found");
        if (moderation.isBlockedEitherWay(user.getId(), friendId)) throw new IllegalStateException("Blocked");
        return ResponseEntity.ok(gameService.inviteFriend(user.getId(), friendId));
    }

    @PostMapping("/{gameId}/accept")
    public ResponseEntity<?> acceptInvite(@PathVariable Long gameId, Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(gameService.acceptInvite(gameId, user.getId()));
    }

    @PostMapping("/{gameId}/decline")
    public ResponseEntity<?> declineInvite(@PathVariable Long gameId, Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(gameService.declineInvite(gameId, user.getId()));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // INVITE BY CODE / LINK
    // ─────────────────────────────────────────────────────────────────────────

    /** Create a 6-character alphanumeric invite code for the host. */
    @PostMapping("/invite/code")
    public ResponseEntity<Map<String, Object>> createInviteCode(Authentication auth) {
        User user = currentUser(auth);
        GameDTO game = gameService.inviteFriend(user.getId(), user.getId()); // placeholder P2
        // Generate a short unique code
        String code = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        inviteCodes.put(code, game.getId());
        return ResponseEntity.ok(Map.of("code", code, "gameId", game.getId()));
    }

    /** Join a game using an invite code. */
    @PostMapping("/invite/code/{code}/join")
    public ResponseEntity<?> joinByCode(@PathVariable String code, Authentication auth) {
        User user = currentUser(auth);
        Long gameId = inviteCodes.take(code.toUpperCase());
        if (gameId == null)
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Invalid or expired invite code"));
        return ResponseEntity.ok(gameService.acceptInvite(gameId, user.getId()));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MATCHMAKING QUEUE
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping("/queue/join")
    public ResponseEntity<QueueStatusDTO> joinQueue(Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(matchmaking.join(user.getId()));
    }

    @DeleteMapping("/queue/leave")
    public ResponseEntity<Void> leaveQueue(Authentication auth) {
        User user = currentUser(auth);
        matchmaking.leave(user.getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/queue/status")
    public ResponseEntity<QueueStatusDTO> queueStatus(Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(matchmaking.status(user.getId()));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // LISTS
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/pending")
    public ResponseEntity<List<GameDTO>> pendingInvites(Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(gameService.getPendingInvites(user.getId()));
    }

    @GetMapping("/active")
    public ResponseEntity<List<GameDTO>> activeGames(Authentication auth) {
        User user = currentUser(auth);
        return ResponseEntity.ok(gameService.getActiveGamesForUser(user.getId()));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GAME STATE
    // ─────────────────────────────────────────────────────────────────────────

    @GetMapping("/{gameId}")
    public ResponseEntity<?> getGame(@PathVariable Long gameId, Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        String playerKey = game.playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(gameService.getGameForPlayer(gameId, user.getId()));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SETUP PHASES
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping("/{gameId}/passive-skills")
    public ResponseEntity<?> selectPassiveSkills(@PathVariable Long gameId,
                                                  @Valid @RequestBody SetupRequest req,
                                                  Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        String playerKey = game.playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(
                gameService.selectPassiveSkills(gameId, playerKey, req.getPassiveSkills(), user.getId()));
    }

    @PostMapping("/{gameId}/deck")
    public ResponseEntity<?> selectDeck(@PathVariable Long gameId,
                                         @Valid @RequestBody SetupRequest req,
                                         Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        String playerKey = game.playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(
                gameService.selectDeck(gameId, playerKey, req.getDeckCards(), user.getId()));
    }

    @PostMapping("/{gameId}/hero-powers")
    public ResponseEntity<?> selectHeroPowers(@PathVariable Long gameId,
                                               @Valid @RequestBody SetupRequest req,
                                               Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        String playerKey = game.playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(
                gameService.selectHeroPowers(gameId, playerKey, req.getHeroPowers(), user.getId()));
    }

    @PostMapping("/{gameId}/hero")
    public ResponseEntity<?> selectHero(@PathVariable Long gameId,
                                         @Valid @RequestBody HeroRequest req,
                                         Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        String playerKey = game.playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(gameService.selectHero(gameId, playerKey, req.hero(), req.talents(), user.getId()));
    }

    /** Confirm hero, passives, deck and hero powers at once, from a preset saved in the account. */
    @PostMapping("/{gameId}/preset/{slot}")
    public ResponseEntity<?> usePreset(@PathVariable Long gameId, @PathVariable int slot,
                                        @Valid @RequestBody(required = false) TalentsRequest req,
                                        Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        String playerKey = game.playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(gameService.usePreset(gameId, playerKey, slot, req == null ? null : req.talents(), user.getId()));
    }

    /** Last step before the match: ask to play first or second. */
    @PostMapping("/{gameId}/turn-choice")
    public ResponseEntity<?> chooseTurn(@PathVariable Long gameId,
                                         @Valid @RequestBody TurnChoiceRequest req,
                                         Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        String playerKey = game.playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(gameService.chooseTurn(gameId, playerKey, req.first(), user.getId()));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // IN-GAME ACTIONS
    // ─────────────────────────────────────────────────────────────────────────


    /**
     * A move sent again with the same X-Move-Id (a retry after the connection dropped) is answered
     * with the match as it is, and never applied a second time. Checked before whose turn it is,
     * so a repeated end of turn is not refused as "not your turn".
     */
    private ResponseEntity<?> once(Long gameId, String moveId, User user, java.util.function.Supplier<ResponseEntity<?>> move) {
        return moves.once(gameId, moveId, move,
                () -> ResponseEntity.ok(gameService.getGameForPlayer(gameId, user.getId())),
                response -> response.getStatusCode().is2xxSuccessful());
    }

    @PostMapping("/{gameId}/end-turn")
    public ResponseEntity<?> endTurn(@PathVariable Long gameId, Authentication auth,
                                     @RequestHeader(value = "X-Move-Id", required = false) String moveId) {
        User user = currentUser(auth);
        return once(gameId, moveId, user, () -> {
            GameSeats game = gameService.getSeats(gameId);
            String playerKey = game.playerKeyOf(user.getId());
            if (playerKey == null || !game.isTurnOf(playerKey))
                return forbidden("It is not your turn");
            return ResponseEntity.ok(gameService.endTurn(gameId, playerKey, user.getId()));
        });
    }

    @PostMapping("/{gameId}/play-card")
    public ResponseEntity<?> playCard(@PathVariable Long gameId,
                                       @Valid @RequestBody PlayCardRequest req,
                                       Authentication auth,
                                       @RequestHeader(value = "X-Move-Id", required = false) String moveId) {
        User user = currentUser(auth);
        return once(gameId, moveId, user, () -> {
            GameSeats game = gameService.getSeats(gameId);
            String playerKey = game.playerKeyOf(user.getId());
            if (playerKey == null || !game.isTurnOf(playerKey))
                return forbidden("It is not your turn");
            return ResponseEntity.ok(
                    gameService.playCard(gameId, req.getCardId(), playerKey,
                                         req.getTargetId(), req.getTargetIsHero(), user.getId()));
        });
    }

    @PostMapping("/{gameId}/attack")
    public ResponseEntity<?> attack(@PathVariable Long gameId,
                                     @Valid @RequestBody AttackRequest req,
                                     Authentication auth,
                                     @RequestHeader(value = "X-Move-Id", required = false) String moveId) {
        User user = currentUser(auth);
        return once(gameId, moveId, user, () -> {
            GameSeats game = gameService.getSeats(gameId);
            String playerKey = game.playerKeyOf(user.getId());
            if (playerKey == null || !game.isTurnOf(playerKey))
                return forbidden("It is not your turn");
            return ResponseEntity.ok(
                    gameService.attack(gameId, req.getAttackerId(),
                                       req.getTargetId(), req.getTargetIsHero(), playerKey, user.getId()));
        });
    }

    @PostMapping("/{gameId}/hero-power")
    public ResponseEntity<?> useHeroPower(@PathVariable Long gameId,
                                           @Valid @RequestBody HeroPowerRequest req,
                                           Authentication auth,
                                           @RequestHeader(value = "X-Move-Id", required = false) String moveId) {
        User user = currentUser(auth);
        return once(gameId, moveId, user, () -> {
            GameSeats game = gameService.getSeats(gameId);
            String playerKey = game.playerKeyOf(user.getId());
            if (playerKey == null || !game.isTurnOf(playerKey))
                return forbidden("It is not your turn");
            return ResponseEntity.ok(
                    gameService.useHeroPower(gameId, playerKey, req.getPowerId(),
                                             req.getTargetId(), req.getTargetIsHero(),
                                             req.getSecondTargetId(), user.getId()));
        });
    }

    @PostMapping("/{gameId}/surrender")
    public ResponseEntity<?> surrender(@PathVariable Long gameId, Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        String playerKey = game.playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(gameService.surrender(gameId, playerKey, user.getId()));
    }

    public record EmoteRequest(String itemId) {}

    /** The hero of who asks does one of their emotes; the other side sees it. The rules never know of it. */
    @PostMapping("/{gameId}/emote")
    public ResponseEntity<?> emote(@PathVariable Long gameId, @RequestBody EmoteRequest req, Authentication auth) {
        User user = currentUser(auth);
        GameSeats game = gameService.getSeats(gameId);
        if (game.playerKeyOf(user.getId()) == null) return forbidden("You are not a participant in this game");
        return emotes.send(gameId, game, user, req == null ? null : req.itemId())
                ? ResponseEntity.noContent().build()
                : ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).build();
    }

    /** Ranked only: win against somebody who stopped playing. */
    @PostMapping("/{gameId}/claim-victory")
    public ResponseEntity<?> claimVictory(@PathVariable Long gameId, Authentication auth) {
        User user = currentUser(auth);
        String playerKey = gameService.getSeats(gameId).playerKeyOf(user.getId());
        if (playerKey == null) return forbidden("You are not a participant in this game");
        return ResponseEntity.ok(gameService.claimVictory(gameId, playerKey, user.getId()));
    }
}
