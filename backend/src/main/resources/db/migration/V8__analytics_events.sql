-- Product analytics (see AnalyticsService): what happened, never who. anon_id is a random id made
-- by the browser; there is no user id, name, e-mail or IP here.
CREATE TABLE analytics_events (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(40)  NOT NULL,
    anon_id     VARCHAR(64)  NOT NULL,
    props       VARCHAR(300) NOT NULL DEFAULT '{}',  -- JSON with the few allowed keys
    occurred_on DATE         NOT NULL,               -- the server's day, for retention
    created_at  TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_analytics_name_day ON analytics_events (name, occurred_on);
CREATE INDEX idx_analytics_anon ON analytics_events (anon_id);
