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
public interface PortalNewsRepository extends JpaRepository<PortalNews, Long> {

    List<PortalNews> findByVisibleTrueAndPublishedAtLessThanEqualOrderByPublishedAtDescIdDesc(Instant now, Pageable page);

    List<PortalNews> findAllByOrderByPublishedAtDescIdDesc();
}
