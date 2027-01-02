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

    /** The statuses that last until the owner's next turn. */
    private static final Set<String> PASSING = Set.of("FROZEN", "SHIELDED");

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

        if (talent(next, TalentTree.Kind.TURN_ARMOR) > 0)
            next.setArmor(Math.min(MAX_ARMOR, next.getArmor() + talent(next, TalentTree.Kind.TURN_ARMOR)));

        draw(next, 1, game);

        int currentTurn = game.getTurnCount();
        for (Card c : field(next)) {
            // Iced in the turn that ends: it sits this one out, and the ice melts, as does a shield
            c.setCanAttack(!c.isFrozen());
            c.getEffects().removeAll(PASSING);
            c.setCurrentTurn(currentTurn);
            c.setImmuneFirstTurn(false); // it lasted through the opponent's turn
        }
        turnBegins(next, resolveState(game, playerKey), game);
    }

    /**
     * What the units do as their owner's turn begins (TURN_...), melee first and in the order they stand;
     * a frozen one too: none of it is an action. Mirrors turnBegins in frontend/src/context/GameContext.jsx.
     */
    private static void turnBegins(PlayerState own, PlayerState opp, Game game) {
        for (Card unit : field(own)) {
            for (String effect : List.copyOf(unit.getEffects())) {
                if (own.getHp() <= 0 || opp.getHp() <= 0) return;
                if (findInField(own, unit.getUniqueId()) == null) break; // the last words of another killed it
                int n = sizeOf(effect, 1);
                switch (kindOf(effect)) {
                    case "TURN_GROW" -> bless(unit, n);
                    case "TURN_HEAL_ALL" -> healAll(own, opp, n, null);
                    case "TURN_STRIKE" -> strikeWeakest(opp, own, n + effectPower(own), game);
                    case "TURN_DRAW" -> draw(own, n, game);
                    default -> { }
                }
            }
        }
    }

    /**
     * The mana a card costs this player, passives and talents included; never less than 1.
     * Mirrors cardCost in the frontend's helpers.js.
     */
    static int costOf(Card card, PlayerState ps) {
        int printed = card.getMana();
        int off;
        if (card.isSpell()) {
            off = talent(ps, TalentTree.Kind.SPELL_DISCOUNT);
        } else {
            off = hasPassive(ps, "passive_cheaper_minions", "passive_cheaper_minions_p2") && printed >= PASSIVE_CHEAPER_FROM ? 1 : 0;
            off += talent(ps, printed >= BIG ? TalentTree.Kind.BIG_DISCOUNT
                    : printed <= SMALL ? TalentTree.Kind.SMALL_DISCOUNT : TalentTree.Kind.MID_DISCOUNT);
        }
        return off == 0 ? printed : Math.max(Math.min(1, printed), printed - off);
    }

    static void playCard(Game game, String playerKey, String cardId, String targetId, Boolean targetIsHero) {
        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);

        Card card = ps.getHand().stream()
                .filter(c -> c.getUniqueId().equals(cardId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Card not found in hand"));

        if (card.isSpell()) {
            castSpell(game, playerKey, card, targetId, targetIsHero);
            return;
        }

        List<Card> targetLane = card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField();
        if (targetLane.size() >= MAX_LANE_SIZE)
            throw new IllegalStateException("Lane is full (max " + MAX_LANE_SIZE + " cards)");

        spendMana(ps, costOf(card, ps));

        ps.getHand().remove(card);
        enter(card, ps, game);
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
            applyHeal(atk, def, targetId, targetIsHero, amount);
            amount += healPower(atk);
        } else {
            Card target = atHero ? null : findInField(def, targetId);
            if (!atHero && target == null) throw new IllegalArgumentException("Target not found");
            requireReachable(attacker, target, def);

            if (attacker.hasLifesteal()) lifesteal(atk, def, amount);
            if (atHero) damageHero(def, amount);
            else        resolveCardCombat(attacker, target, atk, def, game);
        }
        attacker.setCanAttack(false);
        return new Acted(heals, amount);
    }

    /** The mana a hero power costs this player, passives and talents included. */
    static int powerCost(String powerId, PlayerState ps) {
        int cost = Math.max(0, HeroPower.of(powerId).cost() - talent(ps, TalentTree.Kind.POWER_DISCOUNT));
        return hasPassive(ps, "passive_hero_power_cheap", "passive_hero_power_cheap_p2") ? Math.max(0, cost - 1) : cost;
    }

    /** Whether the player may use that power now, mana apart. */
    static boolean hasPower(PlayerState ps, String powerId) {
        boolean ownPower = powerId.equals(TalentTree.signaturePower(ps.getHero(), ps.getTalents()));
        return (ownPower || ps.getHeroPowers().contains(powerId)) && !ps.getUsedHeroPowers().contains(powerId);
    }

    static HeroPower heroPower(Game game, String playerKey, String powerId,
                               String targetId, Boolean targetIsHero, String secondTargetId) {
        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);

        boolean ownPower = powerId.equals(TalentTree.signaturePower(ps.getHero(), ps.getTalents()));
        if (!ownPower && !ps.getHeroPowers().contains(powerId))
            throw new IllegalArgumentException("Hero power not available");
        if (ps.getUsedHeroPowers().contains(powerId))
            throw new IllegalStateException("Hero power already used this turn");

        HeroPower power = HeroPower.of(powerId);
        if (power.needsTarget()) requireTarget(targetId, targetIsHero);
        spendMana(ps, powerCost(powerId, ps));

        if (power.effect() == null) {
            int amount = power.amount() + (HeroPower.dealsDamage(powerId) ? powerDamage(ps) : 0);
            applyHeroPower(powerId, amount, ps, opp, game, targetId, targetIsHero, secondTargetId);
        } else {
            applySpecial(power, powerId, ps, opp, game, targetId, targetIsHero, secondTargetId);
        }
        boolean first = ps.getUsedHeroPowers().isEmpty();
        ps.getUsedHeroPowers().add(powerId);
        int burn = first ? talent(ps, TalentTree.Kind.POWER_BURN) : 0;
        if (burn > 0 && ps.getHp() > 0 && opp.getHp() > 0) damageHero(opp, burn);
        if (ps.getHp() > 0 && talent(ps, TalentTree.Kind.POWER_HEAL) > 0) lifesteal(ps, opp, talent(ps, TalentTree.Kind.POWER_HEAL));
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
                case "BATTLECRY_DAMAGE_ALL" -> damageAll(opp, sizeOf(effect, BATTLECRY_DAMAGE) + effectPower(own), game);
                case "BATTLECRY_BUFF_ALLIES" -> {
                    int buff = sizeOf(effect, BATTLECRY_BUFF);
                    buffField(own.getMeleeField(),  buff, buff, card.getUniqueId());
                    buffField(own.getRangedField(), buff, buff, card.getUniqueId());
                }
                case "BATTLECRY_DRAW" -> draw(own, sizeOf(effect, BATTLECRY_DRAW), game);
                case "BATTLECRY_HEAL_TARGET" -> applyHeal(own, opp, targetId, targetIsHero, sizeOf(effect, BATTLECRY_HEAL));
                // From 7 mana on (20 December 2026). They choose by themselves, always the same way
                case "BATTLECRY_STRIKE" -> strongest(opp).ifPresent(unit -> damageUnit(unit, sizeOf(effect, 0) + effectPower(own), opp, own, game));
                case "BATTLECRY_EXECUTE" -> strongest(opp).ifPresent(unit -> {
                    bury(unit, opp, game);
                    triggerDeathrattle(unit, own, opp, game);
                });
                case "BATTLECRY_FREEZE_ALL" -> field(opp).forEach(MatchRules::freeze);
                case "BATTLECRY_FACE" -> damageHero(opp, sizeOf(effect, 0) + effectPower(own));
                case "BATTLECRY_ARMOR" -> own.setArmor(Math.min(MAX_ARMOR, own.getArmor() + sizeOf(effect, 0)));
                case "BATTLECRY_SUMMON" -> summon(own, tokenFor(card.getCardId()), sizeOf(effect, 0), game);
                case "BATTLECRY_HEAL_ALL" -> healAll(own, opp, sizeOf(effect, 0), card);
                case "BATTLECRY_RAISE" -> raise(own, sizeOf(effect, 0), game);
                case "BATTLECRY_FREEZE_STRONGEST" -> strongest(opp).ifPresent(MatchRules::freeze);
                case "BATTLECRY_SHIELD" -> field(own).stream().filter(ally -> ally != card).forEach(MatchRules::shield);
                case "BATTLECRY_DRAIN" -> {
                    damageHero(opp, sizeOf(effect, 0) + effectPower(own));
                    lifesteal(own, opp, sizeOf(effect, 0));
                }
                case "BATTLECRY_WEAKEN_ALL" -> weaken(opp, sizeOf(effect, 0));
                // From 1 January 2027 on: what it brings depends on who is there, or is no longer
                case "BATTLECRY_LEGION" -> bless(card, sizeOf(effect, 1) * (field(own).size() - 1));
                case "BATTLECRY_AVENGER" -> bless(card, sizeOf(effect, 1) * Math.min(MOST_AVENGED, fallen(own)));
                case "BATTLECRY_SILENCE" -> strongest(opp).ifPresent(MatchRules::silence);
                case "BATTLECRY_BOUNCE" -> strongest(opp).ifPresent(unit -> sendBack(unit, opp, game));
                case "BATTLECRY_SIPHON" -> strongest(opp).ifPresent(unit -> {
                    int taken = Math.min(sizeOf(effect, 1), unit.getAttack());
                    unit.setAttack(unit.getAttack() - taken);
                    if (heals(card)) card.setHealValue(card.getHealValue() + taken);
                    else card.setAttack(card.getAttack() + taken);
                });
                default -> { /* passive effects handled inline */ }
            }
        }
    }

    /**
     * The unit with most attack (the more defense on a tie, then the first on the field, melee
     * first). Like last words, it reaches immune units: nobody is aiming.
     */
    static Optional<Card> strongest(PlayerState ps) {
        return field(ps).stream().min(Comparator.comparingInt((Card c) -> -c.getAttack()).thenComparingInt(c -> -c.getDefense()));
    }

    /** How many fallen units BATTLECRY_AVENGER counts, at most. */
    static final int MOST_AVENGED = 5;

    /** How many of the player's units have fallen, tokens included; spells are not units. */
    static int fallen(PlayerState ps) {
        return (int) ps.getGraveyard().stream().filter(c -> !c.isSpell()).count();
    }

    static boolean heals(Card unit) {
        return unit.getHealValue() != null && unit.getHealValue() > 0;
    }

    /** Back to its owner's hand as the card it was printed as. */
    static void sendBack(Card unit, PlayerState owner, Game game) {
        owner.getMeleeField().remove(unit);
        owner.getRangedField().remove(unit);
        place(CardCatalogService.fresh(unit.getCardId(), game.getTurnCount()), owner.getHand(), game);
    }

    /** Damage to the unit of `owner` with the least defense (melee first on a tie), or to that hero without one. */
    static void strikeWeakest(PlayerState owner, PlayerState enemy, int damage, Game game) {
        field(owner).stream().min(Comparator.comparingInt(Card::getDefense)).ifPresentOrElse(
                target -> damageUnit(target, damage, owner, enemy, game),
                () -> damageHero(owner, damage));
    }

    /** The last unit of the player to have died. Tokens and spells do not come back. */
    static Optional<Card> lastFallen(PlayerState ps) {
        return ps.getGraveyard().stream()
                .filter(c -> !c.isSpell() && !CardCatalogService.isToken(c.getCardId()))
                .reduce((before, after) -> after);
    }

    static List<Card> laneOf(PlayerState ps, Card card) {
        return card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField();
    }

    /**
     * Back on the field, as printed, the `count` fallen units that cost most (the first to fall on a
     * tie), while their lanes have room. Tokens and spells stay where they are.
     */
    static void raise(PlayerState ps, int count, Game game) {
        List<Card> fallen = ps.getGraveyard().stream()
                .filter(c -> !c.isSpell() && !CardCatalogService.isToken(c.getCardId()))
                .sorted(Comparator.comparingInt((Card c) -> -CardCatalogService.costOf(c)))
                .limit(count).toList();
        for (Card card : fallen) {
            if (laneOf(ps, card).size() >= MAX_LANE_SIZE) continue;
            ps.getGraveyard().remove(card);
            summon(ps, card.getCardId(), 1, game);
        }
    }

    /** "BATTLECRY_DRAW_2" is a BATTLECRY_DRAW. */
    static String kindOf(String effect) {
        return part(effect).kind();
    }

    /** An effect's name taken apart. The bot asks thousands of times a move, so each one is worked out once. */
    private record Part(String kind, Integer size) {}
    private static final Map<String, Part> PARTS = new java.util.concurrent.ConcurrentHashMap<>();

    private static Part part(String effect) {
        Part known = PARTS.get(effect);
        if (known != null) return known;
        String kind = effect.replaceFirst("_\\d+$", "");
        Part part = new Part(kind, kind.length() == effect.length() ? null : Integer.valueOf(effect.substring(kind.length() + 1)));
        PARTS.put(effect, part);
        return part;
    }

    /** How much the effect does: the number at its end, or `plain` when it has none. */
    static int sizeOf(String effect, int plain) {
        Integer size = part(effect).size();
        return size == null ? plain : size;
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
            case "divine_healing", "hero_priestess" -> applyHeal(ps, opp, targetId, targetIsHero, amount);
            case "armor"          -> ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + amount));
            case "draw"           -> draw(ps, amount, game);
            case "charge"         -> ps.getMeleeField().forEach(c -> c.setCanAttack(true));
            case "damage_all", "hero_mage" -> damageAll(opp, amount, game);
            case "hero_warrior"   -> strikeUnit(ps, opp, game, targetId, targetIsHero, amount);
            case "hero_archer"    -> shootTwo(ps, opp, game, targetId, secondTargetId, targetIsHero, amount);
            case "mana_boost"     -> ps.setMana(ps.getMana() + amount);
            // Armazenamento: the mana spent now comes back as more mana every turn, up to 10
            case "storage"        -> ps.setMaxMana(Math.min(10, ps.getMaxMana() + amount));
            // Chamado às Armas: a 2/2 soldier of the power's side
            case "call" -> summon(ps, tokenFor(powerId), amount, game);
            // Sifão de Alma: what it deals to the enemy hero, it heals
            case "siphon" -> {
                damageHero(opp, amount);
                lifesteal(ps, opp, amount);
            }
            case "empower" -> {
                Card ally = findInField(ps, targetId);
                if (Boolean.TRUE.equals(targetIsHero) || ally == null) throw new IllegalArgumentException("Choose one of your units");
                bless(ally, amount);
            }
            // The priestess's other ability, and the two of the enchantress
            case "hero_priestess_light" -> healAll(ps, opp, amount, null);
            case "hero_enchantress" -> charm(enemyUnit(opp, targetId, targetIsHero), ps, amount);
            case "hero_enchantress_lullaby" -> {
                weaken(opp, amount);
                strongest(opp).ifPresent(MatchRules::freeze);
            }
            case "hero_warrior_cry" -> field(ps).forEach(c -> {
                c.setAttack(c.getAttack() + amount);
                c.setDefense(c.getDefense() + amount);
            });
            case "hero_mage_frost" -> {
                Card target = enemyUnit(opp, targetId, targetIsHero);
                damageUnit(target, amount, opp, ps, game);
                freeze(findInField(opp, target.getUniqueId()));
            }
            // What the unit cannot take goes on to the enemy hero
            case "hero_archer_pierce" -> {
                Card target = enemyUnit(opp, targetId, targetIsHero);
                int through = target.isShielded() ? 0 : Math.max(0, amount - target.getDefense());
                damageUnit(target, amount, opp, ps, game);
                if (through > 0) damageHero(opp, through);
            }
            case "resurrect" -> {
                // No luck involved: always the last unit to have died. Refused, and not spent, without one
                Card fallen = lastFallen(ps).orElseThrow(() -> new IllegalStateException("No unit to bring back"));
                if (laneOf(ps, fallen).size() >= MAX_LANE_SIZE) throw new IllegalStateException("The lane is full");
                ps.getGraveyard().remove(fallen);
                summon(ps, fallen.getCardId(), 1, game);
            }
            default -> throw new IllegalArgumentException("Unknown hero power: " + powerId);
        }
    }

    /** The power of the end of a path: its own effect, then what comes with it (GameContext.spendHeroPower). */
    private static void applySpecial(HeroPower power, String powerId, PlayerState ps, PlayerState opp, Game game,
                                     String targetId, Boolean targetIsHero, String secondTargetId) {
        int extra = powerDamage(ps);
        powerEffect(power.effect(), power.amount() + (HeroPower.isDamage(power.effect()) ? extra : 0),
                powerId, ps, opp, game, targetId, targetIsHero, secondTargetId);
        for (HeroPower.Step step : power.then()) {
            if (ps.getHp() <= 0 || opp.getHp() <= 0) return;
            powerEffect(step.effect(), step.amount() + (HeroPower.isDamage(step.effect()) ? extra : 0),
                    powerId, ps, opp, game, null, null, null);
        }
    }

    /** Mirrors the effects of applyHeroPowerEffect in frontend/src/context/GameContext.jsx. */
    private static void powerEffect(String effect, int amount, String powerId, PlayerState ps, PlayerState opp,
                                    Game game, String targetId, Boolean targetIsHero, String secondTargetId) {
        switch (effect) {
            case "damage"      -> applyDamage(ps, opp, game, targetId, targetIsHero, amount);
            case "double_shot" -> shootTwo(ps, opp, game, targetId, secondTargetId, targetIsHero, amount);
            case "smite"       -> damageUnit(enemyUnit(opp, targetId, targetIsHero), amount, opp, ps, game);
            case "frost"       -> {
                Card target = enemyUnit(opp, targetId, targetIsHero);
                damageUnit(target, amount, opp, ps, game);
                freeze(findInField(opp, target.getUniqueId()));
            }
            case "destroy"     -> {
                Card target = enemyUnit(opp, targetId, targetIsHero);
                bury(target, opp, game);
                triggerDeathrattle(target, ps, opp, game);
            }
            case "damage_all_enemies" -> damageAll(opp, amount, game);
            case "face"        -> damageHero(opp, amount);
            case "drain"       -> {
                damageHero(opp, amount);
                lifesteal(ps, opp, amount);
            }
            case "armor"       -> ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + amount));
            case "heal"        -> lifesteal(ps, opp, amount);
            case "heal_target" -> applyHeal(ps, opp, targetId, targetIsHero, amount);
            case "heal_all"    -> healAll(ps, opp, amount, null);
            case "shield_all"  -> field(ps).forEach(MatchRules::shield);
            case "weaken_all"  -> weaken(opp, amount);
            case "charm"       -> charm(enemyUnit(opp, targetId, targetIsHero), ps, amount);
            case "empower"     -> {
                Card ally = findInField(ps, targetId);
                if (Boolean.TRUE.equals(targetIsHero) || ally == null) throw new IllegalArgumentException("Choose one of your units");
                bless(ally, amount);
            }
            case "bounce"      -> sendBack(enemyUnit(opp, targetId, targetIsHero), opp, game);
            case "silence"     -> silence(enemyUnit(opp, targetId, targetIsHero));
            case "raise"       -> raise(ps, amount, game);
            case "draw"        -> draw(ps, amount, game);
            case "mana_boost"  -> ps.setMana(ps.getMana() + amount);
            case "summon"      -> summon(ps, tokenFor(powerId), amount, game);
            case "buff_all"    -> field(ps).forEach(c -> {
                c.setAttack(c.getAttack() + amount);
                c.setDefense(c.getDefense() + amount);
            });
            case "fortify"     -> field(ps).forEach(c -> c.setDefense(c.getDefense() + amount));
            case "ready"       -> ready(ps);
            case "freeze_strongest" -> strongest(opp).ifPresent(MatchRules::freeze);
            default -> throw new IllegalArgumentException("Unknown power effect: " + effect);
        }
    }

    /**
     * The enchantress sings to an enemy unit: it loses `amount` of attack, and her weakest unit that attacks gains as
     * much as was lost (Mirrors 'charm' in GameContext.applyHeroPowerEffect).
     */
    private static void charm(Card target, PlayerState own, int amount) {
        int taken = Math.min(amount, target.getAttack());
        target.setAttack(target.getAttack() - taken);
        field(own).stream().filter(c -> !heals(c)).min(Comparator.comparingInt(Card::getAttack))
                .ifPresent(ally -> ally.setAttack(ally.getAttack() + taken));
    }

    /**
     * Only melee against melee is answered, even when the target dies. CLEAVE reaches the two beside the
     * target, TRAMPLE sends what it could not take on to the hero, POISON kills whoever it wounds (also when it
     * answers) and THORNS wound whoever attacks, from any distance. Mirrors clash in GameContext.jsx.
     */
    static void resolveCardCombat(Card attacker, Card target,
                                    PlayerState atkState, PlayerState defState, Game game) {
        boolean answered = attacker.getLane() == Card.Lane.MELEE && target.getLane() == Card.Lane.MELEE;
        int answer = (answered ? wound(target, attacker) : 0) + sizeOfKind(target, "THORNS");
        List<Card> lane = laneOf(defState, target);
        int at = lane.indexOf(target);
        List<Card> beside = new ArrayList<>();
        if (attacker.getEffects().contains("CLEAVE")) {
            if (at > 0) beside.add(lane.get(at - 1));
            if (at >= 0 && at + 1 < lane.size()) beside.add(lane.get(at + 1));
        }
        int through = attacker.getEffects().contains("TRAMPLE") && !target.isShielded()
                ? Math.max(0, attacker.getAttack() - target.getDefense()) : 0;

        damageUnit(target, wound(attacker, target), defState, atkState, game);
        for (Card unit : beside)
            if (findInField(defState, unit.getUniqueId()) != null) damageUnit(unit, wound(attacker, unit), defState, atkState, game);
        if (through > 0) damageHero(defState, through);
        // The target's deathrattle may have killed the attacker already
        if (answer > 0 && findInField(atkState, attacker.getUniqueId()) != null)
            damageUnit(attacker, answer, atkState, defState, game);
    }

    /** What `from` takes from `to` with one blow: its attack, or the whole life if it is poisonous. */
    private static int wound(Card from, Card to) {
        return from.getAttack() > 0 && from.getEffects().contains("POISON")
                ? Math.max(from.getAttack(), to.getDefense()) : from.getAttack();
    }

    /** The number of the unit's effect of that kind; 0 without it. */
    static int sizeOfKind(Card unit, String kind) {
        for (String effect : unit.getEffects()) if (kindOf(effect).equals(kind)) return sizeOf(effect, 1);
        return 0;
    }

    /**
     * Damages a unit and sends it to the graveyard if it dies. It keeps the defense it had, so
     * that it comes back whole if it is resurrected.
     */
    static void damageUnit(Card unit, int amount, PlayerState owner, PlayerState enemy, Game game) {
        if (unit.isShielded()) return;
        if (amount < unit.getDefense()) {
            unit.setDefense(unit.getDefense() - amount);
            return;
        }
        bury(unit, owner, game);
        triggerDeathrattle(unit, enemy, owner, game);
    }

    /**
     * Last words, each in the order of the card: damage to every enemy unit, soldiers left behind, the
     * unit itself back once, or the plain ones: they hit the enemy unit with the lowest current defense, or the
     * enemy hero if there is none. Ties broken by order in field (melee first, then ranged).
     * No randomness — same board state always produces the same target.
     */
    static void triggerDeathrattle(Card dead, PlayerState enemy, PlayerState owner, Game game) {
        if (dead.getEffects() == null) return;
        for (String effect : List.copyOf(dead.getEffects())) {
            switch (kindOf(effect)) {
                case "DEATHRATTLE_DAMAGE" -> {
                    int damage = sizeOf(effect, DEATHRATTLE_DAMAGE) + effectPower(owner);
                    field(enemy).stream().min(Comparator.comparingInt(Card::getDefense)).ifPresentOrElse(
                            target -> damageUnit(target, damage, enemy, owner, game),
                            () -> damageHero(enemy, damage));
                }
                case "DEATHRATTLE_DAMAGE_ALL" -> damageAll(enemy, sizeOf(effect, 0) + effectPower(owner), game);
                case "DEATHRATTLE_SUMMON" -> summon(owner, tokenFor(dead.getCardId()), sizeOf(effect, 0), game);
                case "DEATHRATTLE_REBORN" -> reborn(dead, effect, owner, game);
                case "DEATHRATTLE_HEAL" -> healAll(owner, enemy, sizeOf(effect, 1), null);
                case "DEATHRATTLE_BUFF" -> field(owner).forEach(ally -> bless(ally, sizeOf(effect, 1)));
                default -> { }
            }
        }
    }

    /** The fallen unit stands up again, once, with the attack it had and `effect`'s life. */
    private static void reborn(Card dead, String effect, PlayerState owner, Game game) {
        List<Card> lane = dead.getLane() == Card.Lane.MELEE ? owner.getMeleeField() : owner.getRangedField();
        if (lane.size() >= MAX_LANE_SIZE) return;
        owner.getGraveyard().remove(dead);
        Card again = CardCatalogService.fresh(dead.getCardId(), game.getTurnCount());
        again.setAttack(dead.getAttack());
        again.setHealValue(dead.getHealValue());
        again.setDefense(sizeOf(effect, 1));
        List<String> effects = new ArrayList<>(dead.getEffects());
        effects.remove(effect);
        effects.removeAll(PASSING);
        again.setEffects(effects);
        again.setTurnPlayed(game.getTurnCount());
        place(again, lane, game);
    }

    static void damageHero(PlayerState hero, int amount) {
        int absorbed = Math.min(hero.getArmor(), amount);
        hero.setArmor(hero.getArmor() - absorbed);
        hero.setHp(Math.max(0, hero.getHp() - (amount - absorbed)));
    }

    /** The priestess's passive: every cure of hers, of whatever origin, heals this much more. */
    static int healPower(PlayerState ps) {
        return ps.getHero() == Hero.PRIESTESS ? GRACE : 0;
    }

    /** Capped to prevent infinite overheal, but never takes away health gained otherwise. */
    static void lifesteal(PlayerState hero, PlayerState enemy, int amount) {
        if (amount <= 0) return;
        hero.setHp(Math.max(hero.getHp(), Math.min(MAX_LIFESTEAL_HP, hero.getHp() + amount + healPower(hero))));
        healed(hero, enemy);
    }

    /** Life for the hero and for every unit of theirs (`apart`, if given, is left out). */
    static void healAll(PlayerState own, PlayerState enemy, int amount, Card apart) {
        int healed = amount + healPower(own);
        own.setHp(own.getHp() + healed);
        for (Card ally : field(own)) if (ally != apart) ally.setDefense(ally.getDefense() + healed);
        healed(own, enemy);
    }

    /** The hero has just been healed: HEAL_SPARK units charge the enemy hero for it. */
    private static void healed(PlayerState own, PlayerState enemy) {
        for (Card unit : field(own)) {
            int spark = sizeOfKind(unit, "HEAL_SPARK");
            if (spark > 0 && own.getHp() > 0 && enemy.getHp() > 0) damageHero(enemy, spark + effectPower(own));
        }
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
    static void applyHeal(PlayerState own, PlayerState enemy, String targetId, Boolean targetIsHero, int printed) {
        int amount = printed + healPower(own);
        if (Boolean.TRUE.equals(targetIsHero)) {
            own.setHp(own.getHp() + amount);
            healed(own, enemy);
        } else if (targetId != null) {
            Card target = findInField(own, targetId);
            if (target == null) throw new IllegalArgumentException("Target not found");
            target.setDefense(target.getDefense() + amount);
        }
    }

    /** Damage to every unit of a player. Deaths caused this way do not trigger deathrattles. */
    static void damageAll(PlayerState owner, int amount, Game game) {
        damageUnits(field(owner), owner, amount, game);
    }

    /** The same, to some of them (one lane). */
    static void damageUnits(List<Card> units, PlayerState owner, int amount, Game game) {
        for (Card c : List.copyOf(units)) {
            if (c.isShielded()) continue;
            if (c.getDefense() <= amount) bury(c, owner, game);
            else c.setDefense(c.getDefense() - amount);
        }
    }

    static void bury(Card unit, PlayerState owner, Game game) {
        owner.getMeleeField().remove(unit);
        owner.getRangedField().remove(unit);
        place(unit, owner.getGraveyard(), game);
        // Whoever swore to avenge the fallen grows
        for (Card ally : field(owner)) {
            int fury = sizeOfKind(ally, "AVENGE");
            if (fury > 0) bless(ally, fury);
        }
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
     * the enemy melee lane when it is empty, and ranged reaches everyone. While it is immune a
     * unit cannot be attacked, and neither its taunt nor its place on the melee lane stops anyone:
     * otherwise there would be nobody left to attack. Mirrors attackObstacle in
     * frontend/src/utils/rules.js.
     *
     * @param target null for the hero
     */
    static void requireReachable(Card attacker, Card target, PlayerState def) {
        if (hasAnyTaunt(def)) {
            if (target == null || !target.hasTaunt())
                throw new IllegalStateException("Must attack a taunted unit first");
        } else if (attacker.getLane() == Card.Lane.MELEE && holdsTheLine(def)
                && (target == null || target.getLane() != Card.Lane.MELEE)) {
            throw new IllegalStateException("Must attack a melee unit first");
        }
        if (target != null) requireNotImmune(target);
    }

    static boolean isImmune(Card card) {
        return Boolean.TRUE.equals(card.getImmuneFirstTurn());
    }

    static boolean hasAnyTaunt(PlayerState ps) {
        return field(ps).stream().anyMatch(c -> c.hasTaunt() && !isImmune(c));
    }

    static boolean holdsTheLine(PlayerState ps) {
        return ps.getMeleeField().stream().anyMatch(c -> !isImmune(c));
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
     * the archer's ranged attackers +1 attack. The mage's is damage instead (heroDamage), the
     * priestess's is healing (healPower) and the enchantress's comes with each spell (encore).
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
            case MAGE, PRIESTESS, ENCHANTRESS -> { }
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
                case "passive_taunt_guard", "passive_taunt_guard_p2" -> {
                    if (card.hasTaunt()) card.setDefense(card.getDefense() + PASSIVE_GUARD);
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
    // ─────────────────────────────────────────────────────────────────────────
    // UNITS COMING INTO PLAY, SPELLS, TALENTS (18 December 2026)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * A unit as it comes into play, from the hand or summoned: the passives, the hero's own passive
     * and the talents, then ready or not to act. Mirrors asUnit in frontend/src/context/GameContext.jsx.
     */
    static void enter(Card card, PlayerState ps, Game game) {
        applyPassivesToCard(card, ps.getPassiveSkills());
        heroPassive(card, ps.getHero());
        talentsOnCard(card, ps);
        boolean fighter = card.getHealValue() == null || card.getHealValue() == 0;
        if (fighter && card.hasCharge() && hasPassive(ps, "passive_charge_fury", "passive_charge_fury_p2"))
            card.setAttack(card.getAttack() + PASSIVE_CHARGE_FURY);

        int currentTurn = game.getTurnCount();
        card.setTurnPlayed(currentTurn);
        card.setCurrentTurn(currentTurn);
        card.setCanAttack(card.hasCharge());
        card.setImmuneFirstTurn(card.hasImmunity());
    }

    /** Printed mana from which a unit is big, and up to which it is small (boons.js). */
    static final int BIG = 7, SMALL = 2;

    /** What the player's talents add up to, of one kind. */
    static int talent(PlayerState ps, TalentTree.Kind kind) {
        return TalentTree.total(ps.getHero(), ps.getTalents(), kind);
    }

    /** What the hero's talent tree adds to each unit of theirs (TalentTree). */
    static void talentsOnCard(Card card, PlayerState ps) {
        Hero hero = ps.getHero();
        List<String> talents = ps.getTalents();
        if (hero == null || talents == null || talents.isEmpty()) return;
        boolean melee = card.getLane() == Card.Lane.MELEE;
        boolean healer = card.getHealValue() != null && card.getHealValue() > 0;
        int printed = CardCatalogService.costOf(card);
        boolean big = printed >= BIG, small = printed > 0 && printed <= SMALL;
        int hp = TalentTree.total(hero, talents, TalentTree.Kind.UNIT_HP)
                + (melee ? TalentTree.total(hero, talents, TalentTree.Kind.MELEE_HP) : 0)
                + (card.hasTaunt() ? TalentTree.total(hero, talents, TalentTree.Kind.TAUNT_HP) : 0)
                + (big ? TalentTree.total(hero, talents, TalentTree.Kind.BIG_HP) : 0)
                + (small ? TalentTree.total(hero, talents, TalentTree.Kind.SMALL_HP) : 0);
        card.setDefense(card.getDefense() + hp);
        if (healer) {
            card.setHealValue(card.getHealValue() + TalentTree.total(hero, talents, TalentTree.Kind.HEAL_BONUS));
        } else {
            card.setAttack(card.getAttack() + TalentTree.total(hero, talents, TalentTree.Kind.UNIT_ATK)
                    + TalentTree.total(hero, talents, melee ? TalentTree.Kind.MELEE_ATK : TalentTree.Kind.RANGED_ATK)
                    + (big ? TalentTree.total(hero, talents, TalentTree.Kind.BIG_ATK) : 0)
                    + (small ? TalentTree.total(hero, talents, TalentTree.Kind.SMALL_ATK) : 0));
        }
    }

    /** The life, armor and mana the talents add at the start of a match. */
    static void applyStartingTalents(PlayerState ps) {
        ps.setHp(ps.getHp() + TalentTree.total(ps.getHero(), ps.getTalents(), TalentTree.Kind.HERO_HP));
        ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + TalentTree.total(ps.getHero(), ps.getTalents(), TalentTree.Kind.ARMOR)));
        if (talent(ps, TalentTree.Kind.START_MANA) > 0) {
            ps.setMaxMana(Math.min(10, ps.getMaxMana() + talent(ps, TalentTree.Kind.START_MANA)));
            ps.setMana(ps.getMaxMana());
        }
    }

    /** The mage's passive: +1 damage to powers, spells and card effects (talentStats, 'arcana'). */
    static int heroDamage(PlayerState ps) {
        return ps.getHero() == Hero.MAGE ? HERO_BONUS : 0;
    }

    /** How much more damage the player's hero powers deal, to each target. */
    static int powerDamage(PlayerState ps) {
        return talent(ps, TalentTree.Kind.POWER_DAMAGE) + heroDamage(ps);
    }

    /** How much more damage the battlecries and last words of the player's units deal. */
    static int effectPower(PlayerState ps) {
        return talent(ps, TalentTree.Kind.EFFECT_DAMAGE) + heroDamage(ps);
    }

    /** How much more damage the player's spells deal: the passives and the talents. */
    static int spellPower(PlayerState ps) {
        return (hasPassive(ps, "passive_spell_power", "passive_spell_power_p2") ? PASSIVE_SPELL_POWER : 0)
                + talent(ps, TalentTree.Kind.SPELL_DAMAGE) + heroDamage(ps);
    }

    /** The token of the side a card or power belongs to: "p2_..." brings p2_t01. */
    static String tokenFor(String id) {
        return (id != null && id.startsWith("p2_") ? "p2" : "p1") + "_t01";
    }

    /** Puts `count` copies of a card in play for the player, as long as its lane has room. */
    static void summon(PlayerState ps, String cardId, int count, Game game) {
        for (int i = 0; i < count; i++) {
            Card unit = CardCatalogService.fresh(cardId, game.getTurnCount());
            List<Card> lane = unit.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField();
            if (lane.size() >= MAX_LANE_SIZE) return;
            enter(unit, ps, game);
            place(unit, lane, game);
        }
    }

    /** +n/+n to one unit; a cleric heals n more instead of attacking harder. */
    static void bless(Card unit, int n) {
        if (unit.getHealValue() != null && unit.getHealValue() > 0) unit.setHealValue(unit.getHealValue() + n);
        else unit.setAttack(unit.getAttack() + n);
        unit.setDefense(unit.getDefense() + n);
    }

    static void freeze(Card unit) {
        if (unit == null) return; // it died of the hit
        unit.setCanAttack(false);
        if (!unit.isFrozen()) unit.getEffects().add("FROZEN");
    }

    /** Every unit that attacks loses `amount` of attack; a cleric, who heals, keeps all (GameContext.weakenAll). */
    static void weaken(PlayerState ps, int amount) {
        for (Card unit : field(ps))
            if (unit.getHealValue() == null || unit.getHealValue() == 0)
                unit.setAttack(Math.max(0, unit.getAttack() - amount));
    }

    /** No damage until its owner's next turn (endTurn takes it off). */
    static void shield(Card unit) {
        addEffect(unit, "SHIELDED");
    }

    /** May act (again) this turn; a frozen one stays out. */
    static void ready(PlayerState ps) {
        field(ps).stream().filter(c -> !c.isFrozen()).forEach(c -> c.setCanAttack(true));
    }

    /** The unit keeps its numbers and loses all it does, the ice it wears apart. */
    static void silence(Card unit) {
        unit.getEffects().removeIf(effect -> !"FROZEN".equals(effect));
        unit.setImmuneFirstTurn(false);
    }

    /** Twice the attack (a cleric: the healing) and twice the life. */
    static void doubleUp(Card unit) {
        if (unit.getHealValue() != null && unit.getHealValue() > 0) unit.setHealValue(unit.getHealValue() * 2);
        else unit.setAttack(unit.getAttack() * 2);
        unit.setDefense(unit.getDefense() * 2);
    }

    /** The enemy unit changes sides as it is, and waits for the next turn to act. */
    static void steal(Card unit, PlayerState from, PlayerState to, Game game) {
        List<Card> lane = laneOf(to, unit);
        if (lane.size() >= MAX_LANE_SIZE) return;
        from.getMeleeField().remove(unit);
        from.getRangedField().remove(unit);
        unit.setCanAttack(false);
        unit.setTurnPlayed(game.getTurnCount());
        unit.setCurrentTurn(game.getTurnCount());
        place(unit, lane, game);
    }

    static void addEffect(Card unit, String effect) {
        if (!unit.getEffects().contains(effect)) unit.getEffects().add(effect);
    }

    /** An enemy unit that may be targeted now: on the field and not immune. */
    static Card enemyUnit(PlayerState opp, String targetId, Boolean targetIsHero) {
        if (Boolean.TRUE.equals(targetIsHero)) throw new IllegalArgumentException("Choose a unit");
        Card target = findInField(opp, targetId);
        if (target == null) throw new IllegalArgumentException("Target not found");
        requireNotImmune(target);
        return target;
    }

    /** Who a spell's effect is aimed at (cards.js SPELLS), or null when at nobody. */
    private static String aimOf(String kind) {
        return switch (kind) {
            case "SPELL_DAMAGE" -> "enemy";
            case "SPELL_STRIKE", "SPELL_FREEZE", "SPELL_DESTROY", "SPELL_BOUNCE", "SPELL_SILENCE", "SPELL_STEAL",
                 "SPELL_HUMBLE", "SPELL_CHAIN" -> "enemyUnit";
            case "SPELL_HEAL" -> "ally";
            case "SPELL_BUFF", "SPELL_COPY", "SPELL_DOUBLE", "SPELL_SACRIFICE" -> "allyUnit";
            case "SPELL_LIFESTEAL" -> "allyFighter";
            case "SPELL_GUARD" -> "allyMelee";
            default -> null;
        };
    }

    private static final List<String> AIM_ORDER = List.of("allyMelee", "allyFighter", "allyUnit", "ally", "enemyUnit", "enemy");

    /** Who the whole spell is aimed at: every aimed effect of it goes to the same one (cards.js spellTarget). */
    static String spellAim(Card spell) {
        Set<String> aims = new HashSet<>();
        for (String effect : spell.getEffects()) {
            String aim = aimOf(kindOf(effect));
            if (aim != null) aims.add(aim);
        }
        return AIM_ORDER.stream().filter(aims::contains).findFirst().orElse(null);
    }

    /** Whether the spell may be aimed there (rules.js spellTargets). */
    static void requireSpellTarget(String aim, PlayerState own, PlayerState opp, String targetId, Boolean targetIsHero) {
        if (aim == null) return;
        boolean atHero = Boolean.TRUE.equals(targetIsHero);
        if (atHero) {
            if (!aim.equals("enemy") && !aim.equals("ally")) throw new IllegalArgumentException("Choose a unit");
            return;
        }
        if (aim.startsWith("enemy")) {
            enemyUnit(opp, targetId, false);
            return;
        }
        Card ally = findInField(own, targetId);
        if (ally == null) throw new IllegalArgumentException("Choose one of your units");
        if (aim.equals("allyFighter") && ally.getHealValue() != null && ally.getHealValue() > 0)
            throw new IllegalArgumentException("Choose a unit that attacks");
        if (aim.equals("allyMelee") && ally.getLane() != Card.Lane.MELEE)
            throw new IllegalArgumentException("Choose a melee unit");
    }

    /**
     * A spell from the hand: paid, checked, then each of its effects in order, all aimed at the same
     * target. It goes to the graveyard, where nothing brings it back (resurrect takes units only).
     * Mirrors castSpell in frontend/src/context/GameContext.jsx.
     */
    static void castSpell(Game game, String playerKey, Card spell, String targetId, Boolean targetIsHero) {
        PlayerState ps  = resolveState(game, playerKey);
        PlayerState opp = opposingState(game, playerKey);
        String aim = spellAim(spell);
        requireSpellTarget(aim, ps, opp, targetId, targetIsHero);
        // Copying or taking a unit needs room for it on this side (rules.js spellTargets)
        if (spell.getEffects().contains("SPELL_COPY") || spell.getEffects().contains("SPELL_STEAL")) {
            Card target = findInField(spell.getEffects().contains("SPELL_STEAL") ? opp : ps, targetId);
            if (target != null && laneOf(ps, target).size() >= MAX_LANE_SIZE)
                throw new IllegalStateException("Lane is full (max " + MAX_LANE_SIZE + " cards)");
        }
        spendMana(ps, costOf(spell, ps));
        ps.getHand().remove(spell);
        place(spell, ps.getGraveyard(), game);

        boolean atHero = Boolean.TRUE.equals(targetIsHero);
        int power = spellPower(ps);
        for (String effect : List.copyOf(spell.getEffects())) {
            if (ps.getHp() <= 0 || opp.getHp() <= 0) break;
            int v = sizeOf(effect, 0);
            switch (kindOf(effect)) {
                case "SPELL_DAMAGE" -> {
                    if (atHero) damageHero(opp, v + power);
                    else damageIfThere(opp, ps, targetId, v + power, game);
                }
                case "SPELL_STRIKE" -> damageIfThere(opp, ps, targetId, v + power, game);
                case "SPELL_DAMAGE_ALL" -> damageAll(opp, v + power, game);
                case "SPELL_DAMAGE_RANGED" -> damageUnits(opp.getRangedField(), opp, v + power, game);
                case "SPELL_DAMAGE_MELEE" -> damageUnits(opp.getMeleeField(), opp, v + power, game);
                case "SPELL_DAMAGE_EVERYONE" -> {
                    damageAll(opp, v + power, game);
                    damageAll(ps, v + power, game);
                }
                case "SPELL_FACE" -> damageHero(opp, v + power);
                case "SPELL_DRAIN" -> {
                    damageHero(opp, v + power);
                    lifesteal(ps, opp, v);
                }
                case "SPELL_HEAL" -> applyHeal(ps, opp, atHero ? null : targetId, atHero, v);
                case "SPELL_ARMOR" -> ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + v));
                case "SPELL_DRAW" -> draw(ps, v, game);
                case "SPELL_SELF" -> ps.setHp(Math.max(0, ps.getHp() - v));
                case "SPELL_BUFF" -> ifThere(ps, targetId, unit -> bless(unit, v));
                case "SPELL_RALLY" -> field(ps).forEach(unit -> bless(unit, v));
                case "SPELL_GUARD" -> ifThere(ps, targetId, unit -> {
                    addEffect(unit, "TAUNT");
                    unit.setDefense(unit.getDefense() + v);
                });
                case "SPELL_LIFESTEAL" -> ifThere(ps, targetId, unit -> addEffect(unit, "LIFESTEAL"));
                case "SPELL_FREEZE" -> {
                    damageIfThere(opp, ps, targetId, v + power, game);
                    freeze(findInField(opp, targetId));
                }
                case "SPELL_FREEZE_ALL" -> field(opp).forEach(MatchRules::freeze);
                case "SPELL_DESTROY" -> ifThere(opp, targetId, unit -> {
                    bury(unit, opp, game);
                    triggerDeathrattle(unit, ps, opp, game);
                });
                case "SPELL_BOUNCE" -> ifThere(opp, targetId, unit -> sendBack(unit, opp, game));
                case "SPELL_SUMMON" -> summon(ps, tokenFor(spell.getCardId()), v, game);
                case "SPELL_HEAL_ALL" -> healAll(ps, opp, v, null);
                case "SPELL_READY" -> ready(ps);
                case "SPELL_SHIELD" -> field(ps).forEach(MatchRules::shield);
                case "SPELL_SILENCE" -> ifThere(opp, targetId, MatchRules::silence);
                case "SPELL_COPY" -> ifThere(ps, targetId, unit -> summon(ps, unit.getCardId(), 1, game));
                case "SPELL_DOUBLE" -> ifThere(ps, targetId, MatchRules::doubleUp);
                case "SPELL_RAISE" -> raise(ps, v, game);
                // Nobody says last words, immune or shielded (GameContext.castSpell)
                case "SPELL_DESTROY_ALL" -> {
                    field(opp).forEach(unit -> bury(unit, opp, game));
                    field(ps).forEach(unit -> bury(unit, ps, game));
                }
                case "SPELL_WEAKEN_ALL" -> weaken(opp, v);
                case "SPELL_STEAL" -> ifThere(opp, targetId, unit -> steal(unit, opp, ps, game));
                // 1 January 2027
                case "SPELL_REFILL" -> draw(ps, Math.max(0, v - ps.getHand().size()), game);
                case "SPELL_HUMBLE" -> ifThere(opp, targetId, MatchRules::humble);
                case "SPELL_CHAIN" -> chain(opp, ps, targetId, v + power, game);
                case "SPELL_SILENCE_ALL" -> field(opp).forEach(MatchRules::silence);
                case "SPELL_REBORN" -> field(ps).stream().filter(unit -> sizeOfKind(unit, "DEATHRATTLE_REBORN") == 0)
                        .forEach(unit -> unit.getEffects().add("DEATHRATTLE_REBORN_" + v));
                // The mighty of both sides, whoever they are: they say their last words
                case "SPELL_JUDGE" -> {
                    for (PlayerState side : List.of(opp, ps))
                        for (Card unit : field(side))
                            if (unit.getAttack() >= v && findInField(side, unit.getUniqueId()) != null) {
                                bury(unit, side, game);
                                triggerDeathrattle(unit, side == ps ? opp : ps, side, game);
                            }
                }
                case "SPELL_SACRIFICE" -> ifThere(ps, targetId, unit -> {
                    int blood = heals(unit) ? unit.getHealValue() : unit.getAttack();
                    bury(unit, ps, game);
                    triggerDeathrattle(unit, opp, ps, game);
                    damageAll(opp, blood + power, game);
                });
                case "SPELL_RECKON" -> {
                    int souls = Math.min(v, fallen(ps));
                    if (souls > 0) damageAll(opp, souls + power, game);
                }
                default -> { }
            }
        }
        if (ps.getHp() > 0 && opp.getHp() > 0) encore(ps, opp, game);
        // What the talents give for each spell, once it has done its own work
        if (ps.getHp() > 0) {
            ps.setArmor(Math.min(MAX_ARMOR, ps.getArmor() + talent(ps, TalentTree.Kind.SPELL_ARMOR)));
            if (talent(ps, TalentTree.Kind.SPELL_HEAL) > 0) lifesteal(ps, opp, talent(ps, TalentTree.Kind.SPELL_HEAL));
            int burn = talent(ps, TalentTree.Kind.SPELL_BURN);
            if (burn > 0 && opp.getHp() > 0) damageHero(opp, burn);
        }
    }

    /**
     * After each spell: the enchantress's passive, +1/+1 to her unit with least attack (or healing) plus
     * life, the first on the field on a tie; then the units that answer to music (VERSE_...), in order.
     */
    private static void encore(PlayerState ps, PlayerState opp, Game game) {
        if (ps.getHero() == Hero.ENCHANTRESS)
            field(ps).stream().min(Comparator.comparingInt(c -> (heals(c) ? c.getHealValue() : c.getAttack()) + c.getDefense()))
                    .ifPresent(unit -> bless(unit, HERO_BONUS));
        for (Card unit : field(ps)) {
            for (String effect : List.copyOf(unit.getEffects())) {
                if (ps.getHp() <= 0 || opp.getHp() <= 0) return;
                if (findInField(ps, unit.getUniqueId()) == null) break;
                int n = sizeOf(effect, 1);
                switch (kindOf(effect)) {
                    case "VERSE_GROW" -> bless(unit, n);
                    case "VERSE_STRIKE" -> strikeWeakest(opp, ps, n + effectPower(ps), game);
                    case "VERSE_DAMAGE_ALL" -> damageAll(opp, n + effectPower(ps), game);
                    default -> { }
                }
            }
        }
    }

    /** One of attack (or healing), one of life, and nothing else to say. */
    static void humble(Card unit) {
        silence(unit);
        if (heals(unit)) unit.setHealValue(1);
        else unit.setAttack(1);
        unit.setDefense(1);
    }

    /** The damage falls on the target and half of it, rounded down, on the two beside it, as they stood. */
    private static void chain(PlayerState owner, PlayerState enemy, String unitId, int amount, Game game) {
        ifThere(owner, unitId, unit -> {
            List<Card> lane = laneOf(owner, unit);
            int at = lane.indexOf(unit);
            List<Card> beside = new ArrayList<>();
            if (at > 0) beside.add(lane.get(at - 1));
            if (at + 1 < lane.size()) beside.add(lane.get(at + 1));
            damageUnit(unit, amount, owner, enemy, game);
            for (Card near : beside) damageIfThere(owner, enemy, near.getUniqueId(), amount / 2, game);
        });
    }

    private static void ifThere(PlayerState owner, String unitId, java.util.function.Consumer<Card> change) {
        Card unit = unitId == null ? null : findInField(owner, unitId);
        if (unit != null) change.accept(unit);
    }

    /** Damage to a unit that may have died of an earlier effect of the same spell. */
    private static void damageIfThere(PlayerState owner, PlayerState enemy, String unitId, int amount, Game game) {
        ifThere(owner, unitId, unit -> damageUnit(unit, amount, owner, enemy, game));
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
