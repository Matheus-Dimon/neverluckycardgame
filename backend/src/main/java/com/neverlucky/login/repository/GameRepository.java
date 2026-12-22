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

    @Query("select g.id from Game g where g.status = :status and g.gamePhase = :phase "
            + "and g.turnStartedAt <= :limit")
    List<Long> findTurnsStartedBefore(@Param("status") Game.GameStatus status,
                                      @Param("phase") Game.GamePhase phase,
                                      @Param("limit") java.time.Instant limit);

    @Query("select g.id from Game g left join g.player1 p1 left join g.player2 p2 "
            + "where g.status = :status and (p1.bot = true or p2.bot = true)")
    List<Long> findActiveWithBots(@Param("status") Game.GameStatus status);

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
