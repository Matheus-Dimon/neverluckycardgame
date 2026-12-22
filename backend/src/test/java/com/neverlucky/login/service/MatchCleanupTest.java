package com.neverlucky.login.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.dto.GameDTO;
import com.neverlucky.login.model.Card;
import com.neverlucky.login.model.CosmeticAudit;
import com.neverlucky.login.model.Game;
import com.neverlucky.login.model.PlayerState;
import com.neverlucky.login.model.User;
import com.neverlucky.login.payments.PaymentEvent;
import com.neverlucky.login.payments.PaymentEventRepository;
import com.neverlucky.login.payments.ShopOrder;
import com.neverlucky.login.payments.ShopOrderRepository;
import com.neverlucky.login.repository.CosmeticAuditRepository;
import com.neverlucky.login.repository.GameRepository;
import com.neverlucky.login.repository.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

import java.sql.Blob;
import java.sql.Clob;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The daily cleanup of old matches (MatchCleanup). Of a match over for a week only its row stays,
 * and it can still be read: who played, who won, the points. Nothing else is touched: a match still
 * going, however old, an order, a payment, an audit entry.
 */
@SpringBootTest
class MatchCleanupTest {

    private static final List<String> PASSIVES = List.of("passive_card_draw", "passive_armor_start", "passive_hp_hero");
    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();
    private static final List<String> POWERS = List.of("p1_fireblast", "p1_resurrect", "p1_call");
    /** The tables a match is made of. */
    private static final Set<String> MATCH_TABLES = Set.of(
            "games", "player_states", "cards", "card_effects", "player_hero_powers", "player_passive_skills");
    private static final String IN_PILES = "hand_state_id in (:ids) or deck_state_id in (:ids) or melee_state_id in (:ids)"
            + " or ranged_state_id in (:ids) or graveyard_state_id in (:ids)";

    @Autowired private MatchCleanup cleanup;
    @Autowired private GameService games;
    @Autowired private FriendService friends;
    @Autowired private UserRepository users;
    @Autowired private GameRepository gameRepository;
    @Autowired private ShopOrderRepository orders;
    @Autowired private PaymentEventRepository paymentEvents;
    @Autowired private CosmeticAuditRepository audit;
    @Autowired private TransactionTemplate transaction;
    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private JwtUtil jwt;
    @PersistenceContext private EntityManager em;

    private User ana, bia;

    @BeforeEach
    void players() {
        ana = user();
        bia = user();
        friends.acceptFriendRequest(friends.sendFriendRequest(ana, bia).orElseThrow().getId(), bia);
    }

    @Test
    void aMatchOverForAWeekKeepsOnlyItsRowAndCanStillBeRead() throws Exception {
        Long game = start();
        spread(game);
        games.surrender(game, "player2", bia.getId()); // ana wins, the points move
        Game over = gameRepository.findById(game).orElseThrow();
        List<Long> states = states(game);
        List<Long> cards = ids("select id from cards where " + IN_PILES, states);
        assertThat(states).hasSize(2);
        assertThat(cards).as("both decks").hasSizeGreaterThanOrEqualTo(30);
        assertThat(count("select count(*) from cards where melee_state_id in (:ids)", states)).isPositive();
        assertThat(count("select count(*) from cards where ranged_state_id in (:ids)", states)).isPositive();
        assertThat(count("select count(*) from cards where graveyard_state_id in (:ids)", states)).isPositive();
        assertThat(count("select count(*) from card_effects where card_id in (:ids)", cards)).isPositive();
        assertThat(count("select count(*) from player_hero_powers where player_state_id in (:ids)", states)).isEqualTo(6);
        assertThat(count("select count(*) from player_passive_skills where player_state_id in (:ids)", states)).isEqualTo(6);

        changedAgo(game, Duration.ofDays(6));
        cleanup.run(MatchCleanup.BATCH);
        assertThat(states(game)).as("6 days: kept whole").isEqualTo(states);

        changedAgo(game, Duration.ofDays(8));
        MatchCleanup.Done done = cleanup.run(MatchCleanup.BATCH);

        assertThat(done.matches()).isPositive();
        assertThat(done.cards()).isGreaterThanOrEqualTo(cards.size());
        assertThat(count("select count(*) from player_states where id in (:ids)", states)).isZero();
        assertThat(count("select count(*) from cards where id in (:ids)", cards)).isZero();
        assertThat(count("select count(*) from card_effects where card_id in (:ids)", cards)).isZero();
        assertThat(count("select count(*) from player_hero_powers where player_state_id in (:ids)", states)).isZero();
        assertThat(count("select count(*) from player_passive_skills where player_state_id in (:ids)", states)).isZero();

        Game kept = gameRepository.findById(game).orElseThrow();
        assertThat(kept.getStatus()).isEqualTo(Game.GameStatus.FINISHED);
        assertThat(kept.getPlayer1().getId()).isEqualTo(ana.getId());
        assertThat(kept.getPlayer2().getId()).isEqualTo(bia.getId());
        assertThat(kept.getWinner()).isEqualTo("player1");
        assertThat(kept.getPlayer1RankChange()).isNotNull().isEqualTo(over.getPlayer1RankChange());
        assertThat(kept.getPlayer2RankChange()).isNotNull().isEqualTo(over.getPlayer2RankChange());
        assertThat(kept.getUpdatedAt()).as("still when it ended").isBefore(LocalDateTime.now().minusDays(7));
        assertThat(kept.getPlayer1State()).isNull();
        assertThat(kept.getPlayer2State()).isNull();

        // Read again by the route the screens use
        MockMvc http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        String token = jwt.generateToken(ana.getUsername(), users.findById(ana.getId()).orElseThrow().getTokenVersion());
        JsonNode read = new ObjectMapper().readTree(http.perform(get("/api/game/" + game).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(read.path("gameOver").asBoolean()).isTrue();
        assertThat(read.path("winner").asText()).isEqualTo("player1");
        assertThat(read.path("player1Id").asLong()).isEqualTo(ana.getId());
        assertThat(read.path("player2Id").asLong()).isEqualTo(bia.getId());
        assertThat(read.path("player1RankChange").asInt()).isEqualTo(over.getPlayer1RankChange());
        assertThat(read.path("player2RankChange").asInt()).isEqualTo(over.getPlayer2RankChange());

        // Every move on it is refused, as on any match that is over
        assertThatThrownBy(() -> games.surrender(game, "player1", ana.getId())).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> games.endTurn(game, "player1", ana.getId())).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> games.selectDeck(game, "player1", DECK, ana.getId())).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void aMatchStillGoingIsNeverTouchedHoweverOld() {
        Long rankedInPlay = start();
        spread(rankedInPlay);
        changedAgo(rankedInPlay, Duration.ofDays(30));
        Long friendlyInPlay = friendly();
        setUp(friendlyInPlay, "player1", ana, true);
        setUp(friendlyInPlay, "player2", bia, false);
        changedAgo(friendlyInPlay, Duration.ofDays(30));
        // Ranked: whoever is left waiting claims the victory (GameService.claimVictory), the cleanup does not
        Long rankedInSetup = games.createQueueGame(ana.getId(), bia.getId()).getId();
        games.selectPassiveSkills(rankedInSetup, "player1", PASSIVES, ana.getId());
        changedAgo(rankedInSetup, Duration.ofDays(30));
        Long friendlyInSetup = friendly();
        games.selectPassiveSkills(friendlyInSetup, "player1", PASSIVES, ana.getId());
        changedAgo(friendlyInSetup, Duration.ofHours(20));
        Long overThisWeek = start();
        games.surrender(overThisWeek, "player1", ana.getId());
        changedAgo(overThisWeek, Duration.ofDays(6));
        Long inviteOfToday = games.inviteFriend(ana.getId(), bia.getId()).getId();
        sentAgo(inviteOfToday, Duration.ofHours(20));

        List<Long> kept = List.of(rankedInPlay, friendlyInPlay, rankedInSetup, friendlyInSetup, overThisWeek, inviteOfToday);
        Map<Long, List<String>> before = rowsOf(kept);
        cleanup.run(MatchCleanup.BATCH);

        assertThat(rowsOf(kept)).isEqualTo(before);
    }

    @Test
    void anInviteNobodyAnsweredAndAFriendlySetupLeftForADayAreOver() {
        Long setup = friendly();
        games.selectPassiveSkills(setup, "player2", PASSIVES, bia.getId());
        changedAgo(setup, Duration.ofDays(2));
        Long invite = games.inviteFriend(ana.getId(), bia.getId()).getId();
        sentAgo(invite, Duration.ofDays(2));

        MatchCleanup.Done done = cleanup.run(MatchCleanup.BATCH);

        assertThat(done.invites()).isPositive();
        assertThat(done.setups()).isPositive();
        assertThat(gameRepository.findById(invite).orElseThrow().getStatus()).isEqualTo(Game.GameStatus.DECLINED);
        assertThat(games.getPendingInvites(bia.getId())).extracting(GameDTO::getId).doesNotContain(invite);
        assertThatThrownBy(() -> games.acceptInvite(invite, bia.getId())).isInstanceOf(IllegalStateException.class);

        Game closed = gameRepository.findById(setup).orElseThrow();
        assertThat(closed.getStatus()).isEqualTo(Game.GameStatus.FINISHED);
        assertThat(closed.getGameOver()).isTrue();
        assertThat(closed.getWinner()).as("nobody won").isNull();
        assertThat(closed.getPlayer1RankChange()).isNull();
        assertThat(closed.getPlayer2RankChange()).isNull();
        assertThat(games.getActiveGamesForUser(ana.getId())).extracting(GameDTO::getId).doesNotContain(setup);
        assertThatThrownBy(() -> games.selectDeck(setup, "player1", DECK, ana.getId())).isInstanceOf(IllegalStateException.class);

        // Over now: their states stay for the week, like those of any match over, then go
        assertThat(states(setup)).hasSize(2);
        assertThat(states(invite)).hasSize(2);
        changedAgo(setup, Duration.ofDays(8));
        changedAgo(invite, Duration.ofDays(8));
        cleanup.run(MatchCleanup.BATCH);
        assertThat(states(setup)).isEmpty();
        assertThat(states(invite)).isEmpty();
        // A forged step of the setup on what is left of the invite is refused, it does not break
        assertThatThrownBy(() -> games.selectDeck(invite, "player1", DECK, ana.getId())).isInstanceOf(IllegalStateException.class);
        assertThat(games.getGameForPlayer(invite, ana.getId()).getPlayer1State()).isNull();
    }

    @Test
    void aCardNoPileHoldsAnyMoreGoesAndItsMatchStaysAsItWas() {
        Long game = start();
        // As a rule that puts a new card in the place of the old one leaves it (MatchRules: resurrect, bounce)
        Long loose = transaction.execute(tx -> {
            PlayerState ps = gameRepository.findByIdForUpdate(game).orElseThrow().getPlayer1State();
            Card card = ps.getHand().remove(0);
            card.getEffects().add("TAUNT");
            return card.getId();
        });
        assertThat(count("select count(*) from card_effects where card_id in (:ids)", List.of(loose))).isPositive();
        Map<Long, List<String>> before = rowsOf(List.of(game));

        assertThat(cleanup.run(MatchCleanup.BATCH).looseCards()).isPositive();

        assertThat(count("select count(*) from cards where id in (:ids)", List.of(loose))).isZero();
        assertThat(count("select count(*) from card_effects where card_id in (:ids)", List.of(loose))).isZero();
        assertThat(rowsOf(List.of(game))).isEqualTo(before);
    }

    @Test
    void ordersPaymentsAndTheAuditAreNeverTouched() {
        Instant longAgo = Instant.now().minus(Duration.ofDays(400));
        String key = UUID.randomUUID().toString();
        ShopOrder order = new ShopOrder();
        order.setUserId(ana.getId());
        order.setProductId("founder_pack");
        order.setItems("frame_founder");
        order.setCurrency("BRL");
        order.setAmountCents(2990);
        order.setProvider("fake");
        order.setStatus(ShopOrder.Status.EXPIRED);
        order.setIdempotencyKey(key);
        order.setCreatedAt(longAgo);
        order.setUpdatedAt(longAgo);
        order.setExpiresAt(longAgo);
        Long orderId = orders.save(order).getId();
        PaymentEvent event = new PaymentEvent();
        event.setProvider("fake");
        event.setEventKey("cleanup-" + key);
        event.setOrderId(orderId);
        event.setOutcome(PaymentEvent.Outcome.APPLIED);
        event.setCreatedAt(longAgo);
        paymentEvents.save(event);
        CosmeticAudit entry = new CosmeticAudit();
        entry.setUserId(ana.getId());
        entry.setItemId("frame_founder");
        entry.setAction("GRANT");
        entry.setSource("ORDER");
        entry.setOrderId(orderId);
        entry.setReason("cleanup test " + key);
        entry.setCreatedAt(longAgo);
        audit.save(entry);
        // And work for the cleanup: a match over long ago
        Long game = start();
        games.surrender(game, "player1", ana.getId());
        changedAgo(game, Duration.ofDays(400));

        Map<String, List<String>> before = everythingButTheMatches();
        assertThat(before.get("shop_orders")).anyMatch(row -> row.contains(key));
        assertThat(before.get("payment_events")).anyMatch(row -> row.contains("cleanup-" + key));
        assertThat(before.get("cosmetic_audit")).anyMatch(row -> row.contains("cleanup test " + key));

        assertThat(cleanup.run(MatchCleanup.BATCH).matches()).isPositive();

        assertThat(everythingButTheMatches()).isEqualTo(before);
        assertThat(states(game)).isEmpty();
    }

    @Test
    void aLongListGoesInSmallBatches() {
        List<Long> over = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            Long game = games.createQueueGame(ana.getId(), bia.getId()).getId();
            games.selectPassiveSkills(game, "player1", PASSIVES, ana.getId());
            games.selectDeck(game, "player1", DECK, ana.getId());
            games.surrender(game, "player2", bia.getId());
            changedAgo(game, Duration.ofDays(8));
            over.add(game);
        }

        assertThat(cleanup.run(2).matches()).isGreaterThanOrEqualTo(5);

        for (Long game : over) assertThat(states(game)).as("game %d", game).isEmpty();
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    /** A ranked match already in play between ana and bia, ana begins. */
    private Long start() {
        Long id = games.createQueueGame(ana.getId(), bia.getId()).getId();
        setUp(id, "player1", ana, true);
        setUp(id, "player2", bia, false);
        return id;
    }

    private void setUp(Long game, String player, User user, boolean first) {
        games.selectPassiveSkills(game, player, PASSIVES, user.getId());
        games.selectDeck(game, player, DECK, user.getId());
        games.selectHeroPowers(game, player, POWERS, user.getId());
        games.chooseTurn(game, player, first, user.getId());
    }

    /** Ana invites bia to a friendly match and bia accepts: its setup begins. */
    private Long friendly() {
        Long game = games.inviteFriend(ana.getId(), bia.getId()).getId();
        games.acceptInvite(game, bia.getId());
        return game;
    }

    /** Cards of player 1 in every pile: both lanes and the graveyard, besides the hand and the deck. */
    private void spread(Long game) {
        transaction.executeWithoutResult(tx -> {
            PlayerState ps = gameRepository.findByIdForUpdate(game).orElseThrow().getPlayer1State();
            ps.getMeleeField().add(ps.getHand().remove(0));
            ps.getRangedField().add(ps.getHand().remove(0));
            ps.getGraveyard().add(ps.getHand().remove(0));
        });
    }

    /** The match last changed (or ended) that long ago. */
    private void changedAgo(Long game, Duration ago) {
        transaction.executeWithoutResult(tx -> em.createQuery("update Game g set g.updatedAt = :at where g.id = :id")
                .setParameter("at", LocalDateTime.now().minus(ago))
                .setParameter("id", game)
                .executeUpdate());
    }

    /** The invite was sent that long ago. */
    private void sentAgo(Long game, Duration ago) {
        transaction.executeWithoutResult(tx -> em.createQuery("update Game g set g.createdAt = :at, g.updatedAt = :at where g.id = :id")
                .setParameter("at", LocalDateTime.now().minus(ago))
                .setParameter("id", game)
                .executeUpdate());
    }

    private List<Long> states(Long game) {
        Object[] row = (Object[]) em.createNativeQuery("select player1_state_id, player2_state_id from games where id = :id")
                .setParameter("id", game).getSingleResult();
        return Arrays.stream(row).filter(Objects::nonNull).map(id -> ((Number) id).longValue()).toList();
    }

    private List<Long> ids(String sql, Collection<Long> ids) {
        if (ids.isEmpty()) return List.of();
        return ((List<?>) em.createNativeQuery(sql).setParameter("ids", ids).getResultList()).stream()
                .map(id -> ((Number) id).longValue()).toList();
    }

    private long count(String sql, Collection<Long> ids) {
        if (ids.isEmpty()) return 0;
        return ((Number) em.createNativeQuery(sql).setParameter("ids", ids).getSingleResult()).longValue();
    }

    /** Every row of each match, in every table it has rows in. */
    private Map<Long, List<String>> rowsOf(List<Long> games) {
        Map<Long, List<String>> rows = new LinkedHashMap<>();
        for (Long game : games) {
            List<Long> states = states(game);
            List<String> mine = new ArrayList<>(dump("select * from games where id in (:ids)", List.of(game)));
            mine.addAll(dump("select * from player_states where id in (:ids) order by id", states));
            mine.addAll(dump("select * from cards where " + IN_PILES + " order by id", states));
            mine.addAll(dump("select * from card_effects where card_id in (select id from cards where " + IN_PILES + ")"
                    + " order by card_id, effect_id", states));
            mine.addAll(dump("select * from player_hero_powers where player_state_id in (:ids) order by player_state_id, hero_power_id", states));
            mine.addAll(dump("select * from player_passive_skills where player_state_id in (:ids)"
                    + " order by player_state_id, passive_skill_id", states));
            rows.put(game, mine);
        }
        return rows;
    }

    /** Every row of every other table of the database, table by table. */
    @SuppressWarnings("unchecked")
    private Map<String, List<String>> everythingButTheMatches() {
        List<String> tables = em.createNativeQuery("select lower(table_name) from information_schema.tables"
                + " where lower(table_schema) = 'public' and table_type in ('BASE TABLE', 'TABLE')").getResultList();
        assertThat(tables).contains("shop_orders", "payment_events", "cosmetic_audit", "games");
        Map<String, List<String>> rows = new TreeMap<>();
        for (String table : tables) {
            if (MATCH_TABLES.contains(table)) continue;
            List<String> all = new ArrayList<>(dump("select * from " + table, null));
            all.sort(null);
            rows.put(table, all);
        }
        return rows;
    }

    private List<String> dump(String sql, Collection<Long> ids) {
        if (ids != null && ids.isEmpty()) return List.of();
        var query = em.createNativeQuery(sql);
        if (ids != null) query.setParameter("ids", ids);
        return ((List<?>) query.getResultList()).stream().map(MatchCleanupTest::text).toList();
    }

    private static String text(Object row) {
        Object[] columns = row instanceof Object[] many ? many : new Object[] {row};
        return Arrays.stream(columns).map(MatchCleanupTest::value).toList().toString();
    }

    private static String value(Object column) {
        try {
            if (column instanceof Clob clob) return clob.getSubString(1, (int) clob.length());
            if (column instanceof Blob blob) return Arrays.toString(blob.getBytes(1, (int) blob.length()));
            if (column instanceof byte[] bytes) return Arrays.toString(bytes);
            return String.valueOf(column);
        } catch (SQLException e) {
            throw new IllegalStateException(e);
        }
    }

    private User user() {
        User user = new User();
        user.setUsername("clean_" + UUID.randomUUID().toString().substring(0, 8));
        user.setPassword("unused");
        return users.save(user);
    }
}
