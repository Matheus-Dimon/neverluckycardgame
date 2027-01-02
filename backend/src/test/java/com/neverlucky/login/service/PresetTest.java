package com.neverlucky.login.service;

import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.dto.CardDTO;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.dto.PresetDTO;
import com.neverlucky.login.dto.PresetRequest;
import com.neverlucky.login.model.CosmeticTrial;
import com.neverlucky.login.model.Game.GamePhase;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.CosmeticTrialRepository;
import com.neverlucky.login.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class PresetTest {

    private static final List<String> PASSIVES = List.of("passive_hp_hero", "passive_atk_boost", "passive_hp_boost");
    private static final List<String> POWERS   = List.of("p1_draw", "p1_armor", "p1_call");
    /** Highest id first: an order the database would never produce by accident. */
    private static final List<String> DECK     =
            IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", 31 - i)).toList();

    @Autowired private PresetService presets;
    @Autowired private TalentService heroTrees;
    @Autowired private GameService games;
    @Autowired private UserRepository users;
    @Autowired private CosmeticService cosmetics;
    @Autowired private CosmeticTrialRepository trials;

    private Long ana, bia;

    @BeforeEach
    void players() {
        ana = user();
        bia = user();
    }

    // ── Saving ───────────────────────────────────────────────────────────────

    @Test
    void keepsTheChosenOrderAndBelongsToOneAccountOnly() {
        presets.save(ana, 2, request("Controle", DECK));

        assertThat(presets.list(ana)).containsExactly(new PresetDTO(2, "Controle", Hero.ARCHER, PASSIVES, DECK, POWERS, List.of(), null));
        assertThat(presets.list(bia)).isEmpty();
        assertThatThrownBy(() -> presets.get(bia, 2)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void savingIntoATakenSlotReplacesIt() {
        presets.save(ana, 1, request("Velho", DECK));
        presets.save(ana, 1, request("Novo", DECK));

        assertThat(presets.list(ana)).extracting(PresetDTO::name).containsExactly("Novo");
    }

    @Test
    void thereAreOnlyThreeSlots() {
        for (int slot = 1; slot <= 3; slot++) presets.save(ana, slot, request("P" + slot, DECK));

        for (int slot : new int[]{0, 4})
            assertThatThrownBy(() -> presets.save(ana, slot, request("X", DECK)))
                    .isInstanceOf(IllegalArgumentException.class);
        assertThat(presets.list(ana)).hasSize(3);
    }

    @Test
    void theShopSellsThreeAndSixSlotsMoreThatAddUp() {
        CosmeticService.Cause bought = new CosmeticService.Cause(CosmeticService.Source.PURCHASE, null, null, "test");
        assertThat(presets.slots(ana)).isEqualTo(3);

        cosmetics.grant(ana, "slots_deck_3", bought);
        assertThat(presets.slots(ana)).isEqualTo(6);
        presets.save(ana, 6, request("Sexto", DECK));
        assertThatThrownBy(() -> presets.save(ana, 7, request("X", DECK))).isInstanceOf(IllegalArgumentException.class);

        cosmetics.grant(ana, "slots_deck_6", bought);
        assertThat(presets.slots(ana)).isEqualTo(12);
        presets.save(ana, 12, request("Décimo segundo", DECK));
        assertThatThrownBy(() -> presets.save(ana, 13, request("X", DECK))).isInstanceOf(IllegalArgumentException.class);
        assertThat(presets.slots(bia)).isEqualTo(3);

        // A refund takes the places back; what was saved there stays, to be loaded or deleted
        cosmetics.revoke(ana, "slots_deck_6", bought);
        assertThat(presets.slots(ana)).isEqualTo(6);
        assertThat(presets.list(ana)).extracting(PresetDTO::slot).contains(12);
        assertThatThrownBy(() -> presets.save(ana, 12, request("X", DECK))).isInstanceOf(IllegalArgumentException.class);
    }

    /** Looks are chosen only in the editing of a deck, so what is lent for a day has to fit there too. */
    @Test
    void aSkinLentForADayIsKeptWithTheDeckAndWornUntilItsDayEnds() {
        CosmeticTrial lent = new CosmeticTrial();
        lent.setUserId(ana);
        lent.setItemId("skin_guerreiro_inverno");
        lent.setToken(UUID.randomUUID().toString());
        lent.setVia(CosmeticTrial.Via.AD);
        lent.setStatus(CosmeticTrial.Status.GRANTED);
        lent.setDay(LocalDate.now());
        lent.setCreatedAt(Instant.now());
        lent.setExpiresAt(Instant.now().plus(1, ChronoUnit.DAYS));
        lent = trials.save(lent);
        List<String> look = List.of("HERO_SKIN:WARRIOR=skin_guerreiro_inverno");
        assertThat(presets.save(ana, 1, new PresetRequest("Dia", Hero.WARRIOR, PASSIVES, DECK, POWERS, null, look)).looks()).containsExactlyElementsOf(look);
        assertThat(presets.wear(ana, 1)).containsEntry("HERO_SKIN:WARRIOR", "skin_guerreiro_inverno");
        lent.setExpiresAt(Instant.now().minusSeconds(1));
        trials.save(lent);
        assertThat(presets.wear(ana, 1)).doesNotContainKey("HERO_SKIN:WARRIOR");
        assertThat(presets.save(ana, 1, new PresetRequest("Dia", Hero.WARRIOR, PASSIVES, DECK, POWERS, null, look)).looks()).isNullOrEmpty();
    }

    @Test
    void aDeckKeepsTheLookItWasSavedWithAndPutsItOnWhenPlayed() {
        CosmeticService.Cause gift = new CosmeticService.Cause(CosmeticService.Source.GRANT, null, null, "test");
        cosmetics.grant(ana, "skin_arqueiro_ouro", gift);
        cosmetics.grant(ana, "frame_solar", gift);
        cosmetics.grant(ana, "board_cripta", gift);
        cosmetics.grant(ana, "weapon_arqueiro_chifre", gift);
        List<String> look = List.of("HERO_SKIN:ARCHER=skin_arqueiro_ouro", "HERO_WEAPON:ARCHER=weapon_arqueiro_chifre", "CARD_FRAME=frame_solar",
                "BOARD=board_solar",                       // not hers: left out
                "HERO_SKIN:MAGE=skin_mago_sombra",         // another hero's place: left out
                "CARD_FRAME=frame_bronze");                // the place is already taken
        PresetDTO saved = presets.save(ana, 1, new PresetRequest("Ouro", Hero.ARCHER, PASSIVES, DECK, POWERS, null, look));
        assertThat(saved.looks()).containsExactly("HERO_SKIN:ARCHER=skin_arqueiro_ouro", "HERO_WEAPON:ARCHER=weapon_arqueiro_chifre", "CARD_FRAME=frame_solar");

        // Saving again without a look keeps the one it had
        assertThat(presets.save(ana, 1, request("Ouro", DECK)).looks()).hasSize(3);

        cosmetics.equip(ana, "board_cripta");
        assertThat(presets.wear(ana, 1)).containsEntry("HERO_SKIN:ARCHER", "skin_arqueiro_ouro").containsEntry("HERO_WEAPON:ARCHER", "weapon_arqueiro_chifre")
                .containsEntry("CARD_FRAME", "frame_solar").doesNotContainKey("BOARD");

        // A look saved before the giant weapons says nothing of them: the one worn stays. Chosen plain, it comes off
        presets.save(ana, 1, new PresetRequest("Antigo", Hero.ARCHER, PASSIVES, DECK, POWERS, null, List.of("CARD_FRAME=frame_solar")));
        assertThat(presets.wear(ana, 1)).containsEntry("HERO_WEAPON:ARCHER", "weapon_arqueiro_chifre").doesNotContainKey("HERO_SKIN:ARCHER");
        assertThat(presets.save(ana, 1, new PresetRequest("Simples", Hero.ARCHER, PASSIVES, DECK, POWERS, null,
                List.of("HERO_WEAPON:ARCHER=", "HERO_SKIN:ARCHER=", "CARD_FRAME=frame_solar"))).looks())
                .containsExactly("HERO_WEAPON:ARCHER=", "CARD_FRAME=frame_solar");
        assertThat(presets.wear(ana, 1)).doesNotContainKey("HERO_WEAPON:ARCHER").containsEntry("CARD_FRAME", "frame_solar");

        // A deck with no look changes nothing
        presets.save(ana, 2, request("Sem visual", DECK));
        cosmetics.equip(ana, "board_cripta");
        assertThat(presets.wear(ana, 2)).containsEntry("BOARD", "board_cripta").containsEntry("CARD_FRAME", "frame_solar");
        assertThatThrownBy(() -> presets.wear(bia, 1)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void deletingFreesTheSlotOfThatAccountOnly() {
        presets.save(ana, 1, request("Da Ana", DECK));
        presets.save(bia, 1, request("Da Bia", DECK));
        presets.delete(ana, 1);

        assertThat(presets.list(ana)).isEmpty();
        assertThat(presets.list(bia)).hasSize(1);
    }

    /** The thirty of 1 January 2027, of both sides, go in the players' decks. */
    @Test
    void theSharedCardsGoInADeck() {
        for (String side : List.of("p1", "p2")) {
            List<String> shared = IntStream.rangeClosed(68, side.equals("p1") ? 83 : 82).mapToObj(i -> String.format("%s_%03d", side, i)).toList();
            presets.save(ana, 1, request("Da Ana", shared));
            assertThat(presets.list(ana).get(0).deckCards()).isEqualTo(shared);
        }
    }

    @Test
    void refusesASetupThatCouldNotBePlayed() {
        refused(PASSIVES, DECK.subList(0, 14), POWERS);
        refused(PASSIVES, Collections.nCopies(15, "p1_001"), POWERS);
        refused(PASSIVES, replaced(DECK, "p1_999"), POWERS);
        refused(PASSIVES, replaced(DECK, "p2_001"), POWERS);
        refused(PASSIVES, replaced(DECK, null), POWERS);
        refused(PASSIVES.subList(0, 2), DECK, POWERS);
        refused(List.of("passive_hp_hero", "passive_hp_hero", "passive_hp_boost"), DECK, POWERS);
        refused(PASSIVES, DECK, List.of("p1_draw", "p1_draw", "p1_armor"));
        refused(PASSIVES, DECK, List.of("p1_draw", "p1_armor", "unknown"));
        // From 15 to 20 cards: 21 is one too many
        List<String> big = IntStream.rangeClosed(1, 21).mapToObj(i -> String.format("p1_%03d", 41 - i)).toList();
        refused(PASSIVES, big, POWERS);
        assertThat(presets.list(ana)).isEmpty();
    }

    @Test
    void aDeckCanHaveUpToTwentyCardsTheNewOnesIncluded() {
        List<String> twenty = IntStream.rangeClosed(1, 20).mapToObj(i -> String.format("p1_%03d", 41 - i)).toList();
        presets.save(ana, 1, request("Vinte", twenty));
        assertThat(presets.get(ana, 1).deckCards()).hasSize(20).contains("p1_040", "p1_031");
    }

    // ── Talents ──────────────────────────────────────────────────────────────

    @Test
    void twoDecksOfTheSameHeroHaveEachItsOwnTree() {
        List<String> whole = TalentTree.defaultBuild(Hero.ARCHER, 0);
        presets.save(ana, 1, withTalents(Hero.ARCHER, whole));
        presets.save(ana, 2, withTalents(Hero.ARCHER, List.of("a_u1a:1")));
        assertThat(presets.list(ana)).extracting(PresetDTO::talents).containsExactly(whole, List.of("a_u1a:1"));

        presets.save(ana, 2, withTalents(Hero.ARCHER, List.of()));
        assertThat(presets.list(ana)).extracting(PresetDTO::talents).containsExactly(whole, List.of());
    }

    @Test
    void aTreeThatBreaksTheRulesIsRefusedAndTheDeckStaysAsItWas() {
        presets.save(ana, 1, withTalents(Hero.WARRIOR, List.of("w_u1a:1")));
        for (List<String> bad : List.of(List.of("w_u5a:1"), List.of("m_d1a:1"), List.of("w_u1a:9"), List.of("lixo")))
            assertThatThrownBy(() -> presets.save(ana, 1, withTalents(Hero.WARRIOR, bad))).isInstanceOf(IllegalArgumentException.class);
        assertThat(presets.get(ana, 1).talents()).containsExactly("w_u1a:1");
    }

    /** The game from before each deck had its own tree says nothing of it when it saves. */
    @Test
    void aDeckSavedWithNoWordOfTalentsKeepsItsTreeOrTakesTheOneOfItsHero() {
        presets.save(ana, 1, withTalents(Hero.ARCHER, List.of("a_u1a:1")));
        presets.save(ana, 1, request("De novo", DECK));
        assertThat(presets.get(ana, 1).talents()).containsExactly("a_u1a:1");

        heroTrees.save(ana, Hero.MAGE, List.of("m_d1a:1"));
        presets.save(ana, 1, withTalents(Hero.MAGE, null));
        assertThat(presets.get(ana, 1).talents()).containsExactly("m_d1a:1");
        presets.save(ana, 2, withTalents(Hero.MAGE, null));
        assertThat(presets.get(ana, 2).talents()).containsExactly("m_d1a:1");
    }

    @Test
    void aMatchIsPlayedWithTheTreeOfTheDeck() {
        presets.save(ana, 1, withTalents(Hero.ARCHER, List.of("a_u1a:1")));
        presets.save(ana, 2, withTalents(Hero.ARCHER, List.of("a_d1a:1")));
        Long game = games.createQueueGame(ana, bia).getId();
        assertThat(games.usePreset(game, "player1", 2, null, ana).getPlayer1State().getTalents()).containsExactly("a_d1a:1");
    }

    // ── Entering a game ──────────────────────────────────────────────────────

    @Test
    void twoPresetsOnlyLeaveTheTurnToChoose() {
        Long game = games.createQueueGame(ana, bia).getId();
        presets.save(ana, 1, request("A", DECK));
        presets.save(bia, 3, request("B", DECK));

        GameDTO waiting = games.usePreset(game, "player1", 1, null, ana);
        assertThat(waiting.getGamePhase()).isEqualTo(GamePhase.PASSIVE_SKILLS);
        assertThat(waiting.getPlayer1HeroPowersComplete()).isTrue();

        assertThat(games.usePreset(game, "player2", 3, null, bia).getGamePhase()).isEqualTo(GamePhase.TURN_CHOICE);
        assertThat(games.chooseTurn(game, "player2", false, bia).getGamePhase()).isEqualTo(GamePhase.TURN_CHOICE);
        GameDTO view = games.chooseTurn(game, "player1", true, ana);
        assertThat(view.getGamePhase()).isEqualTo(GamePhase.PLAYING);
        assertThat(view.getPlayer1State().getHeroPowers()).containsExactlyInAnyOrderElementsOf(POWERS);
        assertThat(view.getPlayer1State().getHp()).isEqualTo(52);
        assertThat(drawnCards(game)).isEqualTo(DECK);

        // The owner knows what comes next, in order; nothing tells it to the opponent
        int left = view.getPlayer1State().getDeckSize();
        assertThat(left).isPositive();
        assertThat(view.getPlayer1State().getNextDraws()).isEqualTo(DECK.subList(DECK.size() - left, DECK.size()));
        assertThat(view.getPlayer2State().getNextDraws()).isNull();
        assertThat(games.getGameForPlayer(game, bia).getPlayer1State().getNextDraws()).isNull();
        assertThat(games.getGame(game).getPlayer1State().getNextDraws()).isNull();
    }

    @Test
    void presetAgainstAPlayerChoosingStepByStep() {
        Long game = games.createQueueGame(ana, bia).getId();
        presets.save(bia, 1, request("B", DECK));

        games.selectPassiveSkills(game, "player1", PASSIVES, ana);
        assertThat(games.usePreset(game, "player2", 1, null, bia).getGamePhase()).isEqualTo(GamePhase.SETUP);
        assertThat(games.selectDeck(game, "player1", DECK, ana).getGamePhase()).isEqualTo(GamePhase.HERO_POWER_OPTIONS);
        assertThat(games.selectHeroPowers(game, "player1", POWERS, ana).getGamePhase()).isEqualTo(GamePhase.TURN_CHOICE);
    }

    @Test
    void confirmingAgainAfterTheStartChangesNothing() {
        twoPresetsOnlyLeaveTheTurnToChoose();
        Long game = games.getActiveGamesForUser(ana).get(0).getId();
        int hand = games.getGameForPlayer(game, ana).getPlayer1State().getHand().size();

        assertThatThrownBy(() -> games.selectHeroPowers(game, "player1", POWERS, ana)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> games.usePreset(game, "player1", 1, null, ana)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> games.chooseTurn(game, "player1", false, ana)).isInstanceOf(IllegalStateException.class);
        assertThat(games.getGameForPlayer(game, ana).getPlayer1State().getHand()).hasSize(hand);
    }

    /** Both confirmations used to miss each other, leaving the two players waiting forever. */
    @Test
    void simultaneousConfirmationsAreNotLost() {
        for (int round = 0; round < 15; round++) {
            Long game = games.createQueueGame(ana, bia).getId();
            together(() -> games.selectPassiveSkills(game, "player1", PASSIVES, ana),
                     () -> games.selectPassiveSkills(game, "player2", PASSIVES, bia));
            assertThat(games.getGame(game).getGamePhase()).isEqualTo(GamePhase.SETUP);
            together(() -> games.selectDeck(game, "player1", DECK, ana),
                     () -> games.selectDeck(game, "player2", DECK, bia));
            assertThat(games.getGame(game).getGamePhase()).isEqualTo(GamePhase.HERO_POWER_OPTIONS);
            together(() -> games.selectHeroPowers(game, "player1", POWERS, ana),
                     () -> games.selectHeroPowers(game, "player2", POWERS, bia));
            assertThat(games.getGame(game).getGamePhase()).isEqualTo(GamePhase.TURN_CHOICE);
            together(() -> games.chooseTurn(game, "player1", true, ana),
                     () -> games.chooseTurn(game, "player2", true, bia));
            assertThat(games.getGame(game).getGamePhase()).isEqualTo(GamePhase.PLAYING);
        }
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private void together(Runnable first, Runnable second) {
        CompletableFuture.allOf(CompletableFuture.runAsync(first), CompletableFuture.runAsync(second)).join();
    }

    /** Cards of player 1 in the order they reach the hand. */
    private List<String> drawnCards(Long game) {
        List<String> drawn = new ArrayList<>(hand(games.getGameForPlayer(game, ana)));
        drawn.sort(Collections.reverseOrder()); // the opening hand comes as a set; DECK is in this order
        while (drawn.size() < DECK.size()) {
            games.endTurn(game, "player1", ana);
            List<String> fresh = new ArrayList<>(hand(games.endTurn(game, "player2", ana)));
            fresh.removeAll(drawn);
            drawn.addAll(fresh);
        }
        return drawn;
    }

    private List<String> hand(GameDTO game) {
        return game.getPlayer1State().getHand().stream().map(CardDTO::getCardId).toList();
    }

    private void refused(List<String> passives, List<String> deck, List<String> powers) {
        assertThatThrownBy(() -> presets.save(ana, 1, new PresetRequest("X", Hero.MAGE, passives, deck, powers)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private List<String> replaced(List<String> deck, String card) {
        List<String> copy = new ArrayList<>(deck);
        copy.set(7, card);
        return copy;
    }

    private PresetRequest withTalents(Hero hero, List<String> talents) {
        return new PresetRequest("Talentos", hero, PASSIVES, DECK, POWERS, talents, null);
    }

    private PresetRequest request(String name, List<String> deck) {
        return new PresetRequest(name, Hero.ARCHER, PASSIVES, deck, POWERS);
    }

    private Long user() {
        User user = new User();
        user.setUsername("preset_" + UUID.randomUUID());
        user.setPassword("unused");
        return users.save(user).getId();
    }
}
