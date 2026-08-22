-- Emergency Architecture: Child Protection cross-cutting fields.
-- Same Architecture Decision Gate pattern as 0034-0048.
--
-- The checklist is explicit: "Child status is cross-cutting, not merely
-- another emergency category." Until this migration, isMinor/guardian
-- only existed inside missing_person_cases/found_person_cases (0048) --
-- meaning a child subject with, say, a medical or criminal_security
-- dimension and no missing-person angle had no way to be flagged as a
-- minor at all. This adds "isMinor"/"guardianUserId" directly to
-- incident_subjects (0041), the one place every Emergency subject
-- already passes through regardless of scenario or dimension.
--
-- Application-layer enforcement (server/routers/emergency.ts) built on
-- top of these columns:
--   * A guardianUserId now grants the same incident-management standing
--     assertCanManageIncident already gives an owner/admin/active
--     responder -- "guardian relationship can be represented" and
--     "safeguarding rules are enforceable," not merely stored.
--   * draftPublicAlert/approvePublicAlert refuse to create or publish an
--     alert whose dimension is 'gbv' -- the checklist's own precise rule
--     (missing children DO get public alerts in reality, gated by the
--     existing approval workflow -- GBV specifically must never, for
--     victim safety). Not a blanket ban on alerts touching a minor.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not. It also has no
-- awareness of quoted strings for comment-stripping -- never put "--"
-- inside an actual SQL string literal either.

ALTER TABLE "incident_subjects" ADD COLUMN IF NOT EXISTS "isMinor" boolean NOT NULL DEFAULT false;
ALTER TABLE "incident_subjects" ADD COLUMN IF NOT EXISTS "guardianUserId" integer REFERENCES "users"("id") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "incident_subjects_guardian_idx"
  ON "incident_subjects" ("guardianUserId") WHERE "guardianUserId" IS NOT NULL;
