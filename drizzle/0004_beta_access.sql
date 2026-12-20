CREATE TABLE IF NOT EXISTS beta_access (
 email TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected','revoked')),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
