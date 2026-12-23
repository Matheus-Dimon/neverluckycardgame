package com.neverlucky.login.service;

import com.neverlucky.login.dto.CardDTO;
import com.neverlucky.login.dto.GameActionDTO;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.dto.PlayerStateDTO;
import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.PlayerState;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.GameRepository;
import com.neverlucky.login.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.UUID;
import java.util.function.BiConsumer;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The rules of an online match, which must be the ones players know from the solo mode. */
@SpringBootTest
class MatchRulesTest {

    // 2/4, 4/4, heals 3 (3 of defense), 4/3 with charge, 5/5 archer with lifesteal, 6/6 with Taunt that deals
    // 2 on dying, and 3/3 that deals 1 on dying
    private static final String TAUNT = "p1_001", ARCHER = "p1_008", CLERIC = "p1_003", WARRIOR = "p1_004",
            VAMPIRIC_ARCHER = "p1_011", IMMUNE = "p1_010", DEATHRATTLE_GUARD = "p1_035", SKELETON = "p2_001";
    /** A deck the setup accepts; tauntDeck then puts the one of these tests in its place. */
    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();

    @Autowired private GameService games;
    @Autowired private CardCatalogService catalog;
    @Autowired private GameRepository gameRepository;
    @Autowired private UserRepository users;
    @Autowired private TransactionTemplate transaction;

    private Long ana, bia, game;

    @BeforeEach
    void matchWithEmptyBoard() {
        ana = user();
        bia = user();
        game = start(List.of("passive_card_draw", "passive_armor_start", "passive_mana_regen"),
                List.of("p1_fireblast", "p1_resurrect", "p1_call"));
        arrange((me, enemy) -> { me.setArmor(0); enemy.setArmor(0); me.setMana(5); });
    }

    // ── combat ──────────────────────────────────────────────────────────────

    @Test
    void onlyMeleeAgainstMeleeIsAnswered() {
        String archer = onMyField(ARCHER), warrior = onMyField(WARRIOR), enemy = onEnemyField(WARRIOR); // 4/3

        attack(archer, enemy);      // 4 damage kills it, from afar
        assertThat(unit(me(), archer).getDefense()).isEqualTo(4);

        String strong = onEnemyField("p1_006"); // 4/6
        GameDTO after = attack(warrior, strong);
        assertThat(after.getPlayer1State().getMeleeField()).as("3 of defense against 4 of attack").isEmpty();
        assertThat(unit(after.getPlayer2State(), strong).getDefense()).isEqualTo(2);
    }

    @Test
    void theAnswerComesEvenWhenTheTargetDies() {
        String mine = onMyField("p1_016"), enemy = onEnemyField(WARRIOR); // 7/7 against 4/3

        assertThat(unit(attack(mine, enemy).getPlayer1State(), mine).getDefense()).isEqualTo(3);
    }

    @Test
    void deathrattleHitsTheEnemyOfTheDeadUnit() {
        String attacker = onMyField("p1_011"), dying = onEnemyField(DEATHRATTLE_GUARD), bystander = onEnemyField(WARRIOR);
        arrange((me, enemy) -> enemy.getMeleeField().stream().filter(c -> c.getUniqueId().equals(dying)).forEach(c -> c.setDefense(5)));

        GameDTO after = attack(attacker, dying); // 5 damage, 5 of defense
        assertThat(unit(after.getPlayer1State(), attacker).getDefense()).isEqualTo(5 - 2);
        assertThat(unit(after.getPlayer2State(), bystander).getDefense()).isEqualTo(3);
    }

    @Test
    void deathrattleHitsTheHeroWhenThereAreNoUnits() {
        arrange((me, enemy) -> enemy.getMeleeField().add(card(SKELETON))); // 3 of defense

        GameDTO after = fireblast(enemyUnits().get(0).getUniqueId());
        assertThat(after.getPlayer1State().getHp()).isEqualTo(29);
        assertThat(after.getPlayer2State().getHp()).isEqualTo(30);
    }

    @Test
    void whoCanBeAttacked() {
        String warrior = onMyField(WARRIOR), archer = onMyField(ARCHER);
        String melee = onEnemyField(WARRIOR), ranged = onEnemyField(ARCHER);

        assertRefused(() -> attack(warrior, ranged), "melee unit first");
        assertRefused(() -> attackHero(warrior), "melee unit first");
        assertThat(attackHero(archer).getPlayer2State().getHp()).isEqualTo(26);

        // No cleric has Taunt since 18 December 2026: the taunt is a 2/7 melee guard
        String taunt = onEnemyField("p1_051");
        assertRefused(() -> attack(warrior, melee), "taunted unit first");
        assertThat(unit(attack(warrior, taunt).getPlayer2State(), taunt).getDefense()).isEqualTo(7 - 4);
        assertRefused(() -> attack(warrior, taunt), "cannot attack");
    }

    @Test
    void immunityLastsThroughTheOpponentsTurnForBothPlayers() {
        for (String owner : List.of("player1", "player2")) {
            String opponent = other(owner);
            String attacker = add(opponent, ARCHER);
            if ("player2".equals(owner)) { end("player1"); }
            arrange((p1, p2) -> {
                PlayerState ps = "player1".equals(owner) ? p1 : p2;
                ps.setMana(10);
                ps.getHand().add(card(IMMUNE));
            });
            String immune = last(state(owner).getHand()).getUniqueId();
            games.playCard(game, immune, owner, null, null, viewer(owner));
            end(owner);
            assertRefused(() -> games.attack(game, attacker, immune, false, opponent, viewer(opponent)), "immune");
            end(opponent);
            end(owner);
            assertThat(unit(state(games.attack(game, attacker, immune, false, opponent, viewer(opponent)), owner), immune)
                    .getDefense()).as(owner).isEqualTo(2);
            end(opponent);
            arrange((p1, p2) -> List.of(p1, p2).forEach(ps -> { ps.getMeleeField().clear(); ps.getRangedField().clear(); }));
        }
    }

    @Test
    void clericsHealInsteadOfAttacking() {
        String cleric = onMyField(CLERIC), warrior = onMyField(WARRIOR), enemy = onEnemyField(WARRIOR);

        assertThatThrownBy(() -> attack(cleric, enemy)).isInstanceOf(IllegalArgumentException.class);
        GameDTO after = attack(cleric, warrior);
        assertThat(unit(after.getPlayer1State(), warrior).getDefense()).isEqualTo(6);
        assertThat(after.getLastAction().type()).isEqualTo(GameActionDTO.Type.HEAL);
        assertRefused(() -> attackHero(cleric), "cannot attack");
        assertThat(attackHero(onMyField(CLERIC)).getPlayer1State().getHp()).isEqualTo(33);
    }

    @Test
    void lifestealNeverTakesHealthAway() {
        arrange((me, enemy) -> me.setHp(50));
        assertThat(attackHero(onMyField(VAMPIRIC_ARCHER)).getPlayer1State().getHp()).isEqualTo(50);
        arrange((me, enemy) -> me.setHp(20));
        assertThat(attackHero(onMyField(VAMPIRIC_ARCHER)).getPlayer1State().getHp()).isEqualTo(25);
    }

    // ── cards and hero powers ───────────────────────────────────────────────

    @Test
    void heroPowersCostMana() {
        arrange((me, enemy) -> me.setMana(2));
        assertThat(fireblastHero().getPlayer1State().getMana()).isZero();
        assertRefused(() -> games.useHeroPower(game, "player1", "p1_resurrect", null, null, null, ana), "Not enough mana");
        assertThat(games.getGame(game).getPlayer1State().getUsedHeroPowers()).containsExactly("p1_fireblast");
    }

    @Test
    void cheaperHeroPowersPassiveIsApplied() {
        game = start(List.of("passive_hero_power_cheap", "passive_hp_boost", "passive_atk_boost"),
                List.of("p1_fireblast", "p1_draw", "p1_call"));
        arrange((me, enemy) -> me.setMana(2));

        assertThat(fireblastHero().getPlayer1State().getMana()).isEqualTo(1);
        assertThat(games.useHeroPower(game, "player1", "p1_draw", null, null, null, ana).getPlayer1State().getMana()).as("draw costs 1, so it is free").isEqualTo(1);
    }

    @Test
    void powerThatNeedsATargetIsNotWastedWithoutOne() {
        assertThatThrownBy(() -> fireblast(null)).isInstanceOf(IllegalArgumentException.class);
        assertThat(games.getGame(game).getPlayer1State().getUsedHeroPowers()).isEmpty();
        assertThat(games.getGame(game).getPlayer1State().getMana()).isEqualTo(5);
    }

    @Test
    void resurrectionBringsBackToTheFieldTheLastDeadUnitWhole() {
        // Dies in the opposite order of the ids, which is the order H2 would return by itself
        String second = onEnemyField("p1_011"), first = onEnemyField("p1_004"); // 5/5 and 4/3
        String a = onMyField(ARCHER), b = onMyField("p1_011");
        attack(a, first);
        attack(b, second);
        end("player1");
        arrange((p1, p2) -> p2.setMana(5));

        GameDTO after = games.useHeroPower(game, "player2", "p1_resurrect", null, null, null, bia);
        CardDTO revived = last(after.getPlayer2State().getRangedField());
        assertThat(revived.getCardId()).isEqualTo("p1_011");
        assertThat(revived.getDefense()).isEqualTo(card("p1_011").getDefense());
        assertThat(revived.getCanAttack()).isFalse();
        assertThat(after.getPlayer2State().getGraveyardSize()).as("only the first to die is left").isEqualTo(1);
    }

    @Test
    void resurrectionWithNobodyDeadIsRefusedAndCostsNothing() {
        end("player1");
        arrange((p1, p2) -> p2.setMana(5));
        assertRefused(() -> games.useHeroPower(game, "player2", "p1_resurrect", null, null, null, bia), "No unit to bring back");
        assertThat(games.getGame(game).getPlayer2State().getMana()).isEqualTo(5);
    }

    @Test
    void cardsStayWhereTheyWerePlaced() {
        arrange((me, enemy) -> { me.setMana(10); me.getHand().clear();
            me.getHand().addAll(List.of(card("p1_001"), card("p1_004"), card("p1_006"))); });
        List<String> hand = me().getHand().stream().map(CardDTO::getUniqueId).toList();
        for (int i : new int[] {2, 0, 1}) games.playCard(game, hand.get(i), "player1", null, null, ana);

        assertThat(me().getMeleeField()).extracting(CardDTO::getUniqueId)
                .containsExactly(hand.get(2), hand.get(0), hand.get(1));
    }

    @Test
    void battlecryHealsTheChosenTarget() {
        arrange((me, enemy) -> me.getHand().add(card(CLERIC)));
        String cleric = last(me().getHand()).getUniqueId();

        assertThat(games.playCard(game, cleric, "player1", null, true, ana).getPlayer1State().getHp()).isEqualTo(32); // the battlecry heals 2
    }

    // ── turns and end of the match ──────────────────────────────────────────

    @Test
    void onlyTheCurrentPlayerMoves() {
        end("player1");
        assertRefused(() -> games.endTurn(game, "player1", ana), "Not your turn"); // a double click
        assertThat(games.getGame(game).getTurn()).isEqualTo(Game.Turn.PLAYER2);
    }

    @Test
    void nothingHappensAfterTheMatchIsWon() {
        arrange((me, enemy) -> enemy.setHp(3));
        String archer = onMyField(ARCHER);

        GameDTO won = attackHero(archer);
        assertThat(won.getGameOver()).isTrue();
        assertThat(won.getWinner()).isEqualTo("player1");
        assertThat(won.getPlayer2State().getHp()).isZero();
        assertRefused(() -> end("player1"), "not in progress");
        assertRefused(() -> games.surrender(game, "player1", ana), "not in progress");
        assertThat(games.getGame(game).getWinner()).isEqualTo("player1");
    }

    @Test
    void surrenderingIsPossibleInTheOpponentsTurn() {
        GameDTO after = games.surrender(game, "player2", bia);
        assertThat(after.getGameOver()).isTrue();
        assertThat(after.getWinner()).isEqualTo("player1");
        assertThat(games.getActiveGamesForUser(ana)).isEmpty();
    }

    @Test
    void everyMoveHasAHigherRevisionAndSaysWhatHappened() {
        int before = games.getGame(game).getRevision();
        GameDTO after = attackHero(onMyField(ARCHER));
        assertThat(after.getRevision()).isGreaterThan(before);
        assertThat(after.getLastAction().player()).isEqualTo("player1");
        assertThat(after.getLastAction().amount()).isEqualTo(4);
        assertThat(end("player1").getRevision()).isGreaterThan(after.getRevision());
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    private Long start(List<String> passives, List<String> powers) {
        Long id = games.createQueueGame(ana, bia).getId();
        for (String p : List.of("player1", "player2")) games.selectPassiveSkills(id, p, passives, ana);
        for (String p : List.of("player1", "player2")) {
            games.selectDeck(id, p, DECK, ana);
            tauntDeck(id, p);
        }
        for (String p : List.of("player1", "player2")) games.selectHeroPowers(id, p, powers, ana);
        games.chooseTurn(id, "player1", true, ana);
        games.chooseTurn(id, "player2", false, ana);
        return id;
    }

    /**
     * Every card of the deck the same Taunt, as these tests always had it. No player can build that
     * deck any more (3 copies at most, PresetService), so it goes straight into the stored match.
     */
    private void tauntDeck(Long id, String player) {
        transaction.executeWithoutResult(tx -> {
            Game stored = gameRepository.findByIdForUpdate(id).orElseThrow();
            PlayerState ps = "player1".equals(player) ? stored.getPlayer1State() : stored.getPlayer2State();
            ps.getDeck().clear();
            for (int i = 0; i < 15; i++) ps.getDeck().add(catalog.buildCard(TAUNT, stored.getTurnCount()));
        });
    }

    /** Changes the stored match directly: player 1 is "me". */
    private void arrange(BiConsumer<PlayerState, PlayerState> change) {
        transaction.executeWithoutResult(tx -> {
            Game stored = gameRepository.findByIdForUpdate(game).orElseThrow();
            change.accept(stored.getPlayer1State(), stored.getPlayer2State());
        });
    }

    private Card card(String cardId) {
        Card card = catalog.buildCard(cardId, 1);
        card.setCanAttack(true);
        card.setZoneOrder(1_000);
        return card;
    }

    private String add(String player, String cardId) {
        Card card = card(cardId);
        arrange((p1, p2) -> {
            PlayerState ps = "player1".equals(player) ? p1 : p2;
            (card.getLane() == Card.Lane.MELEE ? ps.getMeleeField() : ps.getRangedField()).add(card);
        });
        return card.getUniqueId();
    }

    private String onMyField(String cardId)    { return add("player1", cardId); }
    private String onEnemyField(String cardId) { return add("player2", cardId); }

    private GameDTO attack(String attacker, String target) { return games.attack(game, attacker, target, false, "player1", ana); }
    private GameDTO attackHero(String attacker) { return games.attack(game, attacker, null, true, "player1", ana); }
    private GameDTO fireblast(String target) { return games.useHeroPower(game, "player1", "p1_fireblast", target, false, null, ana); }
    private GameDTO fireblastHero() { return games.useHeroPower(game, "player1", "p1_fireblast", null, true, null, ana); }
    private GameDTO end(String player) { return games.endTurn(game, player, viewer(player)); }

    private PlayerStateDTO me() { return state("player1"); }
    private PlayerStateDTO state(String player) { return state(games.getGame(game), player); }
    private PlayerStateDTO state(GameDTO dto, String player) {
        return "player1".equals(player) ? dto.getPlayer1State() : dto.getPlayer2State();
    }
    private List<CardDTO> enemyUnits() { return state("player2").getMeleeField(); }

    private CardDTO unit(PlayerStateDTO ps, String id) {
        return Stream.concat(ps.getMeleeField().stream(), ps.getRangedField().stream())
                .filter(c -> c.getUniqueId().equals(id)).findFirst().orElseThrow();
    }

    private <T> T last(List<T> list) { return list.get(list.size() - 1); }
    private String other(String player) { return "player1".equals(player) ? "player2" : "player1"; }
    private Long viewer(String player) { return "player1".equals(player) ? ana : bia; }

    private void assertRefused(Runnable move, String reason) {
        assertThatThrownBy(move::run).isInstanceOf(IllegalStateException.class).hasMessageContaining(reason);
    }

    private Long user() {
        User user = new User();
        user.setUsername("match_" + UUID.randomUUID());
        user.setPassword("unused");
        return users.save(user).getId();
    }
}
