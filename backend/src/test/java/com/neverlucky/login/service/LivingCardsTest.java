package com.neverlucky.login.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.PlayerState;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.TestFactory;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.StreamSupport;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * What goes on while a unit stands, the spells of 1 January 2027, the priestess and the enchantress: the
 * scenes of living-cards.json, which the frontend plays too (livingCards.test.mjs) with the same endings.
 */
class LivingCardsTest {

    @TestFactory
    List<DynamicTest> theScenesEndAsWritten() throws IOException {
        JsonNode scenes = new ObjectMapper().readTree(getClass().getResourceAsStream("/living-cards.json"));
        return StreamSupport.stream(scenes.spliterator(), false)
                .map(scene -> DynamicTest.dynamicTest(scene.get("title").asText(), () -> play(scene))).toList();
    }

    private void play(JsonNode scene) {
        Game game = new Game();
        game.setTurn(Game.Turn.PLAYER1);
        game.setFirstTurn(Game.Turn.PLAYER1);
        game.setTurnCount(1);
        PlayerState me = player(), enemy = player();
        game.setPlayer1State(me);
        game.setPlayer2State(enemy);
        if (scene.has("hero")) me.setHero(Hero.valueOf(scene.get("hero").asText()));
        me.setTalents(strings(scene, "talents"));
        strings(scene, "me").forEach(line -> put(me, line));
        strings(scene, "enemy").forEach(line -> put(enemy, line));
        strings(scene, "hand").forEach(id -> me.getHand().add(CardCatalogService.fresh(id, 1)));
        strings(scene, "deck").forEach(id -> me.getDeck().add(CardCatalogService.fresh(id, 1)));
        strings(scene, "graveyard").forEach(id -> me.getGraveyard().add(CardCatalogService.fresh(id, 1)));

        for (JsonNode move : scene.get("moves")) {
            String what = move.has(1) ? move.get(1).asText() : null;
            String at = move.hasNonNull(2) ? move.get(2).asText() : null;
            Boolean atHero = at == null ? null : at.equals("HERO");
            String target = at == null || atHero ? null : at;
            switch (move.get(0).asText()) {
                case "end" -> MatchRules.endTurn(game, game.getTurn() == Game.Turn.PLAYER1 ? "player1" : "player2");
                case "play" -> {
                    Card card = CardCatalogService.fresh(what, 1);
                    me.setMana(10);
                    me.getHand().add(card);
                    MatchRules.playCard(game, "player1", card.getUniqueId(), target, atHero);
                }
                case "power" -> MatchRules.heroPower(game, "player1", what, target, atHero, null);
                default -> MatchRules.attack(game, "player1", what, target, atHero);
            }
        }

        JsonNode expect = scene.get("expect");
        boolean nameless = scene.has("nameless"); // who comes back from the dead comes back from the catalog
        if (expect.has("me")) assertThat(told(me, nameless)).isEqualTo(strings(expect, "me"));
        if (expect.has("enemy")) assertThat(told(enemy, nameless)).isEqualTo(strings(expect, "enemy"));
        check(expect, "myHp", me.getHp());
        check(expect, "enemyHp", enemy.getHp());
        check(expect, "myArmor", me.getArmor());
        check(expect, "hand", me.getHand().size());
        check(expect, "enemyHand", enemy.getHand().size());
        List<Card> all = new ArrayList<>(MatchRules.field(me));
        all.addAll(MatchRules.field(enemy));
        for (String name : strings(expect, "mute"))
            assertThat(all.stream().filter(c -> nameOf(c).equals(name)).findFirst().orElseThrow().getEffects()).as(name).isEmpty();
    }

    private static void check(JsonNode expect, String field, int got) {
        if (expect.has(field)) assertThat(got).as(field).isEqualTo(expect.get(field).asInt());
    }

    /** "name:lane:attack/defense:EFFECTS", or the id of a card of the catalog. */
    private static void put(PlayerState owner, String line) {
        String[] parts = line.split(":");
        Card card = CardCatalogService.fresh(parts.length == 1 ? line : "p1_t01", 1);
        if (parts.length > 1) {
            String[] body = parts[2].split("/");
            int power = Integer.parseInt(body[0]);
            card.setName(parts[0]);
            card.setUniqueId(parts[0]);
            card.setUnitType(switch (parts[1]) {
                case "melee" -> Card.UnitType.WARRIOR;
                case "cleric" -> Card.UnitType.CLERIC;
                default -> Card.UnitType.ARCHER;
            });
            card.setAttack(parts[1].equals("cleric") ? 0 : power);
            card.setHealValue(parts[1].equals("cleric") ? power : null);
            card.setDefense(Integer.parseInt(body[1]));
            card.setEffects(new ArrayList<>(parts.length > 3 ? Arrays.asList(parts[3].split(",")) : List.of()));
        }
        card.setCanAttack(true);
        MatchRules.laneOf(owner, card).add(card);
    }

    private static List<String> told(PlayerState ps, boolean nameless) {
        return MatchRules.field(ps).stream()
                .map(c -> (nameless ? "" : nameOf(c) + ":") + (MatchRules.heals(c) ? c.getHealValue() : c.getAttack()) + "/" + c.getDefense()).toList();
    }

    /** What was put by name keeps it; what came from the catalog goes by its card. */
    private static String nameOf(Card card) {
        return card.getCardId().equals("p1_t01") ? card.getUniqueId() : card.getCardId();
    }

    private static List<String> strings(JsonNode node, String field) {
        List<String> list = new ArrayList<>();
        if (node.has(field)) node.get(field).forEach(item -> list.add(item.asText()));
        return list;
    }

    private static PlayerState player() {
        PlayerState ps = new PlayerState();
        ps.setHp(30);
        ps.setMana(10);
        ps.setMaxMana(10);
        ps.setArmor(0);
        ps.setUsedHeroPowers(new ArrayList<>());
        ps.setHand(new ArrayList<>());
        ps.setDeck(new ArrayList<>());
        ps.setMeleeField(new ArrayList<>());
        ps.setRangedField(new ArrayList<>());
        ps.setGraveyard(new ArrayList<>());
        ps.setHeroPowers(new ArrayList<>());
        ps.setPassiveSkills(new ArrayList<>());
        ps.setTalents(new ArrayList<>());
        return ps;
    }
}
