-- Recreated on every draw: running a new draw wipes the old one.
DROP TABLE IF EXISTS draws;
CREATE TABLE draws (
  token_hash  TEXT PRIMARY KEY,           -- SHA-256 of the secret in the person's link
  giver       TEXT NOT NULL,
  recipient   TEXT NOT NULL,
  device_hash TEXT,                       -- SHA-256 of the device that claimed it (NULL = unclaimed)
  claimed_at  TEXT,
  wrong_names INTEGER NOT NULL DEFAULT 0
);
