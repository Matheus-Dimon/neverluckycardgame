package com.neverlucky.login.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.PlayerState;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.GameRepository;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.CardCatalogService;
import com.neverlucky.login.service.FriendService;
import com.neverlucky.login.service.GameService;
import com.neverlucky.login.service.NotificationService;
import com.neverlucky.login.service.PresetService;
import com.neverlucky.login.service.RankedService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.messaging.SubProtocolWebSocketHandler;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@SpringBootTest
class WebSocketLimitsTest {

    private static final int LANE = 7;

    @Autowired @Qualifier("subProtocolWebSocketHandler") private WebSocketHandler handler;
    @Autowired private ObjectMapper json;

    private final CardCatalogService catalog = new CardCatalogService();
    private long nextId = 1_000_000_000L;

    @Test
    void limitsReachTheRealHandler() {
        SubProtocolWebSocketHandler ws = (SubProtocolWebSocketHandler) handler;
        assertThat(ws.getSendBufferSizeLimit()).isEqualTo(WebSocketConfig.SEND_BUFFER_BYTES);
        assertThat(ws.getSendTimeLimit()).isEqualTo(WebSocketConfig.SEND_TIME_MS);
    }

    /** Both boards full and all 30 cards of a faction in the viewer's hand: beyond any real match. */
    @Test
    void severalWorstCaseStatesFitInTheSendBuffer() throws Exception {
        Game game = new Game();
        game.setId(nextId++);
        game.setPlayer1(user(50));
        game.setPlayer2(user(50));
        game.setInvitedUser(game.getPlayer2());
        game.setGamePhase(Game.GamePhase.PLAYING);
        game.setTurn(Game.Turn.PLAYER1);
        game.setTurnCount(100);
        game.setGameOver(false);
        game.setPlayer1State(state("p1", 30));
        game.setPlayer2State(state("p2", 0));
        GameRepository games = mock(GameRepository.class);
        when(games.findById(game.getId())).thenReturn(Optional.of(game));
        GameService service = new GameService(games, mock(UserRepository.class), catalog,
                mock(NotificationService.class), mock(PresetService.class), mock(RankedService.class), mock(FriendService.class));

        int bytes = json.writeValueAsBytes(Map.of("type", "GAME_STATE_UPDATE",
                "payload", service.getGameForPlayer(game.getId(), game.getPlayer1().getId()))).length;

        System.out.println("worst-case GAME_STATE_UPDATE: " + bytes + " bytes");
        assertThat(bytes).isLessThan(WebSocketConfig.MESSAGE_BYTES);
        assertThat(bytes * 6).isLessThan(WebSocketConfig.SEND_BUFFER_BYTES);
    }

    private User user(int nameLength) {
        User user = new User();
        user.setId(nextId++);
        user.setUsername("u".repeat(nameLength));
        return user;
    }

    private PlayerState state(String faction, int handSize) {
        PlayerState ps = new PlayerState();
        ps.setId(nextId++);
        ps.setHp(45);
        ps.setMana(10);
        ps.setMaxMana(10);
        ps.setArmor(30);
        ps.setHeroPowers(List.of(faction + "_divine_healing", faction + "_damage_all"));
        ps.setUsedHeroPowers(ps.getHeroPowers());
        ps.setPassiveSkills(List.of("passive_cheaper_minions_p2", "passive_charge_melee_p2", "passive_ranged_damage_p2"));
        ps.setDeck(new ArrayList<>());
        ps.setGraveyard(new ArrayList<>());
        ps.setMeleeField(cards(faction + "_027", LANE));
        ps.setRangedField(cards(faction + "_025", LANE));
        ps.setHand(cards(faction + "_027", handSize));
        return ps;
    }

    private List<Card> cards(String cardId, int count) {
        List<Card> cards = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            Card card = catalog.buildCard(cardId, 100);
            card.setId(nextId++);
            card.setTurnPlayed(100);
            cards.add(card);
        }
        return cards;
    }
}
