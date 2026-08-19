-- Phase 3 controlled write-capability validation (P3-010/P3-011).
-- Unique index on externalReference: prevents duplicate ingestion of the
-- same external-system record, and doubles as the lookup index for it.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
CREATE UNIQUE INDEX IF NOT EXISTS p3_write_validation_records_external_ref_unique
  ON p3_write_validation_records ("externalReference");
