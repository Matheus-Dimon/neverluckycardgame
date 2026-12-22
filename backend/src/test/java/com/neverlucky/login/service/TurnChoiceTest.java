package com.neverlucky.login.service;

import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.model.Game.GamePhase;
import com.neverlucky.login.model.Game.Turn;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Who plays first: what each player asked for, or dice when both want the same. */
@SpringBootTest
class TurnChoiceTest {

    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();

    @Autowired private GameService games;
    @Autowired private UserRepository users;

    private Long ana, bia, game;

    @BeforeEach
    void setupDone() {
        ana = user();
        bia = user();
        game = readyToChoose();
    }

    @Test
    void theMatchWaitsForBothChoices() {
        assertThat(state().getGamePhase()).isEqualTo(GamePhase.TURN_CHOICE);
        assertThatThrownBy(() -> games.endTurn(game, "player1", ana)).isInstanceOf(IllegalStateException.class);

        GameDTO waiting = games.chooseTurn(game, "player1", true, ana);
        assertThat(waiting.getGamePhase()).isEqualTo(GamePhase.TURN_CHOICE);
        assertThat(waiting.getPlayer1State().getHand()).isEmpty();
        assertThat(waiting.getPlayer1State().getWantsFirst()).isTrue();
        assertThat(games.getGameForPlayer(game, bia).getPlayer1State().getWantsFirst()).as("hidden from the opponent").isNull();
    }

    @Test
    void differentWishesNeedNoDice() {
        GameDTO view = choose(false, true);

        assertThat(view.getGamePhase()).isEqualTo(GamePhase.PLAYING);
        assertThat(view.getTurn()).isEqualTo(Turn.PLAYER2);
        assertThat(view.getFirstTurn()).isEqualTo(Turn.PLAYER2);
        assertThat(view.getPlayer1State().getDiceRoll()).isNull();
        assertThat(view.getPlayer2State().getDiceRoll()).isNull();
        assertThat(view.getPlayer1State().getHand()).as("one more card for going second").hasSize(5);
        assertThat(view.getPlayer2State().getHandSize()).isEqualTo(4);
    }

    @Test
    void sameWishIsDecidedByTheHigherDie() {
        for (boolean wish : new boolean[]{true, false}) {
            Set<Turn> starters = EnumSet.noneOf(Turn.class);
            for (int i = 0; i < 40; i++) {
                game = readyToChoose();
                GameDTO view = choose(wish, wish);
                int mine = view.getPlayer1State().getDiceRoll(), theirs = view.getPlayer2State().getDiceRoll();
                assertThat(List.of(mine, theirs)).allMatch(die -> die >= 1 && die <= 6).doesNotHaveDuplicates();

                assertThat(view.getFirstTurn() == Turn.PLAYER1).as("the winner gets the wish").isEqualTo((mine > theirs) == wish);
                assertThat(view.getTurn()).isEqualTo(view.getFirstTurn());
                assertThat(games.getGameForPlayer(game, bia).getPlayer1State().getDiceRoll()).isEqualTo(mine);
                starters.add(view.getFirstTurn());
            }
            assertThat(starters).as("either can win").hasSize(2);
        }
    }

    @Test
    void aRoundEndsWhenTheTurnIsBackToWhoStarted() {
        choose(false, true);

        assertThat(games.endTurn(game, "player2", bia).getTurnCount()).isEqualTo(1);
        assertThat(games.endTurn(game, "player1", ana).getTurnCount()).isEqualTo(2);
        assertThat(games.endTurn(game, "player2", bia).getTurnCount()).isEqualTo(2);
    }

    @Test
    void leavingIsPossibleBeforeTheMatchStarts() {
        GameDTO view = games.surrender(game, "player1", ana);

        assertThat(view.getWinner()).isEqualTo("player2");
        assertThatThrownBy(() -> games.chooseTurn(game, "player2", true, bia)).isInstanceOf(IllegalStateException.class);
    }

    /** Ana is player 1 and the viewer. */
    private GameDTO choose(boolean anaFirst, boolean biaFirst) {
        games.chooseTurn(game, "player2", biaFirst, bia);
        return games.chooseTurn(game, "player1", anaFirst, ana);
    }

    private GameDTO state() { return games.getGameForPlayer(game, ana); }

    private Long readyToChoose() {
        Long id = games.createQueueGame(ana, bia).getId();
        for (String p : List.of("player1", "player2")) {
            games.selectPassiveSkills(id, p, List.of("passive_hp_boost", "passive_atk_boost", "passive_hp_hero"), ana);
            games.selectDeck(id, p, DECK, ana); // 15 different cards: the order of the turns is what counts here
            games.selectHeroPowers(id, p, List.of("p1_armor", "p1_draw", "p1_call"), ana);
        }
        return id;
    }

    private Long user() {
        User user = new User();
        user.setUsername("turn_" + UUID.randomUUID());
        user.setPassword("unused");
        return users.save(user).getId();
    }
}
