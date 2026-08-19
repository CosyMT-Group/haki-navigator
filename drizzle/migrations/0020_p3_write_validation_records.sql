-- Phase 3 controlled write-capability validation (P3-001/P3-002).
-- Isolated test artifact only — not a real application feature.
-- Safe to drop; no other table references this one.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
CREATE TABLE IF NOT EXISTS p3_write_validation_records (
  id SERIAL PRIMARY KEY,
  "externalReference" VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  metadata JSON,
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE p3_write_validation_records IS
  'HAKI Navigator Phase 3 controlled write-capability validation artifact. Not a real application feature. Safe to drop.';
