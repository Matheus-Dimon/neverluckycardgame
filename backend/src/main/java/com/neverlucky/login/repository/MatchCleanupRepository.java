package com.neverlucky.login.repository;

import com.neverlucky.login.model.Game;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

/**
 * What the daily cleanup of old matches reads and deletes (MatchCleanup). The row of a match in games
 * stays forever; what goes hangs from its two states (player_states): the cards of every pile and
 * their effects, the powers and the passives. The foreign keys point that way, so the deletes go
 * from the leaves in: games lets go of its states, then card_effects, cards, player_hero_powers,
 * player_passive_skills and, last, player_states.
 */
public interface MatchCleanupRepository extends Repository<Game, Long> {

    String STATUS = "com.neverlucky.login.model.Game.GameStatus.";
    String PHASE = "com.neverlucky.login.model.Game.GamePhase.";

    /** A friendly match still in its setup: nobody has played a card in it yet. */
    String FRIENDLY_SETUP = "g.status = " + STATUS + "ACTIVE and g.ranked = false and g.gamePhase <> " + PHASE + "PLAYING"
            + " and (g.gameOver is null or g.gameOver = false)";

    // ── invites nobody answered ─────────────────────────────────────────────

    @Query("select g.id from Game g where g.status = " + STATUS + "PENDING and g.createdAt < :before order by g.id")
    List<Long> findInvitesSentBefore(@Param("before") LocalDateTime before, Pageable page);

    /** Declined, as if the friend had said no. One accepted meanwhile is left alone. */
    @Modifying
    @Query("update Game g set g.status = " + STATUS + "DECLINED, g.updatedAt = :now"
            + " where g.id in :ids and g.status = " + STATUS + "PENDING")
    int declineInvites(@Param("ids") Collection<Long> ids, @Param("now") LocalDateTime now);

    // ── friendly matches left in their setup ───────────────────────────────

    @Query("select g.id from Game g where " + FRIENDLY_SETUP + " and g.updatedAt < :before order by g.id")
    List<Long> findSetupsLeftBefore(@Param("before") LocalDateTime before, Pageable page);

    /**
     * Over with no winner and no points: the match never began. The same conditions again, so a
     * step taken meanwhile keeps it going (a step holds the row, GameService.findGameInSetup).
     */
    @Modifying
    @Query("update Game g set g.status = " + STATUS + "FINISHED, g.gameOver = true, g.turnStartedAt = null,"
            + " g.revision = g.revision + 1, g.updatedAt = :now"
            + " where g.id in :ids and " + FRIENDLY_SETUP + " and g.updatedAt < :before")
    int closeSetups(@Param("ids") Collection<Long> ids, @Param("before") LocalDateTime before,
                    @Param("now") LocalDateTime now);

    // ── matches over: only their row stays ──────────────────────────────────

    /** Finished, or declined, before then, and still with their states. */
    @Query("select g.id from Game g where g.status in :over and g.updatedAt < :before"
            + " and (g.player1State is not null or g.player2State is not null) order by g.id")
    List<Long> findOverBefore(@Param("over") Collection<Game.GameStatus> over, @Param("before") LocalDateTime before,
                              Pageable page);

    @Query(value = "select player1_state_id from games where id in (:ids) and player1_state_id is not null"
            + " union all select player2_state_id from games where id in (:ids) and player2_state_id is not null",
            nativeQuery = true)
    List<Long> statesOf(@Param("ids") Collection<Long> ids);

    @Modifying
    @Query("update Game g set g.player1State = null, g.player2State = null where g.id in :ids")
    int letGoOfStates(@Param("ids") Collection<Long> ids);

    /** The cards of every pile of those states. */
    String IN_PILES = "hand_state_id in (:states) or deck_state_id in (:states) or melee_state_id in (:states)"
            + " or ranged_state_id in (:states) or graveyard_state_id in (:states)";

    @Modifying
    @Query(value = "delete from card_effects where card_id in (select id from cards where " + IN_PILES + ")",
            nativeQuery = true)
    int deleteEffectsInPiles(@Param("states") Collection<Long> states);

    @Modifying
    @Query(value = "delete from cards where " + IN_PILES, nativeQuery = true)
    int deleteCardsInPiles(@Param("states") Collection<Long> states);

    @Modifying
    @Query(value = "delete from player_hero_powers where player_state_id in (:states)", nativeQuery = true)
    int deletePowers(@Param("states") Collection<Long> states);

    @Modifying
    @Query(value = "delete from player_passive_skills where player_state_id in (:states)", nativeQuery = true)
    int deletePassives(@Param("states") Collection<Long> states);

    @Modifying
    @Query(value = "delete from player_states where id in (:states)", nativeQuery = true)
    int deleteStates(@Param("states") Collection<Long> states);

    // ── cards no pile holds any more ────────────────────────────────────────

    /**
     * A unit brought back from the graveyard, risen again or sent back to the hand is replaced by a
     * new card (MatchRules: resurrect, reborn, bounce); the old one stays in no pile. No match can
     * reach it again: every move holds its match (GameRepository.findByIdForUpdate) and reads the
     * piles from there.
     */
    String LOOSE = "hand_state_id is null and deck_state_id is null and melee_state_id is null"
            + " and ranged_state_id is null and graveyard_state_id is null";

    @Query(value = "select id from cards where " + LOOSE + " order by id limit :size", nativeQuery = true)
    List<Long> findLooseCards(@Param("size") int size);

    @Modifying
    @Query(value = "delete from card_effects where card_id in (select id from cards where id in (:ids) and " + LOOSE + ")",
            nativeQuery = true)
    int deleteEffectsOfLooseCards(@Param("ids") Collection<Long> ids);

    @Modifying
    @Query(value = "delete from cards where id in (:ids) and " + LOOSE, nativeQuery = true)
    int deleteLooseCards(@Param("ids") Collection<Long> ids);
}
