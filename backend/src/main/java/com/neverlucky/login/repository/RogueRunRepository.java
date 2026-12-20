package com.neverlucky.login.repository;

import com.neverlucky.login.model.RogueRun;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RogueRunRepository extends JpaRepository<RogueRun, Long> {

    interface Row {
        String getUsername();
        Integer getScore();
        Integer getFloor();
        String getHero();
    }

    Optional<RogueRun> findFirstByUserIdAndFinishedFalseOrderByIdDesc(Long userId);

    List<RogueRun> findByUserIdAndFinishedFalse(Long userId);

    Optional<RogueRun> findFirstByUserIdOrderByScoreDescIdAsc(Long userId);

    /** Each player's best run (a tie of two runs of the same player comes twice: the service keeps one). */
    @Query("select coalesce(u.nickname, u.username) as username, r.score as score, r.floor as floor, r.hero as hero "
            + "from RogueRun r join User u on u.id = r.userId where r.score > 0 "
            + "and r.score = (select max(r2.score) from RogueRun r2 where r2.userId = r.userId) "
            + "order by r.score desc, r.id asc")
    List<Row> ranking(Pageable page);

    @Query("select count(distinct r.userId) from RogueRun r where r.score > :score")
    long playersAbove(@Param("score") int score);

    @Modifying
    @Query("DELETE FROM RogueRun r WHERE r.userId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
