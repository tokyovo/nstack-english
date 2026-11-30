-- Failed sign-ins are now counted per email and client address (10 per 15
-- minutes), and per email over all addresses (50 per 15 minutes, applied only
-- to addresses the learner has not used), so someone who knows a learner's
-- email can no longer lock the learner out. Rows from before this migration
-- have address '' and age out within 15 minutes.

ALTER TABLE signin_failures ADD COLUMN address TEXT NOT NULL DEFAULT '';
DROP INDEX IF EXISTS signin_failures_email;
CREATE INDEX IF NOT EXISTS signin_failures_email_address ON signin_failures (email, address, failed_at);
CREATE INDEX IF NOT EXISTS signin_failures_failed_at ON signin_failures (failed_at);

-- Client addresses an account signed up or signed in from, for 90 days after
-- the last time: these are never refused by the per-email limit.
CREATE TABLE IF NOT EXISTS signin_known (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  address TEXT NOT NULL,
  seen_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, address)
);
CREATE INDEX IF NOT EXISTS signin_known_seen_at ON signin_known (seen_at);
