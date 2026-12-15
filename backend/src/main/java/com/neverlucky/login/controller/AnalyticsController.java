package com.neverlucky.login.controller;

import com.neverlucky.login.dto.AnalyticsEventRequest;
import com.neverlucky.login.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Open to anyone: a visitor who has not logged in also starts the tutorial or signs up. */
@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analytics;

    public AnalyticsController(AnalyticsService analytics) {
        this.analytics = analytics;
    }

    /** 204 whether it was kept or analytics is off: the front never needs to know. */
    @PostMapping("/events")
    public ResponseEntity<Void> event(@RequestBody AnalyticsEventRequest request) {
        analytics.record(request);
        return ResponseEntity.noContent().build();
    }
}
