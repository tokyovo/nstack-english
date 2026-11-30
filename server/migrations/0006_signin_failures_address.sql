-- Failed sign-ins are now counted per email and per client: a device token the
-- account signed in with before ('device:<hash>'), or else the client address.
-- 10 per email and client per 15 minutes; and 20 per email over all clients
-- without such a token, past which only devices the account knows may try.
-- Someone who knows a learner's email can therefore never lock the learner
-- out of a device they have signed in on. Rows from before this migration have
-- address '' and age out within 15 minutes.

ALTER TABLE signin_failures ADD COLUMN address TEXT NOT NULL DEFAULT '';
DROP INDEX IF EXISTS signin_failures_email;
CREATE INDEX IF NOT EXISTS signin_failures_email_address ON signin_failures (email, address, failed_at);
CREATE INDEX IF NOT EXISTS signin_failures_failed_at ON signin_failures (failed_at);

-- Devices an account signed up or signed in on (sha256 of the device token the
-- server gave them), for 180 days after the last time.
CREATE TABLE IF NOT EXISTS signin_devices (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  device_hash TEXT NOT NULL,
  seen_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, device_hash)
);
CREATE INDEX IF NOT EXISTS signin_devices_seen_at ON signin_devices (seen_at);
