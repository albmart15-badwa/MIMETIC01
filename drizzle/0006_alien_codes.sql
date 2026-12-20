CREATE TABLE IF NOT EXISTS alien_codes (
 id TEXT PRIMARY KEY NOT NULL,
 code_hash TEXT NOT NULL UNIQUE,
 studio_id TEXT NOT NULL,
 target_email TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL,
 expires_at TEXT NOT NULL,
 revoked INTEGER NOT NULL DEFAULT 0,
 used_email TEXT NOT NULL DEFAULT '',
 used_at TEXT NOT NULL DEFAULT '',
 redemption_id TEXT NOT NULL DEFAULT ''
);
