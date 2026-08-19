-- Phase 3 controlled write-capability validation (P3-007/P3-008, corrected
-- P3-017 for idempotency).
-- Optional FK from the isolated Phase 3 test table to public.users.
-- SET NULL (not CASCADE, unlike this repo's other 2 FKs) because this is
-- an optional "associated user" reference, not an ownership dependency --
-- deleting a real user account should not silently delete test artifacts.
--
-- IDEMPOTENCY NOTE: PostgreSQL has no native ADD CONSTRAINT IF NOT EXISTS.
-- A DO $$ ... $$ guard is NOT usable in this file: the PGlite dev/test
-- migration runner and autoMigrateDatabase() in server/db.ts both split
-- statements on a bare semicolon with no awareness of $$ blocks, and would
-- shred a DO block into invalid fragments. Drop-then-add with two flat
-- top-level statements is safe under that splitter and fully idempotent.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
ALTER TABLE p3_write_validation_records ADD COLUMN IF NOT EXISTS "userId" INTEGER;

ALTER TABLE p3_write_validation_records DROP CONSTRAINT IF EXISTS p3_write_validation_records_user_id_fkey;

ALTER TABLE p3_write_validation_records
  ADD CONSTRAINT p3_write_validation_records_user_id_fkey
  FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE SET NULL;
