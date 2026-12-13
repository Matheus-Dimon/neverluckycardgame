package com.neverlucky.login.service;

import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.dto.CardDTO;
import com.neverlucky.login.dto.PlayerStateDTO;
import com.neverlucky.login.dto.PresetDTO;
import com.neverlucky.login.model.*;
import com.neverlucky.login.repository.GameRepository;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class GameService {

    static final int MAX_LANE_SIZE  = 7;
    static final int MAX_ARMOR      = 30;

    private final GameRepository gameRepository;
    private final UserRepository userRepository;
    private final CardCatalogService catalog;
    private final NotificationService notificationService;
    private final PresetService presets;

    public GameService(GameRepository gameRepository,
                       UserRepository userRepository,
                       CardCatalogService catalog,
                       NotificationService notificationService,
                       PresetService presets) {
        this.gameRepository      = gameRepository;
        this.userRepository      = userRepository;
        this.catalog             = catalog;
        this.notificationService = notificationService;
        this.presets             = presets;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // INVITES
    // ─────────────────────────────────────────────────────────────────────────

    public GameDTO inviteFriend(Long player1Id, Long friendId) {
        User player1 = findUser(player1Id);
        User friend  = findUser(friendId);

        Game game = new Game();
        game.setPlayer1(player1);
        game.setInvitedUser(friend);
        game.setStatus(Game.GameStatus.PENDING);
        game.setGamePhase(Game.GamePhase.START_MENU);
        game.setTurn(Game.Turn.PLAYER1);
        game.setTurnCount(1);
        game.setGameOver(false);
        game.setPlayer1State(emptyPlayerState());
        game.setPlayer2State(emptyPlayerState());

        GameDTO dto = convertToDTO(gameRepository.save(game), null);
        notificationService.notifyUser(friend.getUsername(), "GAME_INVITE",
                java.util.Map.of("gameId", dto.getId(), "fromUser",
                        com.neverlucky.login.dto.UserDTO.from(player1)));
        return dto;
    }

    public GameDTO acceptInvite(Long gameId, Long player2Id) {
        Game game    = findGame(gameId);
        User player2 = findUser(player2Id);

        if (game.getStatus() != Game.GameStatus.PENDING)
            throw new IllegalStateException("Invitation is not pending");
        if (!game.getInvitedUser().getId().equals(player2Id))
            throw new SecurityException("You are not the invited player");

        game.setPlayer2(player2);
        game.setStatus(Game.GameStatus.ACTIVE);
        game.setGamePhase(Game.GamePhase.PASSIVE_SKILLS);

        GameDTO dto = convertToDTO(gameRepository.save(game), player2Id);
        notificationService.notifyUser(game.getPlayer1().getUsername(), "GAME_ACCEPTED",
                java.util.Map.of("gameId", dto.getId(), "fromUser",
                        com.neverlucky.login.dto.UserDTO.from(player2)));
        return dto;
    }

    public GameDTO declineInvite(Long gameId, Long playerId) {
        Game game = findGame(gameId);

        if (game.getStatus() != Game.GameStatus.PENDING)
            throw new IllegalStateException("Invitation is not pending");
        if (!game.getInvitedUser().getId().equals(playerId))
            throw new SecurityException("You are not the invited player");

        game.setStatus(Game.GameStatus.DECLINED);
        GameDTO dto = convertToDTO(gameRepository.save(game), playerId);
        notificationService.notifyUser(game.getPlayer1().getUsername(), "GAME_DECLINED",
                java.util.Map.of("gameId", dto.getId()));
        return dto;
    }

    /** Create a game between two queue-matched players. */
    public GameDTO createQueueGame(Long player1Id, Long player2Id) {
        User player1 = findUser(player1Id);
        User player2 = findUser(player2Id);

        Game game = new Game();
        game.setPlayer1(player1);
        game.setPlayer2(player2);
        game.setStatus(Game.GameStatus.ACTIVE);
        game.setGamePhase(Game.GamePhase.PASSIVE_SKILLS);
        game.setTurn(Game.Turn.PLAYER1);
        game.setTurnCount(1);
        game.setGameOver(false);
        game.setPlayer1State(emptyPlayerState());
        game.setPlayer2State(emptyPlayerState());

        return convertToDTO(gameRepository.save(game), null);
    }

    public List<GameDTO> getPendingInvites(Long userId) {
        return gameRepository.findByInvitedUserIdAndStatus(userId, Game.GameStatus.PENDING)
                .stream().map(g -> convertToDTO(g, userId)).collect(Collectors.toList());
    }

    public List<GameDTO> getActiveGamesForUser(Long userId) {
        List<Game> games = new ArrayList<>();
        games.addAll(gameRepository.findByPlayer1IdAndStatus(userId, Game.GameStatus.ACTIVE));
        games.addAll(gameRepository.findByPlayer2IdAndStatus(userId, Game.GameStatus.ACTIVE));
        return games.stream().map(g -> convertToDTO(g, userId)).collect(Collectors.toList());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GAME STATE
    // ─────────────────────────────────────────────────────────────────────────

    public GameDTO getGame(Long gameId) {
        return convertToDTO(findGame(gameId), null);
    }

    public GameDTO getGameForPlayer(Long gameId, Long viewerId) {
        return convertToDTO(findGame(gameId), viewerId);
    }

    public GameDTO startGame(Long gameId) {
        Game game = findGame(gameId);
        game.setGamePhase(Game.GamePhase.PLAYING);
        GameDTO dto = convertToDTO(gameRepository.save(game), null);
        notifyGameUpdate(game);
        return dto;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SETUP PHASES
    // ─────────────────────────────────────────────────────────────────────────

    public GameDTO selectPassiveSkills(Long gameId, String playerKey,
                                       List<String> skills, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        if (skills == null || skills.size() < 3)
            throw new IllegalArgumentException("Select exactly 3 passive skills");

        ps.setPassiveSkills(new ArrayList<>(skills.subList(0, Math.min(3, skills.size()))));

        return finishSetupStep(game, viewerId);
    }

    public GameDTO selectDeck(Long gameId, String playerKey,
                              List<String> cardIds, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        if (cardIds == null || cardIds.size() < 15)
            throw new IllegalArgumentException("Deck must have at least 15 cards");

        for (String cid : cardIds)
            if (!catalog.exists(cid)) throw new IllegalArgumentException("Unknown card: " + cid);

        buildDeck(ps, cardIds, game.getTurnCount());

        return finishSetupStep(game, viewerId);
    }

    public GameDTO selectHeroPowers(Long gameId, String playerKey,
                                    List<String> powers, Long viewerId) {
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        if (powers == null || powers.size() < 2)
            throw new IllegalArgumentException("Select at least 2 hero powers");

        ps.setHeroPowers(new ArrayList<>(powers.subList(0, Math.min(2, powers.size()))));

        return finishSetupStep(game, viewerId);
    }

    /** Confirms the whole setup at once with one of the player's saved presets. */
    public GameDTO usePreset(Long gameId, String playerKey, int slot, Long userId) {
        PresetDTO preset = presets.get(userId, slot);
        Game game = findGameInSetup(gameId);
        PlayerState ps = resolveState(game, playerKey);

        ps.setPassiveSkills(new ArrayList<>(preset.passiveSkills()));
        buildDeck(ps, preset.deckCards(), game.getTurnCount());
        ps.setHeroPowers(new ArrayList<>(preset.heroPowers()));

        return finishSetupStep(game, userId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // IN-GAME ACTIONS
    // ─────────────────────────────────────────────────────────────────────────

    public GameDTO endTurn(Long gameId, Long viewerId) {
        Game game = findGame(gameId);

        boolean wasPlayer1Turn = game.getTurn() == Game.Turn.PLAYER1;
        game.setTurn(wasPlayer1Turn ? Game.Turn.PLAYER2 : Game.Turn.PLAYER1);
        if (!wasPlayer1Turn) game.setTurnCount(game.getTurnCount() + 1);

        PlayerState next = wasPlayer1Turn ? game.getPlayer2State() : game.getPlayer1State();
        int newMax = Math.min(10, next.getMaxMana() + 1);
        next.setMaxMana(newMax);
        next.setMana(newMax);
        next.setUsedHeroPowers(new ArrayList<>());

        if (!next.getDeck().isEmpty())
            next.getHand().add(next.getDeck().remove(0));

        int currentTurn = game.getTurnCount();
        for (Card c : next.getMeleeField())  { c.setCanAttack(true); c.setCurrentTurn(currentTurn); }
        for (Card c : next.getRangedField()) { c.setCanAttack(true); c.setCurrentTurn(currentTurn); }

        Game saved = gameRepository.save(game);
        notifyGameUpdate(saved);
        return convertToDTO(saved, viewerId);
    }

    public GameDTO playCard(Long gameId, String cardId, String playerKey,
                            String targetId, Boolean targetIsHero, Long viewerId) {
        Game game = findGame(gameId);
        validateTurn(game, playerKey);

        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);

        Card card = ps.getHand().stream()
                .filter(c -> c.getUniqueId().equals(cardId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Card not found in hand"));

        // Apply mana-cost passive (-1 cost, min 1)
        int effectiveMana = card.getMana();
        if (hasPassive(ps, "passive_cheaper_minions", "passive_cheaper_minions_p2"))
            effectiveMana = Math.max(1, effectiveMana - 1);

        if (ps.getMana() < effectiveMana)
            throw new IllegalStateException("Not enough mana");

        // Lane limit check
        List<Card> targetLane = card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField();
        if (targetLane.size() >= MAX_LANE_SIZE)
            throw new IllegalStateException("Lane is full (max " + MAX_LANE_SIZE + " cards)");

        ps.setMana(ps.getMana() - effectiveMana);
        ps.getHand().remove(card);

        // Apply per-card passive boosts before placing
        applyPassivesToCard(card, ps.getPassiveSkills());

        int currentTurn = game.getTurnCount();
        card.setTurnPlayed(currentTurn);
        card.setCurrentTurn(currentTurn);
        card.setCanAttack(card.hasCharge());
        card.setImmuneFirstTurn(card.hasImmunity());

        if (card.getLane() == Card.Lane.MELEE) ps.getMeleeField().add(card);
        else                                   ps.getRangedField().add(card);

        applyBattlecry(card, ps, opp, game, targetId, targetIsHero);
        checkGameOver(game);

        Game saved = gameRepository.save(game);
        notifyGameUpdate(saved);
        return convertToDTO(saved, viewerId);
    }

    public GameDTO attack(Long gameId, String attackerId, String targetId,
                          Boolean targetIsHero, String playerKey, Long viewerId) {
        Game game = findGame(gameId);
        validateTurn(game, playerKey);

        PlayerState atk = resolveState(game, playerKey);
        PlayerState def = opposingState(game, playerKey);

        Card attacker = findInField(atk, attackerId);
        if (attacker == null)
            throw new IllegalArgumentException("Attacker not found in your field");
        if (!Boolean.TRUE.equals(attacker.getCanAttack()))
            throw new IllegalStateException("Card cannot attack this turn");

        if (!Boolean.TRUE.equals(targetIsHero) && targetId != null) {
            Card target = findInField(def, targetId);
            if (target == null) throw new IllegalArgumentException("Target not found");

            if (hasAnyTaunt(def) && !target.hasTaunt())
                throw new IllegalStateException("Must attack a taunted unit first");

            if (Boolean.TRUE.equals(target.getImmuneFirstTurn())
                    && target.getTurnPlayed() == game.getTurnCount())
                throw new IllegalStateException("Target is immune this turn");

            resolveCardCombat(attacker, target, atk, def, game);
        } else {
            if (hasAnyTaunt(def))
                throw new IllegalStateException("Must attack a taunted unit first");

            int dmg       = attacker.getAttack();
            int remaining = Math.max(0, def.getArmor() - dmg);
            int overflow  = dmg - def.getArmor();
            def.setArmor(remaining);
            if (overflow > 0) def.setHp(def.getHp() - overflow);

            if (attacker.hasLifesteal())
                atk.setHp(Math.min(45, atk.getHp() + dmg)); // cap at 45 to prevent infinite overheal
        }

        attacker.setCanAttack(false);
        checkGameOver(game);

        Game saved = gameRepository.save(game);
        notifyGameUpdate(saved);
        return convertToDTO(saved, viewerId);
    }

    public GameDTO useHeroPower(Long gameId, String playerKey, String powerId,
                                String targetId, Boolean targetIsHero, Long viewerId) {
        Game game = findGameForUpdate(gameId);
        validateTurn(game, playerKey);

        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);

        if (!ps.getHeroPowers().contains(powerId))
            throw new IllegalArgumentException("Hero power not available");
        if (ps.getUsedHeroPowers().contains(powerId))
            throw new IllegalStateException("Hero power already used this turn");

        applyHeroPower(powerId, ps, opp, game, targetId, targetIsHero);
        ps.getUsedHeroPowers().add(powerId);

        checkGameOver(game);
        Game saved = gameRepository.save(game);
        notifyGameUpdate(saved);
        return convertToDTO(saved, viewerId);
    }

    public GameDTO surrender(Long gameId, String playerKey, Long viewerId) {
        Game game = findGame(gameId);
        game.setGameOver(true);
        game.setWinner("player1".equals(playerKey) ? "player2" : "player1");
        game.setStatus(Game.GameStatus.FINISHED);
        Game saved = gameRepository.save(game);
        notifyGameUpdate(saved);
        return convertToDTO(saved, viewerId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — GAME RULES
    // ─────────────────────────────────────────────────────────────────────────

    private void applyBattlecry(Card card, PlayerState own, PlayerState opp,
                                 Game game, String targetId, Boolean targetIsHero) {
        if (card.getEffects() == null) return;

        for (String effect : card.getEffects()) {
            switch (effect) {
                case "BATTLECRY_DAMAGE_ALL" -> {
                    killWeak(opp.getMeleeField(),  1, opp);
                    killWeak(opp.getRangedField(), 1, opp);
                }
                case "BATTLECRY_BUFF_ALLIES" -> {
                    buffField(own.getMeleeField(),  1, 1, card.getUniqueId());
                    buffField(own.getRangedField(), 1, 1, card.getUniqueId());
                }
                case "BATTLECRY_DRAW" -> {
                    if (!own.getDeck().isEmpty()) own.getHand().add(own.getDeck().remove(0));
                }
                case "BATTLECRY_HEAL_TARGET" -> {
                    int heal = card.getHealValue() != null ? card.getHealValue() : 3;
                    applyHeal(own, opp, game, targetId, targetIsHero, heal);
                }
                default -> { /* passive effects handled inline */ }
            }
        }
    }

    private void buffField(List<Card> field, int atk, int def, String excludeId) {
        for (Card c : field) {
            if (!c.getUniqueId().equals(excludeId)) {
                c.setAttack(c.getAttack() + atk);
                c.setDefense(c.getDefense() + def);
            }
        }
    }

    private void applyHeroPower(String powerId, PlayerState ps, PlayerState opp,
                                 Game game, String targetId, Boolean targetIsHero) {
        // Apply hero-power cost passive discount (validation already happened — just for reference)
        switch (powerId) {
            case "p1_fireblast", "p2_fireblast" ->
                applyDamage(ps, opp, game, targetId, targetIsHero, 5);
            case "p1_divine_healing", "p2_divine_healing" ->
                applyHeal(ps, opp, game, targetId, targetIsHero, 5);
            case "p1_armor", "p2_armor" ->
                ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + 4));
            case "p1_draw", "p2_draw" -> {
                for (int i = 0; i < 2; i++)
                    if (!ps.getDeck().isEmpty()) ps.getHand().add(ps.getDeck().remove(0));
            }
            case "p1_charge", "p2_charge" ->
                ps.getMeleeField().forEach(c -> c.setCanAttack(true));
            case "p1_damage_all", "p2_damage_all" -> {
                killWeak(opp.getMeleeField(),  2, opp);
                killWeak(opp.getRangedField(), 2, opp);
            }
            case "p1_mana_boost", "p2_mana_boost" ->
                ps.setMana(ps.getMana() + 2);
            case "p1_resurrect", "p2_resurrect" -> {
                if (!ps.getGraveyard().isEmpty()) {
                    // Deterministic: take most recently dead card (last in graveyard)
                    Card revived = ps.getGraveyard().remove(ps.getGraveyard().size() - 1);
                    revived.setCanAttack(false);
                    revived.setImmuneFirstTurn(false);
                    revived.setTurnPlayed(-1);
                    ps.getHand().add(revived);
                }
            }
        }
    }

    private void resolveCardCombat(Card attacker, Card target,
                                    PlayerState atkState, PlayerState defState, Game game) {
        int atkDmg = attacker.getAttack();
        int defDmg = target.getAttack();

        boolean targetDies   = atkDmg >= target.getDefense();
        boolean attackerDies = false;

        // Counter-attack only melee vs melee
        if (target.getLane() == Card.Lane.MELEE && attacker.getLane() == Card.Lane.MELEE)
            attackerDies = defDmg >= attacker.getDefense();

        if (attacker.hasLifesteal())
            atkState.setHp(Math.min(45, atkState.getHp() + atkDmg));

        if (targetDies) {
            removeFromField(defState, target);
            defState.getGraveyard().add(target);
            triggerDeathrattle(target, atkState, defState, game);
        } else {
            target.setDefense(target.getDefense() - atkDmg);
        }

        if (attackerDies) {
            removeFromField(atkState, attacker);
            atkState.getGraveyard().add(attacker);
            triggerDeathrattle(attacker, defState, atkState, game);
        } else if (!targetDies) {
            attacker.setDefense(attacker.getDefense() - defDmg);
        }
    }

    /**
     * Deterministic deathrattle: deals 2 damage to the enemy unit with the lowest
     * current defense. Ties broken by order in field (melee first, then ranged).
     * No randomness — same board state always produces the same target.
     */
    private void triggerDeathrattle(Card card, PlayerState own, PlayerState opp, Game game) {
        if (card.getEffects() == null || !card.getEffects().contains("DEATHRATTLE_DAMAGE")) return;

        List<Card> allTargets = new ArrayList<>();
        allTargets.addAll(opp.getMeleeField());
        allTargets.addAll(opp.getRangedField());

        if (allTargets.isEmpty()) return;

        // Deterministic: target with lowest defense, tie broken by list order
        Card rndTarget = allTargets.stream()
                .min(Comparator.comparingInt(Card::getDefense))
                .orElse(allTargets.get(0));

        if (2 >= rndTarget.getDefense()) {
            removeFromField(opp, rndTarget);
            opp.getGraveyard().add(rndTarget);
            // Chain deathrattle of killed unit
            triggerDeathrattle(rndTarget, opp, own, game);
        } else {
            rndTarget.setDefense(rndTarget.getDefense() - 2);
        }
    }

    private void applyDamage(PlayerState own, PlayerState opp, Game game,
                              String targetId, Boolean targetIsHero, int amount) {
        if (Boolean.TRUE.equals(targetIsHero)) {
            int remaining = Math.max(0, opp.getArmor() - amount);
            int overflow  = amount - opp.getArmor();
            opp.setArmor(remaining);
            if (overflow > 0) opp.setHp(opp.getHp() - overflow);
        } else if (targetId != null) {
            Card target = findInField(opp, targetId);
            if (target == null) throw new IllegalArgumentException("Target not found");
            if (amount >= target.getDefense()) {
                removeFromField(opp, target);
                opp.getGraveyard().add(target);
                triggerDeathrattle(target, opp, own, game);
            } else {
                target.setDefense(target.getDefense() - amount);
            }
        }
    }

    private void applyHeal(PlayerState own, PlayerState opp, Game game,
                            String targetId, Boolean targetIsHero, int amount) {
        if (Boolean.TRUE.equals(targetIsHero)) {
            // Overheal allowed — no cap (design decision)
            own.setHp(own.getHp() + amount);
        } else if (targetId != null) {
            Card found = findInField(own, targetId);
            if (found == null) found = findInField(opp, targetId);
            if (found == null) throw new IllegalArgumentException("Target not found");
            final Card target = found;
            // Heal up to base max defense from catalog; overheal on own units OK
            catalog.find(target.getCardId()).ifPresentOrElse(
                def -> target.setDefense(target.getDefense() + amount), // allow overheal
                () -> target.setDefense(target.getDefense() + amount));
        }
    }

    private void killWeak(List<Card> field, int dmg, PlayerState owner) {
        List<Card> dying = field.stream()
                .filter(c -> c.getDefense() <= dmg)
                .collect(Collectors.toList());
        field.removeAll(dying);
        owner.getGraveyard().addAll(dying);
        for (Card c : field) if (!dying.contains(c)) c.setDefense(c.getDefense() - dmg);
    }

    private boolean hasAnyTaunt(PlayerState ps) {
        return ps.getMeleeField().stream().anyMatch(Card::hasTaunt)
            || ps.getRangedField().stream().anyMatch(Card::hasTaunt);
    }

    private void validateTurn(Game game, String playerKey) {
        String currentKey = game.getTurn() == Game.Turn.PLAYER1 ? "player1" : "player2";
        if (!playerKey.equals(currentKey)) throw new IllegalStateException("Not your turn");
    }

    private void checkGameOver(Game game) {
        if (game.getPlayer1State().getHp() <= 0) {
            game.setGameOver(true);
            game.setWinner("player2");
            game.setStatus(Game.GameStatus.FINISHED);
        } else if (game.getPlayer2State().getHp() <= 0) {
            game.setGameOver(true);
            game.setWinner("player1");
            game.setStatus(Game.GameStatus.FINISHED);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — PASSIVE SKILLS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns true if the PlayerState has any of the given passive skill IDs.
     * Covers both P1 and P2 variants (which share the same suffix pattern).
     */
    private boolean hasPassive(PlayerState ps, String... passiveIds) {
        if (ps.getPassiveSkills() == null) return false;
        for (String passiveId : passiveIds)
            if (ps.getPassiveSkills().contains(passiveId)) return true;
        return false;
    }

    /**
     * Apply "on-play" passive buffs to a card the moment it enters the field.
     * Per-card effects: attack boost, defense boost, ranged attack bonus,
     * melee charge, and cost reduction are handled here.
     */
    private void applyPassivesToCard(Card card, List<String> passiveSkills) {
        if (passiveSkills == null) return;
        for (String id : passiveSkills) {
            switch (id) {
                case "passive_hp_boost", "passive_hp_boost_p2" ->
                    card.setDefense(card.getDefense() + 3);
                case "passive_atk_boost", "passive_atk_boost_p2" ->
                    card.setAttack(card.getAttack() + 3);
                case "passive_ranged_damage", "passive_ranged_damage_p2" -> {
                    if (card.getLane() == Card.Lane.RANGED)
                        card.setAttack(card.getAttack() + 4);
                }
                case "passive_charge_melee", "passive_charge_melee_p2" -> {
                    if (card.getLane() == Card.Lane.MELEE
                            && !card.getEffects().contains("CHARGE")) {
                        card.getEffects().add("CHARGE");
                        card.setCanAttack(true); // already on field, grant immediately
                    }
                }
                // manaCost passive is applied before placement (in playCard)
                default -> { /* other passives are starting-state only */ }
            }
        }
    }

    /**
     * Apply passives that affect the starting state of a player (called once
     * when both players have finished hero-power selection and the game begins).
     */
    private void applyStartingPassives(PlayerState ps) {
        if (ps.getPassiveSkills() == null) return;
        for (String id : ps.getPassiveSkills()) {
            switch (id) {
                case "passive_hp_hero", "passive_hp_hero_p2" ->
                    ps.setHp(ps.getHp() + 15);
                case "passive_armor_start", "passive_armor_start_p2" ->
                    ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + 15));
                case "passive_mana_regen", "passive_mana_regen_p2" -> {
                    ps.setMaxMana(Math.min(10, ps.getMaxMana() + 1));
                    ps.setMana(ps.getMaxMana());
                }
                default -> { /* per-card passives applied at play time */ }
            }
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — SETUP
    // ─────────────────────────────────────────────────────────────────────────

    private void buildDeck(PlayerState ps, List<String> cardIds, int turn) {
        ps.getDeck().clear();
        for (String cid : cardIds)
            ps.getDeck().add(catalog.buildCard(cid, turn));
    }

    /**
     * Moves the game past every phase both players have completed and tells them about it.
     * A preset completes all phases at once, so a single confirmation may skip several.
     */
    private GameDTO finishSetupStep(Game game, Long viewerId) {
        if (completedPhase(game, Game.GamePhase.PASSIVE_SKILLS))
            game.setGamePhase(Game.GamePhase.SETUP);
        if (completedPhase(game, Game.GamePhase.SETUP))
            game.setGamePhase(Game.GamePhase.HERO_POWER_OPTIONS);
        if (completedPhase(game, Game.GamePhase.HERO_POWER_OPTIONS)) {
            drawInitialHands(game);
            game.setGamePhase(Game.GamePhase.PLAYING);
        }

        Game saved = gameRepository.save(game);
        notifyGameUpdate(saved);
        return convertToDTO(saved, viewerId);
    }

    private boolean completedPhase(Game game, Game.GamePhase phase) {
        return game.getGamePhase() == phase && bothCompleted(game, phase);
    }

    private boolean bothCompleted(Game game, Game.GamePhase phase) {
        return switch (phase) {
            case PASSIVE_SKILLS     -> skillsDone(game.getPlayer1State()) && skillsDone(game.getPlayer2State());
            case SETUP              -> deckDone(game.getPlayer1State())   && deckDone(game.getPlayer2State());
            case HERO_POWER_OPTIONS -> powersDone(game.getPlayer1State()) && powersDone(game.getPlayer2State());
            default -> false;
        };
    }

    private boolean skillsDone(PlayerState ps) { return ps != null && ps.getPassiveSkills() != null && ps.getPassiveSkills().size() >= 3; }
    private boolean deckDone(PlayerState ps)   { return ps != null && ps.getDeck() != null && ps.getDeck().size() >= 15; }
    private boolean powersDone(PlayerState ps) { return ps != null && ps.getHeroPowers() != null && ps.getHeroPowers().size() >= 2; }

    private void drawInitialHands(Game game) {
        // Apply starting passives first (HP, armor, mana)
        applyStartingPassives(game.getPlayer1State());
        applyStartingPassives(game.getPlayer2State());

        // Base hand sizes: P1=4, P2=4; Sabedoria Antiga/Conhecimento Profano grants +3 extra
        int p1Hand = 4 + (hasPassive(game.getPlayer1State(), "passive_card_draw", "passive_card_draw_p2") ? 3 : 0);
        int p2Hand = 4 + (hasPassive(game.getPlayer2State(), "passive_card_draw", "passive_card_draw_p2") ? 3 : 0);

        for (int i = 0; i < p1Hand && !game.getPlayer1State().getDeck().isEmpty(); i++)
            game.getPlayer1State().getHand().add(game.getPlayer1State().getDeck().remove(0));

        for (int i = 0; i < p2Hand && !game.getPlayer2State().getDeck().isEmpty(); i++)
            game.getPlayer2State().getHand().add(game.getPlayer2State().getDeck().remove(0));

        // P2 gets one extra card as compensation for going second (always)
        if (!game.getPlayer2State().getDeck().isEmpty())
            game.getPlayer2State().getHand().add(game.getPlayer2State().getDeck().remove(0));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — NOTIFICATIONS
    // ─────────────────────────────────────────────────────────────────────────

    /** Push the updated game state to both participating players via WebSocket. */
    private void notifyGameUpdate(Game game) {
        if (game.getPlayer1() != null) {
            GameDTO p1View = convertToDTO(game, game.getPlayer1().getId());
            notificationService.notifyUser(game.getPlayer1().getUsername(),
                    "GAME_STATE_UPDATE", p1View);
        }
        if (game.getPlayer2() != null) {
            GameDTO p2View = convertToDTO(game, game.getPlayer2().getId());
            notificationService.notifyUser(game.getPlayer2().getUsername(),
                    "GAME_STATE_UPDATE", p2View);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // PRIVATE — ENTITIES
    // ─────────────────────────────────────────────────────────────────────────

    private Game findGame(Long id) {
        return gameRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Game not found: " + id));
    }

    private Game findGameForUpdate(Long id) {
        return gameRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Game not found: " + id));
    }

    /** A late or repeated confirmation must not touch decks and hands of a match in progress. */
    private Game findGameInSetup(Long id) {
        Game game = findGameForUpdate(id);
        if (game.getGamePhase() == Game.GamePhase.PLAYING)
            throw new IllegalStateException("The game has already started");
        return game;
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
    }

    private PlayerState resolveState(Game game, String playerKey) {
        return switch (playerKey) {
            case "player1" -> game.getPlayer1State();
            case "player2" -> game.getPlayer2State();
            default -> throw new IllegalArgumentException("Invalid playerKey: " + playerKey);
        };
    }

    private PlayerState opposingState(Game game, String playerKey) {
        return "player1".equals(playerKey) ? game.getPlayer2State() : game.getPlayer1State();
    }

    private Card findInField(PlayerState ps, String uniqueId) {
        for (Card c : ps.getMeleeField())  if (c.getUniqueId().equals(uniqueId)) return c;
        for (Card c : ps.getRangedField()) if (c.getUniqueId().equals(uniqueId)) return c;
        return null;
    }

    private void removeFromField(PlayerState ps, Card card) {
        ps.getMeleeField().remove(card);
        ps.getRangedField().remove(card);
    }

    private PlayerState emptyPlayerState() {
        PlayerState ps = new PlayerState();
        ps.setHp(30);
        ps.setMana(1);
        ps.setMaxMana(1);
        ps.setArmor(0);
        ps.setUsedHeroPowers(new ArrayList<>());
        ps.setHand(new ArrayList<>());
        ps.setDeck(new ArrayList<>());
        ps.setMeleeField(new ArrayList<>());
        ps.setRangedField(new ArrayList<>());
        ps.setGraveyard(new ArrayList<>());
        ps.setHeroPowers(new ArrayList<>());
        ps.setPassiveSkills(new ArrayList<>());
        return ps;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DTO CONVERSION
    // ─────────────────────────────────────────────────────────────────────────

    private GameDTO convertToDTO(Game game, Long viewerId) {
        GameDTO dto = new GameDTO();
        dto.setId(game.getId());
        dto.setGamePhase(game.getGamePhase());
        dto.setTurn(game.getTurn());
        dto.setTurnCount(game.getTurnCount());
        dto.setGameOver(game.getGameOver());
        dto.setWinner(game.getWinner());

        if (game.getPlayer1() != null) {
            dto.setPlayer1Id(game.getPlayer1().getId());
            dto.setPlayer1Username(game.getPlayer1().getUsername());
        }
        if (game.getPlayer2() != null) {
            dto.setPlayer2Id(game.getPlayer2().getId());
            dto.setPlayer2Username(game.getPlayer2().getUsername());
        }
        if (game.getInvitedUser() != null) {
            dto.setInvitedUserId(game.getInvitedUser().getId());
            dto.setInvitedUsername(game.getInvitedUser().getUsername());
        }

        boolean viewerIsP1 = viewerId != null && game.getPlayer1() != null
                && viewerId.equals(game.getPlayer1().getId());
        boolean viewerIsP2 = viewerId != null && game.getPlayer2() != null
                && viewerId.equals(game.getPlayer2().getId());

        if (game.getPlayer1State() != null)
            dto.setPlayer1State(toPlayerStateDTO(game.getPlayer1State(), viewerIsP1 || viewerId == null));
        if (game.getPlayer2State() != null)
            dto.setPlayer2State(toPlayerStateDTO(game.getPlayer2State(), viewerIsP2 || viewerId == null));

        dto.setPlayer1PassiveSkillsComplete(skillsDone(game.getPlayer1State()));
        dto.setPlayer2PassiveSkillsComplete(skillsDone(game.getPlayer2State()));
        dto.setPlayer1DeckComplete(deckDone(game.getPlayer1State()));
        dto.setPlayer2DeckComplete(deckDone(game.getPlayer2State()));
        dto.setPlayer1HeroPowersComplete(powersDone(game.getPlayer1State()));
        dto.setPlayer2HeroPowersComplete(powersDone(game.getPlayer2State()));

        return dto;
    }

    private PlayerStateDTO toPlayerStateDTO(PlayerState ps, boolean includePrivate) {
        PlayerStateDTO dto = new PlayerStateDTO();
        dto.setId(ps.getId());
        dto.setHp(ps.getHp());
        dto.setMana(ps.getMana());
        dto.setMaxMana(ps.getMaxMana());
        dto.setArmor(ps.getArmor());
        dto.setUsedHeroPowers(ps.getUsedHeroPowers());
        dto.setHeroPowers(ps.getHeroPowers());
        dto.setPassiveSkills(ps.getPassiveSkills());
        dto.setMeleeField(toCardDTOs(ps.getMeleeField()));
        dto.setRangedField(toCardDTOs(ps.getRangedField()));
        dto.setGraveyardSize(ps.getGraveyard() != null ? ps.getGraveyard().size() : 0);

        if (includePrivate) {
            dto.setHand(toCardDTOs(ps.getHand()));
            dto.setDeckSize(ps.getDeck().size());
            dto.setDeck(List.of());
        } else {
            dto.setHand(List.of());
            dto.setHandSize(ps.getHand().size());
            dto.setDeckSize(ps.getDeck().size());
            dto.setDeck(List.of());
        }
        return dto;
    }

    private List<CardDTO> toCardDTOs(List<Card> cards) {
        return cards.stream().map(this::toCardDTO).collect(Collectors.toList());
    }

    private CardDTO toCardDTO(Card c) {
        CardDTO dto = new CardDTO();
        dto.setId(c.getId());
        dto.setCardId(c.getCardId());
        dto.setName(c.getName());
        dto.setMana(c.getMana());
        dto.setAttack(c.getAttack());
        dto.setDefense(c.getDefense());
        dto.setHealValue(c.getHealValue());
        dto.setImage(c.getImage());
        dto.setRarity(c.getRarity());
        dto.setUnitType(c.getUnitType().toString());
        dto.setEffects(c.getEffects());
        dto.setUniqueId(c.getUniqueId());
        dto.setCanAttack(c.getCanAttack());
        dto.setImmuneFirstTurn(c.getImmuneFirstTurn());
        dto.setTurnPlayed(c.getTurnPlayed());
        dto.setCurrentTurn(c.getCurrentTurn());
        return dto;
    }
}
