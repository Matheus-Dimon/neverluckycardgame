package com.neverlucky.login.repository;

import com.neverlucky.login.dto.GameSeats;
import com.neverlucky.login.model.Game;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GameRepository extends JpaRepository<Game, Long> {

    /**
     * Holds the game until the transaction ends, so that two simultaneous requests are applied
     * one after the other. Otherwise two players confirming at the same instant would each miss
     * the other's confirmation and the game would never leave the setup.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from Game g where g.id = :id")
    Optional<Game> findByIdForUpdate(@Param("id") Long id);

    @Query("select new com.neverlucky.login.dto.GameSeats(p1.id, p2.id, g.turn) "
            + "from Game g left join g.player1 p1 left join g.player2 p2 where g.id = :id")
    Optional<GameSeats> findSeats(@Param("id") Long id);

    @Query("select g.id from Game g where g.ranked = true and g.status = com.neverlucky.login.model.Game.GameStatus.ACTIVE "
            + "and (g.player1.id = :userId or g.player2.id = :userId) order by g.id desc")
    List<Long> findActiveRanked(@Param("userId") Long userId);

    /** The hero that player chose in that match: one at most (RankedService.heroIn). */
    @Query("select s.hero from Game g join PlayerState s on (s = g.player1State and g.player1.id = :userId) "
            + "or (s = g.player2State and g.player2.id = :userId) where g.id = :id and s.hero is not null")
    List<com.neverlucky.login.model.Hero> findHeroes(@Param("id") Long id, @Param("userId") Long userId);

    @Query("select g.id from Game g where g.status = :status and g.gamePhase = :phase "
            + "and g.turnStartedAt <= :limit")
    List<Long> findTurnsStartedBefore(@Param("status") Game.GameStatus status,
                                      @Param("phase") Game.GamePhase phase,
                                      @Param("limit") java.time.Instant limit);

    /** The ranked matches still choosing a deck since before `limit` (GameService.timeOutDeckChoice). */
    @Query("select g.id from Game g where g.ranked = true and g.status = com.neverlucky.login.model.Game.GameStatus.ACTIVE "
            + "and g.gamePhase in (com.neverlucky.login.model.Game.GamePhase.PASSIVE_SKILLS, "
            + "com.neverlucky.login.model.Game.GamePhase.SETUP, com.neverlucky.login.model.Game.GamePhase.HERO_POWER_OPTIONS) "
            + "and g.turnStartedAt <= :limit")
    List<Long> findDeckChoicesStartedBefore(@Param("limit") java.time.Instant limit);

    /** Ranked matches in progress with no time running (GameService.startClock). */
    @Query("select g.id from Game g where g.ranked = true and g.status = com.neverlucky.login.model.Game.GameStatus.ACTIVE "
            + "and g.turnStartedAt is null and (g.gameOver is null or g.gameOver = false)")
    List<Long> findRankedWithoutClock();

    String PHASE = "com.neverlucky.login.model.Game.GamePhase.";
    String TURN = "com.neverlucky.login.model.Game.Turn.";

    /** Whether that seat has not done the step of the setup the match is at (GameService.completed). */
    String BEHIND_1 = "((g.gamePhase = " + PHASE + "PASSIVE_SKILLS and size(s1.passiveSkills) < :passives)"
            + " or (g.gamePhase = " + PHASE + "SETUP and size(s1.deck) < :deckMin)"
            + " or (g.gamePhase = " + PHASE + "HERO_POWER_OPTIONS and size(s1.heroPowers) < :powers)"
            + " or (g.gamePhase = " + PHASE + "TURN_CHOICE and s1.wantsFirst is null))";
    String BEHIND_2 = "((g.gamePhase = " + PHASE + "PASSIVE_SKILLS and size(s2.passiveSkills) < :passives)"
            + " or (g.gamePhase = " + PHASE + "SETUP and size(s2.deck) < :deckMin)"
            + " or (g.gamePhase = " + PHASE + "HERO_POWER_OPTIONS and size(s2.heroPowers) < :powers)"
            + " or (g.gamePhase = " + PHASE + "TURN_CHOICE and s2.wantsFirst is null))";

    /*
     * The queries of findBotMovesDue are small on purpose. As a single one, with every case in nested
     * "or"s, Hibernate ran out of the server's 192 MB of heap just parsing it, and it did not start.
     */
    String ACTIVE_BOT = " where g.status = com.neverlucky.login.model.Game.GameStatus.ACTIVE"
            + " and (g.gameOver is null or g.gameOver = false)";
    String PLAYING = ACTIVE_BOT + " and g.gamePhase = " + PHASE + "PLAYING"
            + " and (g.turnStartedAt is null or g.turnStartedAt <= :turnSeen)"
            + " and (g.updatedAt is null or g.updatedAt <= :moveSeen)";
    String IN_SETUP = ACTIVE_BOT + " and g.gamePhase <> " + PHASE + "PLAYING";
    String CHOOSING_HERO = ACTIVE_BOT + " and g.gamePhase = " + PHASE + "PASSIVE_SKILLS and p.bot = true";
    String HERO_CHOSEN = " and g.gamePhase <> " + PHASE + "PASSIVE_SKILLS";

    @Query("select g.id from Game g join g.player1 p" + PLAYING + " and g.turn = " + TURN + "PLAYER1 and p.bot = true")
    List<Long> findTurnsOfBot1(@Param("turnSeen") java.time.Instant turnSeen,
                               @Param("moveSeen") java.time.LocalDateTime moveSeen);

    @Query("select g.id from Game g join g.player2 p" + PLAYING + " and g.turn = " + TURN + "PLAYER2 and p.bot = true")
    List<Long> findTurnsOfBot2(@Param("turnSeen") java.time.Instant turnSeen,
                               @Param("moveSeen") java.time.LocalDateTime moveSeen);

    /** The bot of seat 1 has its hero to choose, and the other player has chosen theirs. */
    @Query("select g.id from Game g join g.player1 p join g.player1State s1 join g.player2State s2" + CHOOSING_HERO
            + " and size(s1.passiveSkills) < :passives and size(s2.passiveSkills) >= :passives")
    List<Long> findHeroesOfBot1(@Param("passives") int passives);

    @Query("select g.id from Game g join g.player2 p join g.player1State s1 join g.player2State s2" + CHOOSING_HERO
            + " and size(s2.passiveSkills) < :passives and size(s1.passiveSkills) >= :passives")
    List<Long> findHeroesOfBot2(@Param("passives") int passives);

    @Query("select g.id from Game g join g.player1 p join g.player1State s1" + IN_SETUP + HERO_CHOSEN
            + " and p.bot = true and (g.updatedAt is null or g.updatedAt <= :stepTaken) and " + BEHIND_1)
    List<Long> findStepsOfBot1(@Param("stepTaken") java.time.LocalDateTime stepTaken,
                               @Param("passives") int passives,
                               @Param("deckMin") int deckMin,
                               @Param("powers") int powers);

    @Query("select g.id from Game g join g.player2 p join g.player2State s2" + IN_SETUP + HERO_CHOSEN
            + " and p.bot = true and (g.updatedAt is null or g.updatedAt <= :stepTaken) and " + BEHIND_2)
    List<Long> findStepsOfBot2(@Param("stepTaken") java.time.LocalDateTime stepTaken,
                               @Param("passives") int passives,
                               @Param("deckMin") int deckMin,
                               @Param("powers") int powers);

    /** The bot of seat 1 has done its setup and the ranked opponent stopped in theirs. */
    @Query("select g.id from Game g join g.player1 p join g.player1State s1 join g.player2State s2" + IN_SETUP
            + " and p.bot = true and g.ranked = true and s1.wantsFirst is not null"
            + " and g.updatedAt <= :stepTaken and g.updatedAt <= :leftAt and " + BEHIND_2)
    List<Long> findVictoriesOfBot1(@Param("stepTaken") java.time.LocalDateTime stepTaken,
                                   @Param("leftAt") java.time.LocalDateTime leftAt,
                                   @Param("passives") int passives,
                                   @Param("deckMin") int deckMin,
                                   @Param("powers") int powers);

    @Query("select g.id from Game g join g.player2 p join g.player1State s1 join g.player2State s2" + IN_SETUP
            + " and p.bot = true and g.ranked = true and s2.wantsFirst is not null"
            + " and g.updatedAt <= :stepTaken and g.updatedAt <= :leftAt and " + BEHIND_1)
    List<Long> findVictoriesOfBot2(@Param("stepTaken") java.time.LocalDateTime stepTaken,
                                   @Param("leftAt") java.time.LocalDateTime leftAt,
                                   @Param("passives") int passives,
                                   @Param("deckMin") int deckMin,
                                   @Param("powers") int powers);

    /**
     * The matches where a bot has something to do now (GameService.botStep), and only those: the
     * rest are not even loaded. Its turn, once the other player has seen it begin (turnSeen) and
     * seen the last move (moveSeen); its hero, as soon as the other player has one; its next
     * steps of the setup, each after a moment (stepTaken); or, its
     * setup done, the victory over a ranked opponent who stopped in theirs (leftAt).
     */
    default List<Long> findBotMovesDue(java.time.Instant turnSeen, java.time.LocalDateTime moveSeen,
                                       java.time.LocalDateTime stepTaken, java.time.LocalDateTime leftAt,
                                       int passives, int deckMin, int powers) {
        return java.util.stream.Stream.of(
                        findTurnsOfBot1(turnSeen, moveSeen), findTurnsOfBot2(turnSeen, moveSeen),
                        findHeroesOfBot1(passives), findHeroesOfBot2(passives),
                        findStepsOfBot1(stepTaken, passives, deckMin, powers),
                        findStepsOfBot2(stepTaken, passives, deckMin, powers),
                        findVictoriesOfBot1(stepTaken, leftAt, passives, deckMin, powers),
                        findVictoriesOfBot2(stepTaken, leftAt, passives, deckMin, powers))
                .flatMap(List::stream).distinct().toList();
    }

    /** Match invites this player sent since then, answered or not (GameService.inviteFriend). */
    @Query("select count(g) from Game g where g.player1.id = :player1Id and g.invitedUser is not null"
            + " and g.createdAt > :since")
    long countInvitesSince(@Param("player1Id") Long player1Id, @Param("since") java.time.LocalDateTime since);

    List<Game> findByStatusAndPlayer1Id(Game.GameStatus status, Long player1Id);
    List<Game> findByStatus(Game.GameStatus status);
    List<Game> findByPlayer1IdAndStatus(Long player1Id, Game.GameStatus status);
    List<Game> findByPlayer2IdAndStatus(Long player2Id, Game.GameStatus status);
    List<Game> findByInvitedUserIdAndStatus(Long invitedUserId, Game.GameStatus status);
}
