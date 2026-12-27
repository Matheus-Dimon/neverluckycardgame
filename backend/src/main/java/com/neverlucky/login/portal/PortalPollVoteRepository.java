package com.neverlucky.login.portal;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** A table of the portal (V22__portal_news_polls.sql). */
public interface PortalPollVoteRepository extends JpaRepository<PortalPollVote, Long> {

    interface Count {
        Long getOptionId();
        Long getVotes();
    }

    @Query("select v.optionId as optionId, count(v) as votes from PortalPollVote v where v.pollId = :poll group by v.optionId")
    List<Count> countByOption(@Param("poll") Long pollId);

    Optional<PortalPollVote> findByPollIdAndUserId(Long pollId, Long userId);

    void deleteByPollId(Long pollId);
}
