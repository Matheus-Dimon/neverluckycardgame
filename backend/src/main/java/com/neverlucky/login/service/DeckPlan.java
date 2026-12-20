package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.service.CardCatalogService.CardDef;

import java.util.*;

import static com.neverlucky.login.service.GameService.*;
import static com.neverlucky.login.service.MatchRules.*;

/**
 * The deck of the ranked bot, worked out as a plan of the whole match. A deck is drawn in the order
 * it was built, so turn t has INITIAL_HAND + t - 1 cards seen and a known amount of mana: the plan
 * chooses what to play on each turn so that the sum of what the cards give is the highest, each one
 * counting more the sooner it is played, without ever needing a card that has not been drawn yet.
 * It is a beam search over the turns; the cards left over are the best for a long match.
 */
final class DeckPlan {

    private DeckPlan() {}

    /** Turns planned; from here on every turn has all the mana there is. */
    static final int TURNS = 10;
    private static final int BEAM = 80;
    /** How many of the best ways of spending the mana are compared on each turn. */
    private static final int PLAYS = 160;
    /** How long a match usually lasts: a card counts for the turns it still has ahead of it. */
    private static final double LENGTH = 10;

    private record Choice(CardDef card, double value, int cost) {}
    private record Play(List<Choice> cards, double value) {}
    private record Plan(List<Choice> order, double value) {}

    static List<String> build(Hero hero, List<String> passives, List<String> talents, List<CardDef> catalog) {
        boolean cheaper = passives.contains("passive_cheaper_minions");
        List<Choice> pool = catalog.stream()
                .filter(c -> c.id().startsWith("p1_") && !CardCatalogService.isToken(c.id()))
                .map(c -> new Choice(c, worth(c, hero, passives, talents),
                        c.mana() - (cheaper && !c.unitType().equals("SPELL") && c.mana() >= PASSIVE_CHEAPER_FROM ? 1 : 0)))
                .sorted(Comparator.comparingDouble((Choice c) -> -c.value()).thenComparing(c -> c.card().id()))
                .toList();

        int moreMana = passives.contains("passive_mana_regen") ? 1 : 0;
        int hand = INITIAL_HAND + (passives.contains("passive_card_draw") ? PASSIVE_CARDS : 0);
        List<Plan> plans = List.of(new Plan(List.of(), 0));
        for (int turn = 1; turn <= TURNS; turn++) {
            int mana = Math.min(10, turn + moreMana);
            double weight = Math.max(0.1, (LENGTH - turn) / LENGTH);
            List<Play> plays = plays(pool, mana);
            List<Plan> next = new ArrayList<>();
            for (Plan plan : plans)
                for (Play play : plays) {
                    int size = plan.order().size() + play.cards().size();
                    if (size > Math.min(BotBrain.DECK_SIZE, hand + turn - 1) || tooMany(plan.order(), play.cards())) continue;
                    List<Choice> order = new ArrayList<>(plan.order());
                    order.addAll(play.cards());
                    next.add(new Plan(order, plan.value() + weight * play.value()));
                }
            next.sort(Comparator.comparingDouble(Plan::value).reversed());
            plans = next.subList(0, Math.min(BEAM, next.size()));
        }

        List<Choice> deck = new ArrayList<>(plans.get(0).order());
        for (int copy = 0; copy < BotBrain.MAX_COPIES; copy++)
            for (Choice card : pool)
                if (deck.size() < BotBrain.DECK_SIZE && copies(deck, card) <= copy) deck.add(card);
        return deck.stream().map(c -> c.card().id()).toList();
    }

    /** The best ways of spending that mana: up to three cards, and a hero power with what is left. */
    private static List<Play> plays(List<Choice> pool, int mana) {
        List<Play> plays = new ArrayList<>();
        plays.add(new Play(List.of(), power(mana)));
        for (int i = 0; i < pool.size(); i++) {
            Choice a = pool.get(i);
            if (a.cost() > mana) continue;
            plays.add(new Play(List.of(a), a.value() + power(mana - a.cost())));
            for (int j = i; j < pool.size(); j++) {
                Choice b = pool.get(j);
                int two = a.cost() + b.cost();
                if (two > mana) continue;
                plays.add(new Play(List.of(a, b), a.value() + b.value() + power(mana - two)));
                for (int k = j; k < pool.size(); k++) {
                    Choice c = pool.get(k);
                    if (two + c.cost() <= mana)
                        plays.add(new Play(List.of(a, b, c), a.value() + b.value() + c.value() + power(mana - two - c.cost())));
                }
            }
        }
        // The best of each number of cards: early on there are few, and three small ones always look better
        List<Play> best = new ArrayList<>();
        for (int size = 0; size <= 3; size++) {
            int n = size;
            plays.stream().filter(p -> p.cards().size() == n)
                    .sorted(Comparator.comparingDouble(Play::value).reversed()).limit(PLAYS).forEach(best::add);
        }
        return best;
    }

    /** What the hero powers give for the mana the cards leave. */
    private static double power(int mana) {
        return mana >= 4 ? 9 : mana >= 2 ? 6 : mana == 1 ? 2.5 : 0;
    }

    private static boolean tooMany(List<Choice> order, List<Choice> more) {
        for (Choice card : more)
            if (copies(order, card) + copies(more, card) > BotBrain.MAX_COPIES) return true;
        return false;
    }

    private static int copies(List<Choice> cards, Choice card) {
        int n = 0;
        for (Choice c : cards) if (c.card() == card.card()) n++;
        return n;
    }

    /** What a card gives, in the points of BotBrain.unitValue, for that hero, passives and talents. */
    static double worth(CardDef def, Hero hero, List<String> passives, List<String> talents) {
        Card card = CardCatalogService.fresh(def.id(), 1);
        double value = 0;
        int power = 0;
        com.neverlucky.login.model.PlayerState owner = new com.neverlucky.login.model.PlayerState();
        owner.setHero(hero);
        owner.setPassiveSkills(passives);
        owner.setTalents(talents);
        if (card.isSpell()) {
            power = spellPower(owner);
        } else {
            applyPassivesToCard(card, passives);
            heroPassive(card, hero);
            talentsOnCard(card, owner);
            value = BotBrain.unitValue(card);
        }
        for (String effect : card.getEffects()) {
            int n = sizeOf(effect, 1);
            value += switch (kindOf(effect)) {
                case "CHARGE" -> 0.6 * card.getAttack();
                case "BATTLECRY_DAMAGE_ALL" -> 2.0 * n;
                case "BATTLECRY_BUFF_ALLIES" -> 2.5 * n;
                case "BATTLECRY_DRAW" -> 2.5 * n;
                case "BATTLECRY_HEAL_TARGET" -> 0.6 * n;
                case "BATTLECRY_STRIKE" -> 1.5 * n;
                case "BATTLECRY_EXECUTE" -> 13;
                case "BATTLECRY_FREEZE_ALL" -> 7;
                case "BATTLECRY_FACE" -> 0.8 * n;
                case "BATTLECRY_ARMOR" -> 0.7 * n;
                case "BATTLECRY_SUMMON" -> 6.0 * n;
                case "BATTLECRY_HEAL_ALL" -> 2.0 * n;
                case "BATTLECRY_RAISE" -> 9.0 * n;
                case "SPELL_DAMAGE" -> 1.8 * (n + power);
                case "SPELL_STRIKE" -> 1.6 * (n + power);
                case "SPELL_DAMAGE_ALL" -> 2.8 * (n + power);
                case "SPELL_DAMAGE_RANGED", "SPELL_DAMAGE_MELEE" -> 1.7 * (n + power);
                case "SPELL_FACE" -> 0.8 * (n + power);
                case "SPELL_ARMOR" -> 0.7 * n;
                case "SPELL_DRAW" -> 2.5 * n;
                case "SPELL_BUFF" -> 1.9 * n;
                case "SPELL_GUARD" -> 2 + 0.8 * n;
                case "SPELL_SUMMON" -> 5.7 * n;
                case "SPELL_DESTROY" -> 15;
                default -> 0;
            };
        }
        return value;
    }
}
