-- Season pass, supporter and skin trials. Everything here is looks and comfort outside the match:
-- nothing is read by the rules of a match, nothing gives cards, heroes, mana, damage or ranked points.

-- Progress of each account in a season: xp from any finished match, the paid track if bought.
CREATE TABLE season_progress (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT      NOT NULL REFERENCES users(id),
    season_id        VARCHAR(20) NOT NULL,
    xp               INTEGER     NOT NULL,
    premium_order_id BIGINT,                 -- the order that bought the paid track
    premium_at       TIMESTAMPTZ,
    xp_day           DATE,                   -- the day (Brasília) xp_today counts
    xp_today         INTEGER     NOT NULL,
    last_local_at    TIMESTAMPTZ,            -- last match reported by the game itself (AI, Story, Challenge)
    UNIQUE (user_id, season_id)
);

-- Each reward given, once: the unique key makes a second claim impossible.
CREATE TABLE season_claims (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users(id),
    season_id  VARCHAR(20) NOT NULL,
    level      INTEGER     NOT NULL,
    track      VARCHAR(10) NOT NULL,  -- FREE or PREMIUM
    item_id    VARCHAR(60) NOT NULL,
    claimed_at TIMESTAMPTZ NOT NULL,
    UNIQUE (user_id, season_id, level, track)
);

-- Supporter time: one row per purchase (a renewal is a new row), and how it ended.
CREATE TABLE supporter_periods (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT       NOT NULL REFERENCES users(id),
    order_id      BIGINT,
    starts_at     TIMESTAMPTZ  NOT NULL,
    ends_at       TIMESTAMPTZ  NOT NULL,
    status        VARCHAR(12)  NOT NULL,  -- ACTIVE, CANCELED, REFUNDED (an ACTIVE past ends_at simply expired)
    granted_items VARCHAR(400) NOT NULL,  -- what this purchase gave, taken back only on a refund
    created_at    TIMESTAMPTZ  NOT NULL,
    ended_at      TIMESTAMPTZ,
    end_reason    VARCHAR(300),
    actor_id      BIGINT REFERENCES users(id)  -- the admin who canceled, when one did
);
CREATE INDEX idx_supporter_periods_user ON supporter_periods (user_id);

-- A skin tried for a day, by watching an optional ad (or straight away for supporters).
CREATE TABLE cosmetic_trials (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users(id),
    item_id     VARCHAR(60) NOT NULL,
    token       VARCHAR(64) NOT NULL UNIQUE,
    via         VARCHAR(12) NOT NULL,  -- AD or SUPPORTER
    status      VARCHAR(12) NOT NULL,  -- STARTED, GRANTED, ABANDONED
    trial_day   DATE        NOT NULL,  -- Brasília, for the daily cap
    created_at  TIMESTAMPTZ NOT NULL,
    granted_at  TIMESTAMPTZ,
    expires_at  TIMESTAMPTZ
);
CREATE INDEX idx_cosmetic_trials_user_day ON cosmetic_trials (user_id, trial_day);
