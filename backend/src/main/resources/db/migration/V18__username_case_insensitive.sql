-- One username is one account, whatever the capitals: "Admin" cannot exist beside "admin"
-- (AuthController.register already refuses it; this index also stops two sign-ups at the same time).
--
-- If the table already has names that repeat with other capitals, the index is NOT created and the
-- server starts anyway (a failed migration would keep it down). No account is deleted or renamed:
-- the warning goes to the log, and docs/OPERACAO.md says how to find the pairs and create the index
-- by hand after the owner decides what to do with them.
DO $$
DECLARE
    repeated BIGINT;
BEGIN
    SELECT count(*) INTO repeated
      FROM (SELECT lower(username) FROM users GROUP BY lower(username) HAVING count(*) > 1) AS pairs;

    IF repeated > 0 THEN
        RAISE WARNING 'V18: % username(s) repeat with other capitals; index ux_users_username_lower was not created (see docs/OPERACAO.md)', repeated;
    ELSE
        CREATE UNIQUE INDEX IF NOT EXISTS ux_users_username_lower ON users (lower(username));
    END IF;
END $$;
