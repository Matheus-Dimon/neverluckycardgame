-- The name the other players see. Null: the username, as before. nickname_key is the same in
-- lowercase, so two players cannot have names that differ only in capitals.
ALTER TABLE users ADD COLUMN nickname VARCHAR(20);
ALTER TABLE users ADD COLUMN nickname_key VARCHAR(20) UNIQUE;

-- Every choice of nickname. The first is free; each paid one spends a change bought in the shop.
CREATE TABLE nickname_changes (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users(id),
    old_name    VARCHAR(20),
    new_name    VARCHAR(20) NOT NULL,
    paid        BOOLEAN     NOT NULL,
    created_at  TIMESTAMP   NOT NULL
);
CREATE INDEX idx_nickname_changes_user ON nickname_changes (user_id);
