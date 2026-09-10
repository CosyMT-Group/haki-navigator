-- Emergency Architecture, phase 6: idempotent incident reporting, the
-- server-side precondition for a real offline-first submission queue
-- (Section 19). A citizen on poor connectivity may retry the same
-- "Report to HAKI" tap multiple times without knowing whether the first
-- attempt actually reached the server -- without an idempotency key, a
-- retry creates a second, duplicate incident. This mirrors migration
-- 0052's own institutional_reports_idempotency_unique precedent exactly:
-- a nullable key, a partial unique index, and an application-layer
-- "same key returns the same row" check (server/routers/emergency.ts
-- reportIncident) -- never a fabricated dedup heuristic based on
-- timestamp/description similarity.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character, and strips
-- a literal double-hyphen to end-of-line even inside a quoted string
-- literal. Do not put a semicolon or a literal double-hyphen inside any
-- string value in this file.

ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "idempotencyKey" text;

CREATE UNIQUE INDEX IF NOT EXISTS "incidents_idempotency_unique"
  ON "incidents" ("idempotencyKey")
  WHERE "idempotencyKey" IS NOT NULL;
