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
public interface PortalPollRepository extends JpaRepository<PortalPoll, Long> {

    Optional<PortalPoll> findFirstByActiveTrueOrderByCreatedAtDescIdDesc();

    List<PortalPoll> findAllByOrderByCreatedAtDescIdDesc();

    @Modifying
    @Query("update PortalPoll p set p.active = false where p.active = true and p.id <> :keep")
    int deactivateAllBut(@Param("keep") Long keep);
}
