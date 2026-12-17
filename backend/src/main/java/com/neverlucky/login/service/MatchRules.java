package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.PlayerState;

import java.util.*;

import static com.neverlucky.login.service.GameService.*;

/**
 * The rules of an online match, on a game held in memory: nothing here reads or saves anything.
 * GameService applies them to the stored match, and the bot (BotBrain) to copies of it, to try
 * moves before making one. A move that breaks a rule throws and changes nothing that matters.
 */
final class MatchRules {

    private MatchRules() {}

    /** What a unit did when it acted: clerics heal, the others attack. */
    record Acted(boolean heals, int amount) {}

    // ─────────────────────────────────────────────────────────────────────────
    // MOVES
    // ─────────────────────────────────────────────────────────────────────────

    /** Passes the turn: the other player gets one more mana, a card and units ready to act. */
    static void endTurn(Game game, String playerKey) {
        game.setTurn(game.getTurn() == Game.Turn.PLAYER1 ? Game.Turn.PLAYER2 : Game.Turn.PLAYER1);
        if (game.getTurn() == game.getFirstTurn()) game.setTurnCount(game.getTurnCount() + 1);

        PlayerState next = opposingState(game, playerKey);
        int newMax = Math.min(10, next.getMaxMana() + 1);
        next.setMaxMana(newMax);
        next.setMana(newMax);
        next.setUsedHeroPowers(new ArrayList<>());

        draw(next, 1, game);

        int currentTurn = game.getTurnCount();
        for (Card c : field(next)) {
            c.setCanAttack(true);
            c.setCurrentTurn(currentTurn);
            c.setImmuneFirstTurn(false); // it lasted through the opponent's turn
        }
    }

    /** The mana a card costs this player, passives included. */
    static int costOf(Card card, PlayerState ps) {
        int cost = card.getMana();
        if (hasPassive(ps, "passive_cheaper_minions", "passive_cheaper_minions_p2") && cost >= PASSIVE_CHEAPER_FROM)
            cost--;
        return cost;
    }

    static void playCard(Game game, String playerKey, String cardId, String targetId, Boolean targetIsHero) {
        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);

        Card card = ps.getHand().stream()
                .filter(c -> c.getUniqueId().equals(cardId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Card not found in hand"));

        List<Card> targetLane = card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField();
        if (targetLane.size() >= MAX_LANE_SIZE)
            throw new IllegalStateException("Lane is full (max " + MAX_LANE_SIZE + " cards)");

        spendMana(ps, costOf(card, ps));

        // Apply per-card passive boosts before placing
        applyPassivesToCard(card, ps.getPassiveSkills());
        heroPassive(card, ps.getHero());

        int currentTurn = game.getTurnCount();
        card.setTurnPlayed(currentTurn);
        card.setCurrentTurn(currentTurn);
        card.setCanAttack(card.hasCharge());
        card.setImmuneFirstTurn(card.hasImmunity());

        ps.getHand().remove(card);
        place(card, targetLane, game);

        applyBattlecry(card, ps, opp, game, targetId, targetIsHero);
    }

    /** A unit acts: clerics heal their own side, everyone else attacks the enemy's. */
    static Acted attack(Game game, String playerKey, String attackerId, String targetId, Boolean targetIsHero) {
        PlayerState atk = resolveState(game, playerKey);
        PlayerState def = opposingState(game, playerKey);

        Card attacker = findInField(atk, attackerId);
        if (attacker == null)
            throw new IllegalArgumentException("Attacker not found in your field");
        if (!Boolean.TRUE.equals(attacker.getCanAttack()))
            throw new IllegalStateException("Card cannot attack this turn");
        requireTarget(targetId, targetIsHero);

        boolean heals  = attacker.getUnitType() == Card.UnitType.CLERIC;
        boolean atHero = Boolean.TRUE.equals(targetIsHero);
        int amount = heals ? attacker.getHealValue() : attacker.getAttack();

        if (heals) {
            applyHeal(atk, targetId, targetIsHero, amount);
        } else {
            Card target = atHero ? null : findInField(def, targetId);
            if (!atHero && target == null) throw new IllegalArgumentException("Target not found");
            requireReachable(attacker, target, def);

            if (attacker.hasLifesteal()) lifesteal(atk, amount);
            if (atHero) damageHero(def, amount);
            else        resolveCardCombat(attacker, target, atk, def, game);
        }
        attacker.setCanAttack(false);
        return new Acted(heals, amount);
    }

    /** The mana a hero power costs this player, passives included. */
    static int powerCost(String powerId, PlayerState ps) {
        int cost = HeroPower.of(powerId).cost();
        return hasPassive(ps, "passive_hero_power_cheap", "passive_hero_power_cheap_p2") ? Math.max(0, cost - 1) : cost;
    }

    /** Whether the player may use that power now, mana apart. */
    static boolean hasPower(PlayerState ps, String powerId) {
        boolean ownPower = ps.getHero() != null && ps.getHero().powerId().equals(powerId);
        return (ownPower || ps.getHeroPowers().contains(powerId)) && !ps.getUsedHeroPowers().contains(powerId);
    }

    static HeroPower heroPower(Game game, String playerKey, String powerId,
                               String targetId, Boolean targetIsHero, String secondTargetId) {
        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);

        boolean ownPower = ps.getHero() != null && ps.getHero().powerId().equals(powerId);
        if (!ownPower && !ps.getHeroPowers().contains(powerId))
            throw new IllegalArgumentException("Hero power not available");
        if (ps.getUsedHeroPowers().contains(powerId))
            throw new IllegalStateException("Hero power already used this turn");

        HeroPower power = HeroPower.of(powerId);
        if (power.needsTarget()) requireTarget(targetId, targetIsHero);
        spendMana(ps, powerCost(powerId, ps));

        applyHeroPower(powerId, power.amount(), ps, opp, game, targetId, targetIsHero, secondTargetId);
        ps.getUsedHeroPowers().add(powerId);
        return power;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // EFFECTS
    // ─────────────────────────────────────────────────────────────────────────

    static void applyBattlecry(Card card, PlayerState own, PlayerState opp,
                                 Game game, String targetId, Boolean targetIsHero) {
        if (card.getEffects() == null) return;

        for (String effect : List.copyOf(card.getEffects())) {
            switch (kindOf(effect)) {
                case "BATTLECRY_DAMAGE_ALL" -> damageAll(opp, sizeOf(effect, BATTLECRY_DAMAGE), game);
                case "BATTLECRY_BUFF_ALLIES" -> {
                    int buff = sizeOf(effect, BATTLECRY_BUFF);
                    buffField(own.getMeleeField(),  buff, buff, card.getUniqueId());
                    buffField(own.getRangedField(), buff, buff, card.getUniqueId());
                }
                case "BATTLECRY_DRAW" -> draw(own, sizeOf(effect, BATTLECRY_DRAW), game);
                case "BATTLECRY_HEAL_TARGET" -> applyHeal(own, targetId, targetIsHero, sizeOf(effect, BATTLECRY_HEAL));
                default -> { /* passive effects handled inline */ }
            }
        }
    }

    /** "BATTLECRY_DRAW_2" is a BATTLECRY_DRAW. */
    static String kindOf(String effect) {
        return effect.replaceFirst("_\\d+$", "");
    }

    /** How much the effect does: the number at its end, or `plain` when it has none. */
    static int sizeOf(String effect, int plain) {
        String kind = kindOf(effect);
        return kind.length() == effect.length() ? plain : Integer.parseInt(effect.substring(kind.length() + 1));
    }

    static void buffField(List<Card> field, int atk, int def, String excludeId) {
        for (Card c : field) {
            if (!c.getUniqueId().equals(excludeId)) {
                c.setAttack(c.getAttack() + atk);
                c.setDefense(c.getDefense() + def);
            }
        }
    }

    static void applyHeroPower(String powerId, int amount, PlayerState ps, PlayerState opp,
                                 Game game, String targetId, Boolean targetIsHero, String secondTargetId) {
        switch (HeroPower.nameOf(powerId)) {
            case "fireblast"      -> applyDamage(ps, opp, game, targetId, targetIsHero, amount);
            case "divine_healing" -> applyHeal(ps, targetId, targetIsHero, amount);
            case "armor"          -> ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + amount));
            case "draw"           -> draw(ps, amount, game);
            case "charge"         -> ps.getMeleeField().forEach(c -> c.setCanAttack(true));
            case "damage_all", "hero_mage" -> damageAll(opp, amount, game);
            case "hero_warrior"   -> strikeUnit(ps, opp, game, targetId, targetIsHero, amount);
            case "hero_archer"    -> shootTwo(ps, opp, game, targetId, secondTargetId, targetIsHero, amount);
            case "mana_boost"     -> ps.setMana(ps.getMana() + amount);
            // Armazenamento: the mana spent now comes back as more mana every turn, up to 10
            case "storage"        -> ps.setMaxMana(Math.min(10, ps.getMaxMana() + amount));
            case "resurrect" -> {
                // No luck involved: always the unit that has been in the graveyard the longest
                if (!ps.getGraveyard().isEmpty()) {
                    Card revived = ps.getGraveyard().remove(0);
                    revived.setCanAttack(false);
                    revived.setImmuneFirstTurn(false);
                    revived.setTurnPlayed(-1);
                    place(revived, ps.getHand(), game);
                }
            }
            default -> throw new IllegalArgumentException("Unknown hero power: " + powerId);
        }
    }

    /** Only melee against melee is answered, even when the target dies. */
    static void resolveCardCombat(Card attacker, Card target,
                                    PlayerState atkState, PlayerState defState, Game game) {
        boolean answered = attacker.getLane() == Card.Lane.MELEE && target.getLane() == Card.Lane.MELEE;
        int answer = target.getAttack();

        damageUnit(target, attacker.getAttack(), defState, atkState, game);
        // The target's deathrattle may have killed the attacker already
        if (answered && findInField(atkState, attacker.getUniqueId()) != null)
            damageUnit(attacker, answer, atkState, defState, game);
    }

    /**
     * Damages a unit and sends it to the graveyard if it dies. It keeps the defense it had, so
     * that it comes back whole if it is resurrected.
     */
    static void damageUnit(Card unit, int amount, PlayerState owner, PlayerState enemy, Game game) {
        if (amount < unit.getDefense()) {
            unit.setDefense(unit.getDefense() - amount);
            return;
        }
        bury(unit, owner, game);
        triggerDeathrattle(unit, enemy, owner, game);
    }

    /**
     * Deterministic deathrattle: hits the enemy unit with the lowest current defense, or the
     * enemy hero if there is none. Ties broken by order in field (melee first, then ranged).
     * No randomness — same board state always produces the same target.
     */
    static void triggerDeathrattle(Card dead, PlayerState enemy, PlayerState owner, Game game) {
        if (dead.getEffects() == null) return;
        Optional<String> effect = dead.getEffects().stream()
                .filter(e -> kindOf(e).equals("DEATHRATTLE_DAMAGE")).findFirst();
        if (effect.isEmpty()) return;
        int damage = sizeOf(effect.get(), DEATHRATTLE_DAMAGE);

        field(enemy).stream().min(Comparator.comparingInt(Card::getDefense)).ifPresentOrElse(
                target -> damageUnit(target, damage, enemy, owner, game),
                () -> damageHero(enemy, damage));
    }

    static void damageHero(PlayerState hero, int amount) {
        int absorbed = Math.min(hero.getArmor(), amount);
        hero.setArmor(hero.getArmor() - absorbed);
        hero.setHp(Math.max(0, hero.getHp() - (amount - absorbed)));
    }

    /** Capped to prevent infinite overheal, but never takes away health gained otherwise. */
    static void lifesteal(PlayerState hero, int amount) {
        hero.setHp(Math.max(hero.getHp(), Math.min(MAX_LIFESTEAL_HP, hero.getHp() + amount)));
    }

    static void applyDamage(PlayerState own, PlayerState opp, Game game,
                              String targetId, Boolean targetIsHero, int amount) {
        if (Boolean.TRUE.equals(targetIsHero)) {
            damageHero(opp, amount);
            return;
        }
        Card target = findInField(opp, targetId);
        if (target == null) throw new IllegalArgumentException("Target not found");
        requireNotImmune(target);
        damageUnit(target, amount, opp, own, game);
    }

    /** The warrior goes there in person: a melee unit hits them back, even if it dies. */
    static void strikeUnit(PlayerState own, PlayerState opp, Game game,
                             String targetId, Boolean targetIsHero, int amount) {
        if (Boolean.TRUE.equals(targetIsHero)) throw new IllegalArgumentException("Only units can be struck");
        Card target = findInField(opp, targetId);
        int answer = target != null && target.getLane() == Card.Lane.MELEE ? target.getAttack() : 0;

        applyDamage(own, opp, game, targetId, false, amount);
        damageHero(own, answer);
    }

    /** Two different targets, the enemy hero included. A single one only when there is no other. */
    static void shootTwo(PlayerState own, PlayerState opp, Game game, String targetId,
                           String secondTargetId, Boolean targetIsHero, int amount) {
        boolean atHero = Boolean.TRUE.equals(targetIsHero);
        List<Card> targets = new ArrayList<>();
        for (String id : new LinkedHashSet<>(Arrays.asList(targetId, secondTargetId))) {
            if (id == null) continue;
            Card target = findInField(opp, id);
            if (target == null) throw new IllegalArgumentException("Target not found");
            requireNotImmune(target);
            targets.add(target);
        }
        long possible = 1 + field(opp).stream().filter(c -> !Boolean.TRUE.equals(c.getImmuneFirstTurn())).count();
        if (targets.size() + (atHero ? 1 : 0) != Math.min(2, possible))
            throw new IllegalArgumentException("Choose two targets");

        for (Card target : targets) // the first one's deathrattle may have led to the second one's death
            if (findInField(opp, target.getUniqueId()) != null) damageUnit(target, amount, opp, own, game);
        if (atHero) damageHero(opp, amount);
    }

    /** Heals the player's own hero or one of their units. Overheal allowed (design decision). */
    static void applyHeal(PlayerState own, String targetId, Boolean targetIsHero, int amount) {
        if (Boolean.TRUE.equals(targetIsHero)) {
            own.setHp(own.getHp() + amount);
        } else if (targetId != null) {
            Card target = findInField(own, targetId);
            if (target == null) throw new IllegalArgumentException("Target not found");
            target.setDefense(target.getDefense() + amount);
        }
    }

    /** Damage to every unit of a player. Deaths caused this way do not trigger deathrattles. */
    static void damageAll(PlayerState owner, int amount, Game game) {
        for (Card c : field(owner)) {
            if (c.getDefense() <= amount) bury(c, owner, game);
            else c.setDefense(c.getDefense() - amount);
        }
    }

    static void bury(Card unit, PlayerState owner, Game game) {
        owner.getMeleeField().remove(unit);
        owner.getRangedField().remove(unit);
        place(unit, owner.getGraveyard(), game);
    }

    static void draw(PlayerState ps, int count, Game game) {
        for (int i = 0; i < count && !ps.getDeck().isEmpty(); i++)
            place(ps.getDeck().remove(0), ps.getHand(), game);
    }

    /** Puts the card at the end of a pile and records it, so it is still there when reloaded. */
    static void place(Card card, List<Card> pile, Game game) {
        card.setZoneOrder(game.getRevision());
        pile.add(card);
    }

    static void spendMana(PlayerState ps, int cost) {
        if (ps.getMana() < cost) throw new IllegalStateException("Not enough mana");
        ps.setMana(ps.getMana() - cost);
    }

    static void requireTarget(String targetId, Boolean targetIsHero) {
        if (targetId == null && !Boolean.TRUE.equals(targetIsHero))
            throw new IllegalArgumentException("Choose a target");
    }

    static void requireNotImmune(Card target) {
        if (Boolean.TRUE.equals(target.getImmuneFirstTurn()))
            throw new IllegalStateException("Target is immune this turn");
    }

    /**
     * Who can be attacked: taunted units first, in any lane; without them, melee only gets past
     * the enemy melee lane when it is empty, and ranged reaches everyone.
     *
     * @param target null for the hero
     */
    static void requireReachable(Card attacker, Card target, PlayerState def) {
        if (hasAnyTaunt(def)) {
            if (target == null || !target.hasTaunt())
                throw new IllegalStateException("Must attack a taunted unit first");
        } else if (attacker.getLane() == Card.Lane.MELEE && !def.getMeleeField().isEmpty()
                && (target == null || target.getLane() != Card.Lane.MELEE)) {
            throw new IllegalStateException("Must attack a melee unit first");
        }
        if (target != null) requireNotImmune(target);
    }

    static boolean hasAnyTaunt(PlayerState ps) {
        return field(ps).stream().anyMatch(Card::hasTaunt);
    }
    static void validateTurn(Game game, String playerKey) {
        String currentKey = game.getTurn() == Game.Turn.PLAYER1 ? "player1" : "player2";
        if (!playerKey.equals(currentKey)) throw new IllegalStateException("Not your turn");
    }
    /**
     * Returns true if the PlayerState has any of the given passive skill IDs.
     * Covers both P1 and P2 variants (which share the same suffix pattern).
     */
    static boolean hasPassive(PlayerState ps, String... passiveIds) {
        if (ps.getPassiveSkills() == null) return false;
        for (String passiveId : passiveIds)
            if (ps.getPassiveSkills().contains(passiveId)) return true;
        return false;
    }

    /**
     * The hero's own passive, on each unit it puts on the field: the warrior's get +1 defense,
     * the archer's ranged attackers +1 attack, the mage's healers heal 1 more.
     * Mirrors heroBonus in frontend/src/utils/constants.js.
     */
    static void heroPassive(Card card, Hero hero) {
        if (hero == null) return;
        boolean healer = card.getHealValue() != null && card.getHealValue() > 0;
        switch (hero) {
            case WARRIOR -> card.setDefense(card.getDefense() + HERO_BONUS);
            case ARCHER -> {
                if (card.getLane() == Card.Lane.RANGED && !healer) card.setAttack(card.getAttack() + HERO_BONUS);
            }
            case MAGE -> {
                if (healer) card.setHealValue(card.getHealValue() + HERO_BONUS);
            }
        }
    }

    /**
     * Apply "on-play" passive buffs to a card the moment it enters the field.
     * Per-card effects: attack boost, defense boost, ranged attack bonus,
     * melee charge, and cost reduction are handled here.
     */
    static void applyPassivesToCard(Card card, List<String> passiveSkills) {
        if (passiveSkills == null) return;
        for (String id : passiveSkills) {
            switch (id) {
                case "passive_hp_boost", "passive_hp_boost_p2" ->
                    card.setDefense(card.getDefense() + PASSIVE_VIGOR);
                case "passive_atk_boost", "passive_atk_boost_p2" ->
                    card.setAttack(card.getAttack() + PASSIVE_FURY);
                case "passive_ranged_damage", "passive_ranged_damage_p2" -> {
                    if (card.getLane() == Card.Lane.RANGED)
                        card.setAttack(card.getAttack() + PASSIVE_PRECISION);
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
    static void applyStartingPassives(PlayerState ps) {
        if (ps.getPassiveSkills() == null) return;
        for (String id : ps.getPassiveSkills()) {
            switch (id) {
                case "passive_hp_hero", "passive_hp_hero_p2" ->
                    ps.setHp(ps.getHp() + PASSIVE_LIFE);
                case "passive_armor_start", "passive_armor_start_p2" ->
                    ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + PASSIVE_ARMOR));
                case "passive_mana_regen", "passive_mana_regen_p2" -> {
                    ps.setMaxMana(Math.min(10, ps.getMaxMana() + 1));
                    ps.setMana(ps.getMaxMana());
                }
                default -> { /* per-card passives applied at play time */ }
            }
        }
    }
    static PlayerState resolveState(Game game, String playerKey) {
        return switch (playerKey) {
            case "player1" -> game.getPlayer1State();
            case "player2" -> game.getPlayer2State();
            default -> throw new IllegalArgumentException("Invalid playerKey: " + playerKey);
        };
    }

    static PlayerState opposingState(Game game, String playerKey) {
        return "player1".equals(playerKey) ? game.getPlayer2State() : game.getPlayer1State();
    }

    /** A copy with the units of both lanes, melee first. */
    static List<Card> field(PlayerState ps) {
        List<Card> units = new ArrayList<>(ps.getMeleeField());
        units.addAll(ps.getRangedField());
        return units;
    }

    static Card findInField(PlayerState ps, String uniqueId) {
        return field(ps).stream().filter(c -> c.getUniqueId().equals(uniqueId)).findFirst().orElse(null);
    }
}
