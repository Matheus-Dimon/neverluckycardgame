package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.PlayerState;
import com.neverlucky.login.service.CardCatalogService.CardDef;

import java.util.*;

import static com.neverlucky.login.service.GameService.*;
import static com.neverlucky.login.service.MatchRules.*;

/**
 * How the ranked bot plays, under the same conditions as a player: the server's rules, the same
 * time per turn, and what a player sees: its own hand and deck, both boards, the enemy hero, how
 * many cards the enemy holds; never the enemy's cards (hideEnemyCards).
 *
 * Each move is chosen by trying whole turns on copies of the match, with the server's own rules
 * (MatchRules): a beam search over the sequences of moves of the turn, each one judged by how the
 * board looks when the turn ends and by what the enemy can do back. Lethal is always seen. After
 * each move the turn is searched again, because a card drawn changes the plan.
 */
final class BotBrain {

    private BotBrain() {}

    sealed interface Move permits Play, Strike, Power, End {}
    record Play(String cardId, String targetId, Boolean targetIsHero) implements Move {}
    record Strike(String attackerId, String targetId, Boolean targetIsHero) implements Move {}
    record Power(String powerId, String targetId, Boolean targetIsHero, String secondTargetId) implements Move {}
    record End() implements Move {}

    record Setup(Hero hero, List<String> passives, List<String> deck, List<String> powers, boolean wantsFirst,
                 List<String> talents) {}

    /** Turns kept at each step of the search, how deep it goes, and the time it may take. */
    static final int BEAM = 24;
    static final int MAX_DEPTH = 30;
    static final long BUDGET_NANOS = 400_000_000L;

    private static final double WIN = 1_000_000;

    // ─────────────────────────────────────────────────────────────────────────
    // SETUP
    // ─────────────────────────────────────────────────────────────────────────

    static final int DECK_SIZE = PresetService.DECK_MAX;
    static final int MAX_COPIES = PresetService.MAX_CARD_COPIES;
    /** How many cards of each cost (1, 2, 3, 4, 5, 6, 7 or more) the deck tries to have. */
    private static final int[] CURVE = {3, 4, 4, 3, 2, 2, 2};

    /**
     * What the bot takes into the match: the passives that make every unit stronger and the
     * first turn with more mana, the cards that give most for their cost along a mana curve, and
     * the powers that hit anything and refill the hand.
     */
    static Setup setup(Hero hero, List<CardDef> catalog) {
        List<String> passives = hero == Hero.ARCHER
                ? List.of("passive_ranged_damage", "passive_atk_boost", "passive_mana_regen")
                : List.of("passive_atk_boost", "passive_hp_boost", "passive_mana_regen");
        List<String> powers = List.of("p1_fireblast", "p1_draw", "p1_call");
        return new Setup(hero, passives, deck(hero, passives, catalog), powers, true, TalentTree.defaultBuild(hero));
    }

    /** The best units for that hero and passives, of the cards a player can choose (p1_, no tokens, no spells). */
    static List<String> deck(Hero hero, List<String> passives, List<CardDef> catalog) {
        List<CardDef> pool = catalog.stream()
                .filter(c -> c.id().startsWith("p1_") && !CardCatalogService.isToken(c.id()) && !c.unitType().equals("SPELL"))
                .sorted(Comparator.comparingDouble((CardDef c) -> -surplus(c, hero, passives)).thenComparing(CardDef::id))
                .toList();
        List<String> deck = new ArrayList<>();
        int[] wanted = CURVE.clone();
        for (int copy = 0; copy < MAX_COPIES; copy++)
            for (CardDef card : pool) {
                int slot = Math.min(card.mana(), CURVE.length) - 1;
                if (slot >= 0 && wanted[slot] > 0 && Collections.frequency(deck, card.id()) == copy) {
                    deck.add(card.id());
                    wanted[slot]--;
                }
            }
        // Costs without enough good cards: the best of the others
        for (CardDef card : pool) {
            while (deck.size() < DECK_SIZE && Collections.frequency(deck, card.id()) < MAX_COPIES) deck.add(card.id());
        }
        return deck.subList(0, Math.min(DECK_SIZE, deck.size()));
    }

    /** What a card gives beyond what its cost usually buys. */
    static double surplus(CardDef c, Hero hero, List<String> passives) {
        Card card = new Card();
        card.setCardId(c.id());
        card.setMana(c.mana());
        card.setAttack(c.attack());
        card.setDefense(c.defense());
        card.setHealValue(c.healValue() > 0 ? c.healValue() : null);
        card.setUnitType(Card.UnitType.valueOf(c.unitType()));
        card.setEffects(new ArrayList<>(c.effects()));
        applyPassivesToCard(card, passives);
        heroPassive(card, hero);

        double value = unitValue(card);
        for (String effect : card.getEffects()) {
            switch (kindOf(effect)) {
                case "CHARGE" -> value += 0.6 * card.getAttack();
                case "BATTLECRY_DAMAGE_ALL" -> value += 2.0 * sizeOf(effect, BATTLECRY_DAMAGE);
                case "BATTLECRY_BUFF_ALLIES" -> value += 2.5 * sizeOf(effect, BATTLECRY_BUFF);
                case "BATTLECRY_DRAW" -> value += 2.5 * sizeOf(effect, BATTLECRY_DRAW);
                case "BATTLECRY_HEAL_TARGET" -> value += 0.6 * sizeOf(effect, BATTLECRY_HEAL);
                default -> { }
            }
        }
        return value - 2.4 * c.mana();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // THE TURN
    // ─────────────────────────────────────────────────────────────────────────

    private record Node(Game state, Move first, double score) {}

    /** The bot's next move in the match, which is its turn. */
    static Move next(Game game, String botKey) {
        long deadline = System.nanoTime() + BUDGET_NANOS;
        Game root = copy(game);
        hideEnemyCards(root, botKey);
        Node best = new Node(root, null, evaluate(root, botKey));
        List<Node> beam = List.of(best);
        Set<String> seen = new HashSet<>();

        for (int depth = 0; depth < MAX_DEPTH && !beam.isEmpty(); depth++) {
            List<Node> children = new ArrayList<>();
            for (Node node : beam) {
                for (Move move : moves(node.state(), botKey)) {
                    Game after = apply(node.state(), botKey, move);
                    if (after == null) continue;
                    Move first = node.first() == null ? move : node.first();
                    if (opposingState(after, botKey).getHp() <= 0) return first; // lethal
                    if (!seen.add(signature(after))) continue;
                    Node child = new Node(after, first, evaluate(after, botKey));
                    children.add(child);
                    if (child.score() > best.score()) best = child;
                }
                if (System.nanoTime() > deadline) break;
            }
            children.sort(Comparator.comparingDouble(Node::score).reversed());
            beam = children.subList(0, Math.min(BEAM, children.size()));
            if (System.nanoTime() > deadline) break;
        }
        return best.first() == null ? new End() : best.first();
    }

    /** Every move worth trying now; a few may still break a rule, and apply refuses them. */
    static List<Move> moves(Game game, String key) {
        PlayerState me = resolveState(game, key), enemy = opposingState(game, key);
        List<Move> moves = new ArrayList<>();
        List<Card> mine = field(me), theirs = field(enemy);

        Set<String> tried = new HashSet<>(); // two copies of a card are the same move
        for (Card card : me.getHand()) {
            if (costOf(card, me) > me.getMana() || !tried.add(card.getCardId())) continue;
            if (card.isSpell()) {
                spellMoves(card, me, mine, theirs, moves);
                continue;
            }
            List<Card> lane = card.getLane() == Card.Lane.MELEE ? me.getMeleeField() : me.getRangedField();
            if (lane.size() >= MAX_LANE_SIZE) continue;
            boolean healsOnPlay = card.getEffects() != null
                    && card.getEffects().stream().anyMatch(e -> kindOf(e).equals("BATTLECRY_HEAL_TARGET"));
            if (healsOnPlay) {
                moves.add(new Play(card.getUniqueId(), null, true));
                for (Card unit : mine) moves.add(new Play(card.getUniqueId(), unit.getUniqueId(), false));
            } else {
                moves.add(new Play(card.getUniqueId(), null, null));
            }
        }

        for (Card unit : mine) {
            if (!Boolean.TRUE.equals(unit.getCanAttack())) continue;
            if (unit.getUnitType() == Card.UnitType.CLERIC) {
                moves.add(new Strike(unit.getUniqueId(), null, true));
                for (Card ally : mine) moves.add(new Strike(unit.getUniqueId(), ally.getUniqueId(), false));
                continue;
            }
            for (Card target : theirs)
                if (reaches(unit, target, enemy)) moves.add(new Strike(unit.getUniqueId(), target.getUniqueId(), false));
            if (reaches(unit, null, enemy)) moves.add(new Strike(unit.getUniqueId(), null, true));
        }

        List<String> powers = new ArrayList<>(me.getHeroPowers());
        if (me.getHero() != null) powers.add(TalentTree.signaturePower(me.getHero(), me.getTalents()));
        List<Card> hittable = theirs.stream().filter(c -> !Boolean.TRUE.equals(c.getImmuneFirstTurn())).toList();
        for (String power : powers) {
            if (!hasPower(me, power) || powerCost(power, me) > me.getMana()) continue;
            switch (HeroPower.nameOf(power)) {
                case "fireblast" -> {
                    moves.add(new Power(power, null, true, null));
                    for (Card target : hittable) moves.add(new Power(power, target.getUniqueId(), false, null));
                }
                case "divine_healing" -> {
                    moves.add(new Power(power, null, true, null));
                    for (Card ally : mine) moves.add(new Power(power, ally.getUniqueId(), false, null));
                }
                case "hero_warrior", "hero_mage_frost", "hero_archer_pierce" -> {
                    for (Card target : hittable) moves.add(new Power(power, target.getUniqueId(), false, null));
                }
                case "hero_archer" -> {
                    if (hittable.isEmpty()) moves.add(new Power(power, null, true, null));
                    for (int i = 0; i < hittable.size(); i++) {
                        String first = hittable.get(i).getUniqueId();
                        moves.add(new Power(power, first, true, null)); // that unit and the hero
                        for (int j = i + 1; j < hittable.size(); j++)
                            moves.add(new Power(power, first, false, hittable.get(j).getUniqueId()));
                    }
                }
                case "resurrect" -> { if (!me.getGraveyard().isEmpty()) moves.add(new Power(power, null, null, null)); }
                case "draw" -> { if (!me.getDeck().isEmpty()) moves.add(new Power(power, null, null, null)); }
                case "charge" -> {
                    if (me.getMeleeField().stream().anyMatch(c -> !Boolean.TRUE.equals(c.getCanAttack())))
                        moves.add(new Power(power, null, null, null));
                }
                case "storage" -> { if (me.getMaxMana() < 10) moves.add(new Power(power, null, null, null)); }
                case "damage_all", "hero_mage" -> { if (!theirs.isEmpty()) moves.add(new Power(power, null, null, null)); }
                case "empower" -> { for (Card ally : mine) moves.add(new Power(power, ally.getUniqueId(), false, null)); }
                case "hero_warrior_cry" -> { if (!mine.isEmpty()) moves.add(new Power(power, null, null, null)); }
                case "call" -> { if (me.getMeleeField().size() < MAX_LANE_SIZE) moves.add(new Power(power, null, null, null)); }
                default -> moves.add(new Power(power, null, null, null)); // armor, mana_boost
            }
        }
        return moves;
    }

    /** A spell, once for each one it may be aimed at; the rules refuse the few that do not fit. */
    private static void spellMoves(Card card, PlayerState me, List<Card> mine, List<Card> theirs, List<Move> moves) {
        String aim = spellAim(card);
        String id = card.getUniqueId();
        if (aim == null) {
            moves.add(new Play(id, null, null));
            return;
        }
        if (aim.equals("enemy") || aim.equals("ally")) moves.add(new Play(id, null, true));
        for (Card unit : aim.startsWith("enemy") ? theirs : mine) moves.add(new Play(id, unit.getUniqueId(), false));
    }

    private static boolean reaches(Card attacker, Card target, PlayerState enemy) {
        try {
            requireReachable(attacker, target, enemy);
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }

    /** The match after that move, on a copy; null if the rules refuse it. */
    static Game apply(Game game, String key, Move move) {
        Game after = copy(game);
        try {
            if (move instanceof Play p) MatchRules.playCard(after, key, p.cardId(), p.targetId(), p.targetIsHero());
            else if (move instanceof Strike s) MatchRules.attack(after, key, s.attackerId(), s.targetId(), s.targetIsHero());
            else if (move instanceof Power p) heroPower(after, key, p.powerId(), p.targetId(), p.targetIsHero(), p.secondTargetId());
            else return null; // ending the turn is what every node is judged as
            return after;
        } catch (RuntimeException e) {
            return null;
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // JUDGING A BOARD
    // ─────────────────────────────────────────────────────────────────────────

    /** How good the match is for that player if they end the turn now. Higher is better. */
    static double evaluate(Game game, String key) {
        PlayerState me = resolveState(game, key), enemy = opposingState(game, key);
        if (enemy.getHp() <= 0) return WIN;
        if (me.getHp() <= 0) return -WIN;
        int myLife = me.getHp() + me.getArmor(), theirLife = enemy.getHp() + enemy.getArmor();

        double score = life(myLife) - life(theirLife);
        for (Card unit : field(me)) score += unitValue(unit);
        for (Card unit : field(enemy)) score -= unitValue(unit) * 1.1; // theirs act first
        score += 1.5 * (Math.min(me.getHand().size(), 8) - Math.min(enemy.getHand().size(), 8));

        // What the enemy can do back on their turn, and what the bot can do on the next one
        int danger = reach(enemy, me, true);
        if (danger >= myLife) score -= 80;
        else score -= danger * (myLife <= 15 ? 0.6 : 0.2);
        if (reach(me, enemy, false) >= theirLife) score += 25;
        return score;
    }

    /** Life is worth more the less of it there is: near death every point counts. */
    private static double life(int life) {
        return life <= 12 ? 1.8 * life : 21.6 + 0.7 * (life - 12);
    }

    static double unitValue(Card unit) {
        int attack = unit.getAttack(), defense = unit.getDefense();
        int heal = unit.getHealValue() == null ? 0 : unit.getHealValue();
        double value = 1.5 + 1.3 * attack + 0.8 * defense + 1.0 * heal;
        if (unit.hasTaunt()) value += 1.0 + 0.2 * defense;
        if (unit.hasLifesteal()) value += 0.4 * attack;
        if (unit.getUnitType() == Card.UnitType.ARCHER) value += 0.3 * attack; // shoots and is not answered
        if (Boolean.TRUE.equals(unit.getImmuneFirstTurn())) value += 0.5;
        if (unit.getEffects() != null)
            for (String effect : unit.getEffects())
                if (kindOf(effect).equals("DEATHRATTLE_DAMAGE")) value += 0.8 * sizeOf(effect, DEATHRATTLE_DAMAGE);
        return value;
    }

    /**
     * Damage that the attacker's units and powers can bring to the defender's hero on the
     * attacker's next turn, if nothing changes: taunts must fall first, and melee does not pass
     * the defender's melee lane.
     *
     * @param immunityHolds whether the defender's immune units still are by then, and so protect
     *                      nobody: the bot's through the enemy's turn; the enemy's not, it ends
     *                      when their own turn starts
     */
    static int reach(PlayerState attacker, PlayerState defender, boolean immunityHolds) {
        int total = 0, direct = 0;
        List<Card> walls = field(defender).stream().filter(c -> !(immunityHolds && isImmune(c))).toList();
        boolean blocked = walls.stream().anyMatch(c -> c.getLane() == Card.Lane.MELEE);
        for (Card unit : field(attacker)) {
            if (unit.getUnitType() == Card.UnitType.CLERIC) continue;
            total += unit.getAttack();
            if (unit.getLane() == Card.Lane.RANGED || !blocked) direct += unit.getAttack();
        }
        int damage = direct;
        if (walls.stream().anyMatch(Card::hasTaunt)) {
            int wall = walls.stream().filter(Card::hasTaunt).mapToInt(Card::getDefense).sum();
            damage = Math.max(0, Math.min(direct, total - wall));
        }
        int mana = Math.min(10, attacker.getMaxMana() + 1);
        List<String> powers = new ArrayList<>(attacker.getHeroPowers());
        if (attacker.getHero() != null) powers.add(TalentTree.signaturePower(attacker.getHero(), attacker.getTalents()));
        for (String power : powers) {
            String name = HeroPower.nameOf(power);
            if ((name.equals("fireblast") || name.equals("hero_archer")) && powerCost(power, attacker) <= mana) {
                damage += HeroPower.of(power).amount() + powerDamage(attacker);
                mana -= powerCost(power, attacker);
            }
        }
        return damage;
    }

    /** What tells two positions apart, so that the same one reached in another order is not searched again. */
    private static String signature(Game game) {
        StringBuilder sb = new StringBuilder();
        for (PlayerState ps : List.of(game.getPlayer1State(), game.getPlayer2State())) {
            sb.append(ps.getHp()).append('/').append(ps.getArmor()).append('/').append(ps.getMana())
              .append('/').append(ps.getHand().size()).append('/').append(ps.getDeck().size())
              .append('/').append(ps.getUsedHeroPowers()).append('|');
            for (Card c : field(ps))
                sb.append(c.getUniqueId()).append(':').append(c.getAttack()).append(':').append(c.getDefense())
                  .append(':').append(Boolean.TRUE.equals(c.getCanAttack()) ? 1 : 0)
                  .append(Boolean.TRUE.equals(c.getImmuneFirstTurn()) ? 1 : 0).append(',');
            sb.append('#');
        }
        return sb.toString();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // COPIES
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * What a player cannot see of the enemy: the cards in their hand and in their deck. On the
     * bot's copy they are face down, the same number of them, none playable or worth anything.
     */
    static void hideEnemyCards(Game game, String botKey) {
        PlayerState enemy = opposingState(game, botKey);
        enemy.setHand(faceDown(enemy.getHand().size(), "hand"));
        enemy.setDeck(faceDown(enemy.getDeck().size(), "deck"));
    }

    private static List<Card> faceDown(int count, String where) {
        List<Card> cards = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            Card card = new Card();
            card.setCardId("hidden");
            card.setUniqueId("hidden-" + where + "-" + i);
            card.setMana(99);
            card.setAttack(0);
            card.setDefense(1);
            card.setUnitType(Card.UnitType.WARRIOR);
            card.setEffects(new ArrayList<>());
            cards.add(card);
        }
        return cards;
    }

    /** A copy of the match for trying moves: never saved, it shares nothing with the original. */
    static Game copy(Game game) {
        Game copy = new Game();
        copy.setId(game.getId());
        copy.setStatus(game.getStatus());
        copy.setGamePhase(game.getGamePhase());
        copy.setTurn(game.getTurn());
        copy.setFirstTurn(game.getFirstTurn());
        copy.setTurnCount(game.getTurnCount());
        copy.setRevision(game.getRevision());
        copy.setGameOver(game.getGameOver());
        copy.setPlayer1State(copy(game.getPlayer1State()));
        copy.setPlayer2State(copy(game.getPlayer2State()));
        return copy;
    }

    private static PlayerState copy(PlayerState ps) {
        PlayerState copy = new PlayerState();
        copy.setHp(ps.getHp());
        copy.setMana(ps.getMana());
        copy.setMaxMana(ps.getMaxMana());
        copy.setArmor(ps.getArmor());
        copy.setHero(ps.getHero());
        copy.setUsedHeroPowers(new ArrayList<>(ps.getUsedHeroPowers()));
        copy.setWantsFirst(ps.getWantsFirst());
        copy.setHand(copy(ps.getHand()));
        copy.setDeck(copy(ps.getDeck()));
        copy.setMeleeField(copy(ps.getMeleeField()));
        copy.setRangedField(copy(ps.getRangedField()));
        copy.setGraveyard(copy(ps.getGraveyard()));
        copy.setHeroPowers(new ArrayList<>(ps.getHeroPowers()));
        copy.setPassiveSkills(new ArrayList<>(ps.getPassiveSkills()));
        copy.setTalents(new ArrayList<>(ps.getTalents()));
        return copy;
    }

    private static List<Card> copy(List<Card> cards) {
        List<Card> copy = new ArrayList<>(cards.size());
        for (Card c : cards) {
            Card card = new Card();
            card.setCardId(c.getCardId());
            card.setName(c.getName());
            card.setMana(c.getMana());
            card.setAttack(c.getAttack());
            card.setDefense(c.getDefense());
            card.setHealValue(c.getHealValue());
            card.setRarity(c.getRarity());
            card.setUnitType(c.getUnitType());
            card.setEffects(c.getEffects() == null ? new ArrayList<>() : new ArrayList<>(c.getEffects()));
            card.setUniqueId(c.getUniqueId());
            card.setCanAttack(c.getCanAttack());
            card.setImmuneFirstTurn(c.getImmuneFirstTurn());
            card.setTurnPlayed(c.getTurnPlayed());
            card.setCurrentTurn(c.getCurrentTurn());
            card.setZoneOrder(c.getZoneOrder());
            copy.add(card);
        }
        return copy;
    }
}
