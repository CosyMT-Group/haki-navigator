-- Phase 3 controlled write-capability validation (P3-004/P3-005).
-- Adds an optional free-text field to the isolated Phase 3 test table.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
ALTER TABLE p3_write_validation_records ADD COLUMN IF NOT EXISTS description TEXT;
