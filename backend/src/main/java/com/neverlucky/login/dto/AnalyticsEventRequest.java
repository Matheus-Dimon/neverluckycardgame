package com.neverlucky.login.dto;

import java.util.Map;

/** What the front sends (frontend/src/utils/analyticsCore.js). Its "day" is ignored: the server's counts. */
public record AnalyticsEventRequest(String name, Map<String, Object> props, String anonId, String day) {}
