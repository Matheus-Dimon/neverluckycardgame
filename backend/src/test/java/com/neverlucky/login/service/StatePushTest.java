package com.neverlucky.login.service;

import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.GameRepository;
import com.neverlucky.login.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/**
 * Who gets a match by WebSocket. Whoever made the change already has it in the answer to their
 * request, so only the other player gets it; a change nobody asked for (a turn that ran out, a
 * bot's move) goes to every person in the match. A bot gets nothing: it has no screen.
 */
@SpringBootTest
class StatePushTest {

    private static final String UPDATE = "GAME_STATE_UPDATE";
    private static final List<String> PASSIVES = List.of("passive_card_draw", "passive_armor_start", "passive_hp_hero");
    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();
    private static final List<String> POWERS = List.of("p1_fireblast", "p1_resurrect", "p1_call");

    @MockitoSpyBean private NotificationService notifications;
    @Autowired private GameService games;
    @Autowired private BotService bots;
    @Autowired private UserRepository users;
    @Autowired private GameRepository gameRepository;
    @Autowired private TransactionTemplate transaction;

    private User ana, bia;

    @BeforeEach
    void players() {
        ana = user();
        bia = user();
    }

    @Test
    void aMoveGoesByWebSocketOnlyToTheOther() {
        Long game = start(ana, bia);
        clearInvocations(notifications);

        GameDTO answer = games.endTurn(game, "player1", ana.getId());

        assertThat(answer.getTurn()).as("ana has it in the answer").isEqualTo(Game.Turn.PLAYER2);
        verify(notifications).notifyUser(eq(bia.getUsername()), eq(UPDATE), any());
        verify(notifications, never()).notifyUser(eq(ana.getUsername()), eq(UPDATE), any());
    }

    @Test
    void aStepOfTheSetupGoesByWebSocketOnlyToTheOther() {
        Long game = games.createQueueGame(ana.getId(), bia.getId()).getId();
        clearInvocations(notifications);

        games.selectPassiveSkills(game, "player1", PASSIVES, ana.getId());

        verify(notifications).notifyUser(eq(bia.getUsername()), eq(UPDATE), any());
        verify(notifications, never()).notifyUser(eq(ana.getUsername()), eq(UPDATE), any());
    }

    @Test
    void aTurnThatRunsOutGoesToBoth() {
        Long game = start(ana, bia);
        late(game);
        clearInvocations(notifications);

        assertThat(games.timeOutTurn(game)).isTrue();

        verify(notifications).notifyUser(eq(ana.getUsername()), eq(UPDATE), any());
        verify(notifications).notifyUser(eq(bia.getUsername()), eq(UPDATE), any());
    }

    @Test
    void whatABotDoesGoesToThePersonAndNothingGoesToTheBot() {
        User bot = users.findById(bots.pick()).orElseThrow();
        Long game = games.createQueueGame(bot.getId(), ana.getId()).getId();
        clearInvocations(notifications);
        assertThat(games.botStep(game, false)).as("its whole setup").isTrue();
        verify(notifications).notifyUser(eq(ana.getUsername()), eq(UPDATE), any());

        setUp(game, "player2", ana, false); // the bot wants to begin: it does
        clearInvocations(notifications);
        assertThat(games.botStep(game, false)).isTrue();

        verify(notifications).notifyUser(eq(ana.getUsername()), eq(UPDATE), any());
        verify(notifications, never()).notifyUser(eq(bot.getUsername()), anyString(), any());
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    /** A ranked match already in play, player 1 begins. */
    private Long start(User player1, User player2) {
        Long id = games.createQueueGame(player1.getId(), player2.getId()).getId();
        setUp(id, "player1", player1, true);
        setUp(id, "player2", player2, false);
        return id;
    }

    private void setUp(Long game, String player, User user, boolean first) {
        games.selectPassiveSkills(game, player, PASSIVES, user.getId());
        games.selectDeck(game, player, DECK, user.getId());
        games.selectHeroPowers(game, player, POWERS, user.getId());
        games.chooseTurn(game, player, first, user.getId());
    }

    /** The turn started longer ago than it lasts. */
    private void late(Long game) {
        transaction.executeWithoutResult(tx -> gameRepository.findByIdForUpdate(game).orElseThrow()
                .setTurnStartedAt(Instant.now().minus(GameService.TURN_TIME).minus(GameService.TURN_GRACE).minusSeconds(1)));
    }

    private User user() {
        User user = new User();
        user.setUsername("push_" + UUID.randomUUID().toString().substring(0, 8));
        user.setPassword("unused");
        return users.save(user);
    }
}
