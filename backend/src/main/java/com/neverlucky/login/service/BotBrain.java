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
 * board looks when the turn ends. The best of them are then played one turn further: the enemy
 * answers as well as it can with what everybody sees (its units and its powers), and the bot keeps
 * the turn that leaves it best after that answer. Lethal is always seen. After each move the turn is
 * searched again, because a card drawn changes the plan.
 *
 * The deck is planned too (DeckPlan): nothing here is drawn by luck, so the bot knows which card it
 * will hold on which turn, and orders the deck so that every turn spends its mana as well as it can.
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

    /**
     * How hard it thinks. beam: turns kept at each step of the search. depth: how many moves it looks
     * ahead. nanos: the time it may take in all. answers: how many of the best turns are played on
     * until the enemy's answer (0: none), and answerBeam how many lines of that answer are kept.
     */
    record Effort(int beam, int depth, long nanos, int answers, int answerBeam) {}

    static final Effort EFFORT = new Effort(24, 30, 400_000_000L, 10, 3);

    private static final double WIN = 1_000_000;
    /** How much of a turn's worth is the board after the enemy's answer; the rest is the board as the turn ends. */
    private static final double ANSWER_WEIGHT = 0.5;

    // ─────────────────────────────────────────────────────────────────────────
    // SETUP
    // ─────────────────────────────────────────────────────────────────────────

    static final int DECK_SIZE = PresetService.DECK_MAX;
    static final int MAX_COPIES = PresetService.MAX_CARD_COPIES;

    private static final Map<Hero, List<String>> DECKS = new java.util.concurrent.ConcurrentHashMap<>();

    /**
     * What the bot takes into the match. The passives and powers of each hero came out of thousands of
     * matches of the bot against itself (20 December 2026), each set with the deck planned for it and
     * against rivals with other heroes, decks, passives and powers; the deck is worked out here.
     */
    static Setup setup(Hero hero, List<CardDef> catalog) {
        List<String> passives = switch (hero) {
            case WARRIOR -> List.of("passive_hero_power_cheap", "passive_hp_boost", "passive_mana_regen");
            case MAGE -> List.of("passive_hero_power_cheap", "passive_charge_melee", "passive_mana_regen");
            case ARCHER -> List.of("passive_hero_power_cheap", "passive_cheaper_minions", "passive_mana_regen");
        };
        List<String> powers = switch (hero) {
            case WARRIOR -> List.of("p1_fireblast", "p1_damage_all", "p1_draw");
            case MAGE -> List.of("p1_fireblast", "p1_damage_all", "p1_mana_boost");
            case ARCHER -> List.of("p1_divine_healing", "p1_resurrect", "p1_call");
        };
        List<String> talents = TalentTree.defaultBuild(hero);
        // The same question has the same answer: it is worked out once for each hero
        List<String> deck = DECKS.computeIfAbsent(hero, h -> DeckPlan.build(h, passives, talents, catalog));
        return new Setup(hero, passives, deck, powers, true, talents);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // THE TURN
    // ─────────────────────────────────────────────────────────────────────────

    private record Node(Game state, Move first, double score) {}

    /** The bot's next move in the match, which is its turn. */
    static Move next(Game game, String botKey) {
        return next(game, botKey, EFFORT);
    }

    static Move next(Game game, String botKey, Effort effort) {
        long start = System.nanoTime();
        Game root = copy(game);
        hideEnemyCards(root, botKey);
        Node still = new Node(root, null, evaluate(root, botKey));
        // Half the time for its own turns, the other half for the answers to the best of them
        Best best = new Best(Math.max(1, effort.answers()));
        best.add(still);
        Node lethal = search(still, botKey, effort.beam(), effort.depth(),
                start + (effort.answers() > 0 ? effort.nanos() / 2 : effort.nanos()), best);
        if (lethal != null) return lethal.first();

        Node chosen = best.nodes.get(0);
        if (effort.answers() > 0) {
            double top = Double.NEGATIVE_INFINITY;
            for (Node node : best.nodes) {
                double score = (1 - ANSWER_WEIGHT) * node.score() + ANSWER_WEIGHT * afterAnswer(node.state(), botKey, effort);
                if (score > top) {
                    top = score;
                    chosen = node;
                }
                if (System.nanoTime() - start > effort.nanos()) break;
            }
        }
        return chosen.first() == null ? new End() : chosen.first();
    }

    /** The best turns found so far, the best first, each position once. */
    private static final class Best {
        private final int size;
        private final List<Node> nodes = new ArrayList<>();

        Best(int size) { this.size = size; }

        void add(Node node) {
            if (nodes.size() == size && node.score() <= nodes.get(size - 1).score()) return;
            int at = 0;
            while (at < nodes.size() && nodes.get(at).score() >= node.score()) at++;
            nodes.add(at, node);
            if (nodes.size() > size) nodes.remove(size);
        }
    }

    /** Tries the turns of `key` from `root`, leaving the best in `best`; the node that wins the match, if there is one. */
    private static Node search(Node root, String key, int width, int depth, long deadline, Best best) {
        List<Node> beam = List.of(root);
        Set<String> seen = new HashSet<>();
        for (int step = 0; step < depth && !beam.isEmpty(); step++) {
            List<Node> children = new ArrayList<>();
            for (Node node : beam) {
                for (Move move : moves(node.state(), key)) {
                    Game after = apply(node.state(), key, move);
                    if (after == null) continue;
                    Move first = node.first() == null ? move : node.first();
                    if (opposingState(after, key).getHp() <= 0) return new Node(after, first, WIN);
                    if (!seen.add(signature(after))) continue;
                    Node child = new Node(after, first, evaluate(after, key));
                    children.add(child);
                    best.add(child);
                }
                if (System.nanoTime() > deadline) break;
            }
            children.sort(Comparator.comparingDouble(Node::score).reversed());
            beam = children.subList(0, Math.min(width, children.size()));
            if (System.nanoTime() > deadline) break;
        }
        return null;
    }

    /** How good the match is for the bot once the enemy has answered that turn with all it has in sight. */
    private static double afterAnswer(Game ended, String botKey, Effort effort) {
        String enemyKey = botKey.equals("player1") ? "player2" : "player1";
        Game answer = copy(ended);
        MatchRules.endTurn(answer, botKey);
        Node start = new Node(answer, null, evaluate(answer, enemyKey));
        Best best = new Best(1);
        best.add(start);
        if (search(start, enemyKey, effort.answerBeam(), 14, System.nanoTime() + effort.nanos() / 8, best) != null) return -WIN;
        return evaluate(best.nodes.get(0).state(), botKey, true);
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
                case "resurrect" -> {
                    if (MatchRules.lastFallen(me).filter(c -> MatchRules.laneOf(me, c).size() < MAX_LANE_SIZE).isPresent())
                        moves.add(new Power(power, null, null, null));
                }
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
        return evaluate(game, key, false);
    }

    /** toMove: the enemy has already answered, and it is that player's turn again. */
    static double evaluate(Game game, String key, boolean toMove) {
        PlayerState me = resolveState(game, key), enemy = opposingState(game, key);
        if (enemy.getHp() <= 0) return WIN;
        if (me.getHp() <= 0) return -WIN;
        int myLife = me.getHp() + me.getArmor(), theirLife = enemy.getHp() + enemy.getArmor();

        double score = life(myLife) - life(theirLife);
        for (Card unit : field(me)) score += unitValue(unit);
        for (Card unit : field(enemy)) score -= unitValue(unit) * (toMove ? 1.0 : 1.1); // theirs act first
        score += 1.5 * (Math.min(me.getHand().size(), 8) - Math.min(enemy.getHand().size(), 8));

        if (toMove) {
            if (reach(me, enemy, false) >= theirLife) score += 80;
            if (reach(enemy, me, true) >= myLife) score -= 10;
            return score;
        }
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
                switch (kindOf(effect)) {
                    case "DEATHRATTLE_DAMAGE" -> value += 0.8 * sizeOf(effect, DEATHRATTLE_DAMAGE);
                    case "DEATHRATTLE_DAMAGE_ALL" -> value += 1.4 * sizeOf(effect, 0);
                    case "DEATHRATTLE_SUMMON" -> value += 3.5 * sizeOf(effect, 0);
                    case "DEATHRATTLE_REBORN" -> value += 0.6 * (1.5 + 1.3 * attack + 0.8 * sizeOf(effect, 0));
                    case "FROZEN" -> value -= 0.6 * (attack + heal); // it loses its next turn
                    default -> { }
                }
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
