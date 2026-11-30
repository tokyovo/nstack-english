-- Failed sign-ins are now counted per email and client address (10 per 15
-- minutes), and per address over all emails (100 per 15 minutes), so someone
-- who knows a learner's email can no longer lock the learner out from another
-- address. Rows from before this migration have address '' and age out within
-- 15 minutes; they count only for that empty address.

ALTER TABLE signin_failures ADD COLUMN address TEXT NOT NULL DEFAULT '';
DROP INDEX IF EXISTS signin_failures_email;
CREATE INDEX IF NOT EXISTS signin_failures_email_address ON signin_failures (email, address, failed_at);
CREATE INDEX IF NOT EXISTS signin_failures_address ON signin_failures (address, failed_at);
CREATE INDEX IF NOT EXISTS signin_failures_failed_at ON signin_failures (failed_at);
