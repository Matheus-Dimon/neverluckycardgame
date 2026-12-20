package com.neverlucky.login.repository;

import org.springframework.data.jpa.repository.Modifying;
import com.neverlucky.login.model.ChallengeScore;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ChallengeScoreRepository extends JpaRepository<ChallengeScore, Long> {

    interface Row {
        String getUsername();
        Long getScore();
        Integer getLevel();
    }

    Optional<ChallengeScore> findByUserIdAndLevel(Long userId, Integer level);

    @Query("select coalesce(sum(s.points), 0) from ChallengeScore s where s.userId = :userId")
    long totalOf(@Param("userId") Long userId);

    @Query("select coalesce(u.nickname, u.username) as username, sum(s.points) as score, max(s.level) as level "
            + "from ChallengeScore s join User u on u.id = s.userId where s.points > 0 "
            + "group by u.id, u.username, u.nickname order by sum(s.points) desc, u.username")
    List<Row> ranking(Pageable page);

    @Query(value = "select count(*) from (select user_id from challenge_scores group by user_id "
            + "having sum(points) > :points) ahead", nativeQuery = true)
    long playersAbove(@Param("points") long points);

    @Modifying
    @Query("DELETE FROM ChallengeScore c WHERE c.userId = :userId")
    void deleteAllOf(@Param("userId") Long userId);
}
