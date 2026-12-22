-- Which login tokens of the account still count. Each token carries the number it was issued with
-- (claim "tv"; the tokens issued before this column have none and count as 0, so every open session
-- goes on), and each new password adds 1: the sessions opened before it stop working, HTTP and WebSocket.
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
