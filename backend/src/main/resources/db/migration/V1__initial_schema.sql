-- NeverLucky Card Game — initial production schema
-- Derived from JPA entity definitions. Flyway runs this once on first deploy.

CREATE TABLE IF NOT EXISTS users (
    id       BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    is_online BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS friend_requests (
    id          BIGSERIAL PRIMARY KEY,
    sender_id   BIGINT NOT NULL REFERENCES users(id),
    receiver_id BIGINT NOT NULL REFERENCES users(id),
    status      VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS friendships (
    id         BIGSERIAL PRIMARY KEY,
    user1_id   BIGINT NOT NULL REFERENCES users(id),
    user2_id   BIGINT NOT NULL REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (user1_id, user2_id)
);

CREATE TABLE IF NOT EXISTS player_states (
    id                  BIGSERIAL PRIMARY KEY,
    hp                  INTEGER,
    mana                INTEGER,
    max_mana            INTEGER,
    armor               INTEGER,
    has_used_hero_power BOOLEAN
);

CREATE TABLE IF NOT EXISTS cards (
    id               BIGSERIAL PRIMARY KEY,
    card_id          VARCHAR(20),
    name             VARCHAR(100),
    mana             INTEGER,
    attack           INTEGER,
    defense          INTEGER,
    heal_value       INTEGER,
    image            VARCHAR(500),
    rarity           VARCHAR(20),
    unit_type        VARCHAR(20),
    unique_id        VARCHAR(100),
    can_attack       BOOLEAN,
    immune_first_turn BOOLEAN,
    turn_played      INTEGER,
    current_turn     INTEGER,
    -- FK columns used by PlayerState collections
    hand_state_id    BIGINT REFERENCES player_states(id),
    deck_state_id    BIGINT REFERENCES player_states(id),
    melee_state_id   BIGINT REFERENCES player_states(id),
    ranged_state_id  BIGINT REFERENCES player_states(id),
    graveyard_state_id BIGINT REFERENCES player_states(id)
);

CREATE TABLE IF NOT EXISTS card_effects (
    card_id   BIGINT NOT NULL REFERENCES cards(id),
    effect_id VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS player_hero_powers (
    player_state_id BIGINT NOT NULL REFERENCES player_states(id),
    hero_power_id   VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS player_passive_skills (
    player_state_id  BIGINT NOT NULL REFERENCES player_states(id),
    passive_skill_id VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS games (
    id                              BIGSERIAL PRIMARY KEY,
    player1_id                      BIGINT REFERENCES users(id),
    player2_id                      BIGINT REFERENCES users(id),
    invited_user_id                 BIGINT REFERENCES users(id),
    player1_state_id                BIGINT REFERENCES player_states(id),
    player2_state_id                BIGINT REFERENCES player_states(id),
    status                          VARCHAR(20),
    game_phase                      VARCHAR(30),
    turn                            VARCHAR(10),
    turn_count                      INTEGER,
    game_over                       BOOLEAN DEFAULT FALSE,
    winner                          VARCHAR(20),
    player1_passive_skills_complete BOOLEAN DEFAULT FALSE,
    player2_passive_skills_complete BOOLEAN DEFAULT FALSE,
    player1_deck_complete           BOOLEAN DEFAULT FALSE,
    player2_deck_complete           BOOLEAN DEFAULT FALSE,
    player1_hero_powers_complete    BOOLEAN DEFAULT FALSE,
    player2_hero_powers_complete    BOOLEAN DEFAULT FALSE,
    created_at                      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at                      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_games_player1  ON games(player1_id);
CREATE INDEX IF NOT EXISTS idx_games_player2  ON games(player2_id);
CREATE INDEX IF NOT EXISTS idx_games_status   ON games(status);
CREATE INDEX IF NOT EXISTS idx_fr_receiver    ON friend_requests(receiver_id);
CREATE INDEX IF NOT EXISTS idx_fr_sender      ON friend_requests(sender_id);
CREATE INDEX IF NOT EXISTS idx_friendships_u1 ON friendships(user1_id);
CREATE INDEX IF NOT EXISTS idx_friendships_u2 ON friendships(user2_id);
