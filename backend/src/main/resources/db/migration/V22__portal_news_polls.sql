-- The portal (the site's front door): news and community polls, written by the admins
-- (ADMIN_USERNAMES, see portal/AdminPortalController) and read by anyone.

CREATE TABLE portal_news (
    id           BIGSERIAL     PRIMARY KEY,
    title_pt     VARCHAR(140)  NOT NULL,
    title_en     VARCHAR(140)  NOT NULL,
    body_pt      VARCHAR(2000) NOT NULL,
    body_en      VARCHAR(2000) NOT NULL,
    published_at TIMESTAMP     NOT NULL,  -- shown from this moment on
    visible      BOOLEAN       NOT NULL DEFAULT TRUE
);
CREATE INDEX idx_portal_news_published ON portal_news (visible, published_at DESC);

CREATE TABLE portal_polls (
    id          BIGSERIAL    PRIMARY KEY,
    question_pt VARCHAR(200) NOT NULL,
    question_en VARCHAR(200) NOT NULL,
    active      BOOLEAN      NOT NULL DEFAULT FALSE,  -- the portal shows the newest active one
    created_at  TIMESTAMP    NOT NULL
);

CREATE TABLE portal_poll_options (
    id       BIGSERIAL    PRIMARY KEY,
    poll_id  BIGINT       NOT NULL REFERENCES portal_polls(id) ON DELETE CASCADE,
    label_pt VARCHAR(100) NOT NULL,
    label_en VARCHAR(100) NOT NULL,
    position INTEGER      NOT NULL
);
CREATE INDEX idx_portal_poll_options_poll ON portal_poll_options (poll_id, position);

-- One vote per account and poll; changing it rewrites the row. Nothing else about the voter is kept.
CREATE TABLE portal_poll_votes (
    id        BIGSERIAL PRIMARY KEY,
    poll_id   BIGINT    NOT NULL REFERENCES portal_polls(id) ON DELETE CASCADE,
    option_id BIGINT    NOT NULL REFERENCES portal_poll_options(id) ON DELETE CASCADE,
    user_id   BIGINT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    voted_at  TIMESTAMP NOT NULL,
    UNIQUE (poll_id, user_id)
);
CREATE INDEX idx_portal_poll_votes_option ON portal_poll_votes (poll_id, option_id);

-- What the portal opens with: the recent real news (published with the portal, the newest last) and the first poll
INSERT INTO portal_news (title_pt, title_en, body_pt, body_en, published_at, visible) VALUES
('Visual por deck', 'A look for each deck',
 'Cada deck salvo agora guarda o seu próprio visual: skin do herói, moldura, tabuleiro e título entram com ele na partida.',
 'Each saved deck now keeps its own look: hero skin, frame, board and title come with it into the match.',
 TIMESTAMP '2026-12-27 12:00:00', TRUE),
('Ranqueada com bots', 'Ranked with bots',
 'A fila da ranqueada não deixa ninguém esperando para sempre: depois de um tempo, um bot entra nas mesmas condições de um jogador.',
 'The ranked queue leaves nobody waiting forever: after a while, a bot steps in on the same terms as a player.',
 TIMESTAMP '2026-12-27 12:01:00', TRUE),
('Calabouço', 'The Dungeon',
 'O modo Calabouço chegou: desça andar após andar até a primeira derrota, com uma recompensa por andar e ranking próprio.',
 'The Dungeon mode is here: go down floor after floor until the first defeat, with one reward per floor and its own ranking.',
 TIMESTAMP '2026-12-27 12:02:00', TRUE),
('Bonecos 3D esculpidos', 'Carved 3D figures',
 'As unidades no campo ganharam bonecos 3D esculpidos a partir da própria arte pixel de cada carta, com pose, ataque e morte.',
 'The units on the board got 3D figures carved from each card''s own pixel art, with poses, attacks and deaths.',
 TIMESTAMP '2026-12-27 12:03:00', TRUE),
('Vozes dos heróis', 'The heroes'' voices',
 'Sir Godofredo, Zebedelfo e Dom Robinaldo agora falam no combate, em português e em inglês, com balões de fala.',
 'Sir Godofredo, Zebedelfo and Dom Robinaldo now speak in combat, in Portuguese and in English, with speech balloons.',
 TIMESTAMP '2026-12-27 12:04:00', TRUE);

INSERT INTO portal_polls (question_pt, question_en, active, created_at) VALUES
('O que você quer ver primeiro no NeverLucky?', 'What do you want to see first in NeverLucky?', TRUE, TIMESTAMP '2026-12-27 12:00:00');

INSERT INTO portal_poll_options (poll_id, label_pt, label_en, position)
SELECT p.id, o.label_pt, o.label_en, o.position
FROM portal_polls p
CROSS JOIN (VALUES
    ('Play Store', 'Play Store', 1),
    ('Steam', 'Steam', 2),
    ('Novas cartas', 'New cards', 3),
    ('Modo torneio', 'Tournament mode', 4),
    ('Skins lendárias', 'Legendary skins', 5)
) AS o(label_pt, label_en, position)
WHERE p.question_en = 'What do you want to see first in NeverLucky?';
