-- E-mail to recover the password (optional: older accounts have none until they add it), and the
-- moment an account was deleted: its row stays, without personal data, so matches of others keep
-- their opponent.
ALTER TABLE users ADD COLUMN email VARCHAR(254);
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMPTZ;
CREATE UNIQUE INDEX uq_users_email ON users (email);

-- Single-use links to choose a new password. Only the SHA-256 of the token is kept.
CREATE TABLE password_reset_tokens (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users(id),
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_reset_tokens_user ON password_reset_tokens (user_id);

-- A player telling about another one. Nobody acts on it automatically: the owner reads them.
CREATE TABLE player_reports (
    id          BIGSERIAL PRIMARY KEY,
    reporter_id BIGINT       NOT NULL REFERENCES users(id),
    reported_id BIGINT       NOT NULL REFERENCES users(id),
    reason      VARCHAR(30)  NOT NULL,
    details     VARCHAR(500),
    created_at  TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_reports_reported ON player_reports (reported_id);

-- Who does not want to hear from whom: no friend requests, invites or friendship between them.
CREATE TABLE user_blocks (
    id         BIGSERIAL PRIMARY KEY,
    blocker_id BIGINT      NOT NULL REFERENCES users(id),
    blocked_id BIGINT      NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL,
    UNIQUE (blocker_id, blocked_id)
);
