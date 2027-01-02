package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.PlayerState;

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
 * It judges a board by the theory of tempo and value of card games (Mike Flores, "Who's the Beatdown?",
 * 1999 and 2012; Reid Duke, "Role Assignment", 2015):
 * - in every match one side is the beatdown, who must win before the other does, and one the control,
 *   who must survive and then win on cards. The role is read again from the board at every move
 *   (aggression), starting from what the deck was built for (Style);
 * - the beatdown counts the enemy's life and its own pressure for more and trades less; the control
 *   counts its own life, the enemy's units and the cards in hand for more, and trades at once;
 * - mana left unspent is tempo thrown away, most of all in the first turns;
 * - an empty enemy board is initiative;
 * - since no card is drawn by luck, it plays on to its own next turn, with the cards it will draw.
 *
 * Its decks are ordered for it: nothing here is drawn by luck, so each one knows which card it will
 * hold on which turn.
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
     * The two kinds of deck each class has. aggression: the role it was built for, from control (-1) to
     * beatdown (+1).
     */
    enum Style {
        TEMPO(0.45), VALUE(-0.35);

        final double aggression;

        Style(double aggression) {
            this.aggression = aggression;
        }

        /** The style of that match: the same from the setup to the last move, and both in turn. */
        static Style of(Long gameId) {
            return gameId != null && gameId % 2 == 1 ? VALUE : TEMPO;
        }
    }

    /**
     * How hard it thinks. beam: turns kept at each step of the search. depth: how many moves it looks
     * ahead. nanos: the time it may take in all. answers: how many of the best turns are played on
     * until the enemy's answer (0: none), and answerBeam how many lines of that answer are kept.
     */
    record Effort(int beam, int depth, long nanos, int answers, int answerBeam) {}

    static final Effort EFFORT = new Effort(48, 30, 1_100_000_000L, 18, 6);

    private static final double WIN = 1_000_000;
    /** How much of a turn's worth is the board after the enemy's answer; the rest is the board as the turn ends. */
    private static final double ANSWER_WEIGHT = 0.6;
    /** Of the worth of the answered board, how much is what the bot can then do on its next turn. */
    private static final double FOLLOW_WEIGHT = 0.5;

    // ─────────────────────────────────────────────────────────────────────────
    // SETUP
    // ─────────────────────────────────────────────────────────────────────────

    static final int DECK_SIZE = PresetService.DECK_MAX;
    static final int MAX_COPIES = PresetService.MAX_CARD_COPIES;

    private record Loadout(List<String> passives, List<String> powers, List<String> deck, List<String> talents) {}

    /**
     * What the bot takes into the match: two decks for each hero, one that presses and one that outlasts.
     * They were evolved by matches of the bot against itself (23 December 2026): a card, its place in the
     * deck, a passive, a power or a talent changed at a time, and kept when it won more. The order of
     * the cards is the order they are drawn in.
     */
    private static final Map<String, Loadout> LOADOUTS = Map.ofEntries(
            Map.entry(Hero.WARRIOR + "-" + Style.TEMPO, new Loadout(
                    List.of("passive_cheaper_minions", "passive_hp_hero", "passive_hero_power_cheap"),
                    List.of("p1_mana_boost", "p1_resurrect", "p1_divine_healing"),
                    List.of("p1_021", "p1_001", "p1_031", "p1_052", "p1_052", "p1_002", "p1_013", "p1_022", "p1_041", "p1_022",
                            "p1_009", "p1_002", "p1_022", "p1_042", "p1_018", "p1_043", "p1_033", "p1_056", "p1_030", "p1_042"),
                    List.of("w_u1b:1", "w_u2a:2", "w_u3c:1", "w_u4a:1", "w_u5a:1", "w_m1a:1", "w_m2b:2", "w_m3b:1", "hero_warrior_banner:1"))),
            Map.entry(Hero.WARRIOR + "-" + Style.VALUE, new Loadout(
                    List.of("passive_hero_power_cheap", "passive_armor_start", "passive_charge_melee"),
                    List.of("p1_divine_healing", "p1_empower", "p1_call"),
                    List.of("p1_032", "p1_032", "p1_035", "p1_044", "p1_032", "p1_007", "p1_029", "p1_012", "p1_016", "p1_055",
                            "p1_019", "p1_035", "p1_013", "p1_024", "p1_029", "p1_044", "p1_007", "p1_057", "p1_034", "p1_010"),
                    List.of("w_m1b:1", "w_m2a:2", "w_m3c:1", "w_m4a:1", "w_m5a:1", "w_u1a:1", "w_u2b:2", "w_u3b:1", "hero_warrior_reserves:1"))),
            Map.entry(Hero.MAGE + "-" + Style.TEMPO, new Loadout(
                    List.of("passive_hero_power_cheap", "passive_armor_start", "passive_mana_regen"),
                    List.of("p1_resurrect", "p1_armor", "p1_siphon"),
                    List.of("p1_051", "p1_042", "p1_011", "p1_056", "p1_001", "p1_004", "p1_052", "p1_004", "p1_022", "p1_046",
                            "p1_031", "p1_051", "p1_022", "p1_020", "p1_003", "p1_016", "p1_005", "p1_024", "p1_023", "p1_013"),
                    List.of("m_d1c:1", "m_d2a:2", "m_d3b:1", "m_d4b:1", "m_d5b:1", "m_m1a:1", "m_m2b:2", "m_m3a:1", "hero_mage_firerain:1"))),
            Map.entry(Hero.MAGE + "-" + Style.VALUE, new Loadout(
                    List.of("passive_armor_start", "passive_hp_hero", "passive_mana_regen"),
                    List.of("p1_divine_healing", "p1_fireblast", "p1_armor"),
                    List.of("p1_045", "p1_039", "p1_028", "p1_046", "p1_046", "p1_007", "p1_042", "p1_036", "p1_034", "p1_016",
                            "p1_009", "p1_036", "p1_056", "p1_005", "p1_010", "p1_008", "p1_054", "p1_038", "p1_056", "p1_002"),
                    List.of("m_m1b:1", "m_m2a:2", "m_m3c:1", "m_m4b:1", "m_m5a:1", "m_d1c:1", "m_d2b:2", "m_d3a:1", "hero_mage_prism:1"))),
            Map.entry(Hero.ARCHER + "-" + Style.TEMPO, new Loadout(
                    List.of("passive_hp_hero", "passive_hero_power_cheap", "passive_mana_regen"),
                    List.of("p1_fireblast", "p1_resurrect", "p1_mana_boost"),
                    List.of("p1_032", "p1_010", "p1_001", "p1_055", "p1_004", "p1_020", "p1_041", "p1_031", "p1_023", "p1_031",
                            "p1_040", "p1_033", "p1_044", "p1_053", "p1_045", "p1_003", "p1_038", "p1_041", "p1_007", "p1_045"),
                    List.of("a_u1b:1", "a_u2a:2", "a_u3c:1", "a_u4a:1", "a_u5a:1", "a_m1a:1", "a_m2b:2", "a_m3b:1", "hero_archer_pack:1"))),
            Map.entry(Hero.ARCHER + "-" + Style.VALUE, new Loadout(
                    List.of("passive_armor_start", "passive_hp_hero", "passive_mana_regen"),
                    List.of("p1_armor", "p1_mana_boost", "p1_draw"),
                    List.of("p1_053", "p1_045", "p1_002", "p1_008", "p1_008", "p1_050", "p1_053", "p1_022", "p1_024", "p1_022",
                            "p1_034", "p1_022", "p1_013", "p1_054", "p1_044", "p1_052", "p1_025", "p1_008", "p1_020", "p1_046"),
                    List.of("a_m1b:1", "a_m2a:2", "a_m3c:1", "a_m4a:1", "a_m5a:1", "a_d1b:1", "a_d2b:2", "a_d3a:1", "hero_archer_ambush:1"))),
            // 1 January 2027: put together by hand, on a curve, around what each of the two does best
            Map.entry(Hero.PRIESTESS + "-" + Style.TEMPO, new Loadout(
                    List.of("passive_cheaper_minions", "passive_hp_hero", "passive_mana_regen"),
                    List.of("p1_mana_boost", "p1_fireblast", "p1_call"),
                    List.of("p1_068", "p1_001", "p1_070", "p1_032", "p1_004", "p1_050", "p1_071", "p1_009", "p1_010", "p2_072",
                            "p1_074", "p1_075", "p1_013", "p1_076", "p1_078", "p1_077", "p1_022", "p1_055", "p1_043", "p1_046"),
                    List.of("p_u1b:1", "p_u2a:2", "p_u3b:1", "p_u4a:1", "p_u5a:1", "p_m1a:1", "p_m2b:2", "p_m3b:1", "hero_priestess_choir:1"))),
            Map.entry(Hero.PRIESTESS + "-" + Style.VALUE, new Loadout(
                    List.of("passive_armor_start", "passive_hp_hero", "passive_mana_regen"),
                    List.of("p1_divine_healing", "p1_fireblast", "p1_siphon"),
                    List.of("p1_068", "p1_001", "p1_032", "p1_007", "p1_070", "p1_045", "p1_009", "p1_051", "p1_075", "p1_075",
                            "p1_011", "p1_035", "p1_046", "p1_053", "p1_077", "p1_021", "p1_022", "p1_026", "p1_072", "p1_057"),
                    List.of("p_m1b:1", "p_m2a:2", "p_m3c:1", "p_m4a:1", "p_m5a:1", "p_u1a:1", "p_u2b:2", "p_u3b:1", "hero_priestess_vigil:1"))),
            Map.entry(Hero.ENCHANTRESS + "-" + Style.TEMPO, new Loadout(
                    List.of("passive_cheaper_minions", "passive_hero_power_cheap", "passive_mana_regen"),
                    List.of("p1_mana_boost", "p1_call", "p1_fireblast"),
                    List.of("p1_069", "p1_042", "p1_031", "p1_070", "p1_004", "p1_043", "p1_050", "p1_071", "p1_033", "p1_052",
                            "p1_042", "p2_074", "p1_076", "p1_047", "p1_046", "p1_078", "p1_022", "p1_064", "p1_081", "p1_041"),
                    List.of("e_u1b:1", "e_u2a:2", "e_u3a:1", "e_u4a:1", "e_u5a:1", "e_m1a:1", "e_m2b:2", "e_m3c:1", "hero_enchantress_march:1"))),
            Map.entry(Hero.ENCHANTRESS + "-" + Style.VALUE, new Loadout(
                    List.of("passive_armor_start", "passive_spell_power", "passive_mana_regen"),
                    List.of("p1_draw", "p1_fireblast", "p1_armor"),
                    List.of("p1_069", "p1_042", "p1_041", "p1_001", "p1_070", "p1_044", "p1_045", "p1_072", "p1_051", "p1_073",
                            "p1_046", "p1_034", "p2_074", "p1_048", "p1_077", "p1_078", "p1_055", "p1_057", "p1_081", "p1_082"),
                    List.of("e_m1b:1", "e_m2a:2", "e_m3c:1", "e_m4b:1", "e_m5a:1", "e_d1c:1", "e_d2b:2", "e_d3b:1", "hero_enchantress_medley:1"))));

    static Setup setup(Hero hero, Style style) {
        Loadout l = LOADOUTS.get(hero + "-" + style);
        return new Setup(hero, l.passives(), l.deck(), l.powers(), true, l.talents());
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
        long slice = effort.nanos() / (2L * Math.max(1, effort.answers()));
        if (search(start, enemyKey, effort.answerBeam(), 14, System.nanoTime() + slice, best) != null) return -WIN;
        Game answered = best.nodes.get(0).state();
        double now = evaluate(answered, botKey, true);

        // Its own next turn: the card it will draw is known (its deck is its own to read)
        Game next = copy(answered);
        MatchRules.endTurn(next, enemyKey);
        Node from = new Node(next, null, evaluate(next, botKey));
        Best follow = new Best(1);
        follow.add(from);
        if (search(from, botKey, effort.answerBeam(), 10, System.nanoTime() + slice, follow) != null)
            return (1 - FOLLOW_WEIGHT) * now + FOLLOW_WEIGHT * WIN / 100; // a kill in two turns, if nothing changes
        return (1 - FOLLOW_WEIGHT) * now + FOLLOW_WEIGHT * follow.nodes.get(0).score();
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
            // A power of the end of a path is played by what it does
            String kind = HeroPower.of(power).effect() != null ? HeroPower.of(power).effect() : HeroPower.nameOf(power);
            switch (kind) {
                case "fireblast", "damage" -> {
                    moves.add(new Power(power, null, true, null));
                    for (Card target : hittable) moves.add(new Power(power, target.getUniqueId(), false, null));
                }
                case "divine_healing", "hero_priestess", "heal_target" -> {
                    moves.add(new Power(power, null, true, null));
                    for (Card ally : mine) moves.add(new Power(power, ally.getUniqueId(), false, null));
                }
                case "hero_warrior", "hero_mage_frost", "hero_archer_pierce", "smite", "frost", "destroy",
                     "hero_enchantress", "charm", "silence", "bounce" -> {
                    for (Card target : hittable) moves.add(new Power(power, target.getUniqueId(), false, null));
                }
                case "hero_archer", "double_shot" -> {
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
                case "damage_all", "hero_mage", "damage_all_enemies", "freeze_strongest",
                     "hero_enchantress_lullaby", "weaken_all" -> {
                    if (!theirs.isEmpty()) moves.add(new Power(power, null, null, null));
                }
                case "empower" -> { for (Card ally : mine) moves.add(new Power(power, ally.getUniqueId(), false, null)); }
                case "hero_warrior_cry", "buff_all", "fortify", "shield_all" -> { if (!mine.isEmpty()) moves.add(new Power(power, null, null, null)); }
                case "ready" -> {
                    if (mine.stream().anyMatch(c -> !c.isFrozen() && !Boolean.TRUE.equals(c.getCanAttack())))
                        moves.add(new Power(power, null, null, null));
                }
                case "call" -> { if (me.getMeleeField().size() < MAX_LANE_SIZE) moves.add(new Power(power, null, null, null)); }
                default -> moves.add(new Power(power, null, null, null)); // armor, mana_boost, face, drain, heal, summon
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

        double aggression = aggression(game, me, enemy);
        // The beatdown weighs the enemy's life and its own units; the control, its life, the enemy's
        // units and the cards it still holds
        double score = life(myLife) * (1 - 0.35 * aggression) - life(theirLife) * (1 + 0.6 * aggression);
        for (Card unit : field(me)) score += unitValue(unit) * (1 + 0.1 * aggression);
        for (Card unit : field(enemy)) // theirs act first
            score -= unitValue(unit) * (1 - 0.2 * aggression) * (toMove ? 1.0 : 1.15);
        // Value: the cards in hand, which count for more as the match goes on
        double card = (2.0 - 0.8 * aggression) * Math.min(1.5, 0.7 + 0.08 * game.getTurnCount());
        score += card * (Math.min(me.getHand().size(), 8) - Math.min(enemy.getHand().size(), 8));
        // Initiative: the board is one side's alone
        if (field(enemy).isEmpty() && !field(me).isEmpty()) score += 4;
        if (field(me).isEmpty() && !field(enemy).isEmpty()) score -= 4;

        if (toMove) {
            if (reach(me, enemy, false) >= theirLife) score += 80;
            if (reach(enemy, me, true) >= myLife) score -= 10;
            return score;
        }
        // Tempo: mana left on the table as the turn ends is gone, and early on it is never made up
        if (game.getTurn() == (key.equals("player1") ? Game.Turn.PLAYER1 : Game.Turn.PLAYER2))
            score -= me.getMana() * (me.getMaxMana() <= 6 ? 1.6 : 0.8);
        // What the enemy can do back on their turn, and what the bot can do on the next one
        int danger = reach(enemy, me, true);
        if (danger >= myLife) score -= 80;
        else score -= danger * (myLife <= 15 ? 0.6 : 0.2) * (1 - 0.4 * aggression);
        if (reach(me, enemy, false) >= theirLife) score += 25;
        return score;
    }

    /**
     * Who's the beatdown, from -1 (control) to +1 (beatdown): the role of the deck, corrected by who
     * would get to kill first with what is on the board now. It is read again at every position.
     */
    static double aggression(Game game, PlayerState me, PlayerState enemy) {
        double mine = turnsToKill(me, enemy), theirs = turnsToKill(enemy, me);
        double clock = (theirs - mine) / (theirs + mine); // positive: the bot gets there first
        return Math.max(-1, Math.min(1, Style.of(game.getId()).aggression + 1.2 * clock));
    }

    private static double turnsToKill(PlayerState attacker, PlayerState defender) {
        double damage = 2; // what powers and new cards bring even to an empty board
        for (Card unit : field(attacker))
            if (unit.getUnitType() != Card.UnitType.CLERIC) damage += unit.getAttack();
        return Math.max(1, (defender.getHp() + defender.getArmor()) / damage);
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
                    case "SHIELDED" -> value += 1.5; // nothing hurts it until its owner's turn
                    // What it will go on doing while it stands
                    case "TURN_GROW" -> value += 3.0 * sizeOf(effect, 1);
                    case "TURN_HEAL_ALL", "AVENGE" -> value += 2.0 * sizeOf(effect, 1);
                    case "TURN_STRIKE", "VERSE_GROW", "VERSE_STRIKE", "HEAL_SPARK" -> value += 1.5 * sizeOf(effect, 1);
                    case "TURN_DRAW" -> value += 4.0;
                    case "VERSE_DAMAGE_ALL" -> value += 2.5 * sizeOf(effect, 1);
                    case "CLEAVE" -> value += 0.4 * attack;
                    case "TRAMPLE" -> value += 0.2 * attack;
                    case "POISON" -> value += 3.0;
                    case "THORNS", "DEATHRATTLE_HEAL" -> value += 1.0 * sizeOf(effect, 1);
                    case "DEATHRATTLE_BUFF" -> value += 2.0 * sizeOf(effect, 1);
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
            int face = name.equals("fireblast") || name.equals("hero_archer")
                    ? HeroPower.of(power).amount() + powerDamage(attacker)
                    : HeroPower.of(power).reach(powerDamage(attacker));
            if (face > 0 && powerCost(power, attacker) <= mana) {
                damage += face;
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
