package com.neverlucky.login.repository;

import com.neverlucky.login.model.RankedStats;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface RankedStatsRepository extends JpaRepository<RankedStats, Long> {

    interface Row {
        String getUsername();
        Integer getPoints();
        Integer getWins();
        Integer getLosses();
    }

    /** Only those who have played. */
    @Query("select coalesce(u.nickname, u.username) as username, s.points as points, s.wins as wins, s.losses as losses "
            + "from RankedStats s join User u on u.id = s.userId where u.bot = false "
            + "order by s.points desc, s.wins desc, u.username")
    List<Row> ranking(Pageable page);

    long countByPointsGreaterThan(Integer points);
}
