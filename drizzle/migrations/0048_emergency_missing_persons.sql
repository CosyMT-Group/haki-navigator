-- Emergency Architecture: Missing Persons.
-- Same Architecture Decision Gate pattern as 0034-0047.
--
-- Four tables, deliberately kept together: a missing_person_case (someone
-- whose identity is known but whereabouts is not) and a found_person_case
-- (someone physically present but whose identity is uncertain) are mirror
-- concepts that only matter in relation to each other via candidate
-- matches and, eventually, a reunification.
--
-- Both case tables reference an existing incident_subjects row (0041) --
-- a missing/found person case is a further-specialized record about a
-- subject that already exists in the incident model, not a parallel
-- person-tracking system.
--
-- missing_person_candidate_matches has NO algorithmic scoring column and
-- no automatic-match mechanism of any kind -- this codebase has no face-
-- matching or identity-resolution capability, and the checklist is
-- explicit: "No autonomous facial identification exists. Candidate
-- matching is human-reviewed." Every row is created by a human explicitly
-- naming both cases (server/routers/emergency.ts), reviewed by a human,
-- and a rejected match is never deleted -- retained for audit by design
-- (no delete procedure exists for this table).
--
-- reunifications.verifiedByUserId is NOT NULL with ON DELETE RESTRICT --
-- a reunification without a real, permanently-attributable human verifier
-- cannot exist in this schema, matching "reunification requires proper
-- verification." guardianVerifiedByUserId is nullable but is enforced as
-- required at the application layer specifically when the missing-person
-- case is isMinor -- "guardian verification exists where required," not
-- unconditionally.
--
-- Duplicate cases merge via mergedIntoId (self-reference on each case
-- table) -- the original row is never deleted, only marked 'merged' and
-- pointed at its canonical case, matching "duplicate cases can be merged
-- safely."
--
-- Deliberately NOT done here: no public read of these tables at all --
-- "missing-person cases are not directly exposed to public search." Any
-- public-facing missing-person information goes through public_alerts
-- (0046), a separately curated, approved derivative, exactly as it
-- already does for every other Emergency public-facing surface.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not. It also has no
-- awareness of quoted strings for comment-stripping -- never put "--"
-- inside an actual SQL string literal either.

CREATE TABLE IF NOT EXISTS "missing_person_cases" (
  "id" serial PRIMARY KEY,
  "incidentSubjectId" integer NOT NULL REFERENCES "incident_subjects"("id") ON DELETE CASCADE,
  "reportedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "fullName" text,
  "description" text,
  "lastSeenDescription" text,
  "lastSeenAt" timestamp,
  "isMinor" boolean NOT NULL DEFAULT false,
  "guardianUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'open', -- 'open' | 'candidate_matched' | 'reunified' | 'closed' | 'merged'
  "mergedIntoId" integer REFERENCES "missing_person_cases"("id") ON DELETE SET NULL,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "missing_person_cases_subject_idx" ON "missing_person_cases" ("incidentSubjectId");

CREATE TABLE IF NOT EXISTS "found_person_cases" (
  "id" serial PRIMARY KEY,
  "incidentSubjectId" integer NOT NULL REFERENCES "incident_subjects"("id") ON DELETE CASCADE,
  "foundByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "description" text,
  "foundLocationDescription" text,
  "foundAt" timestamp,
  "isMinor" boolean NOT NULL DEFAULT false,
  "status" text NOT NULL DEFAULT 'open', -- 'open' | 'candidate_matched' | 'reunified' | 'closed' | 'merged'
  "mergedIntoId" integer REFERENCES "found_person_cases"("id") ON DELETE SET NULL,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "found_person_cases_subject_idx" ON "found_person_cases" ("incidentSubjectId");

CREATE TABLE IF NOT EXISTS "missing_person_candidate_matches" (
  "id" serial PRIMARY KEY,
  "missingPersonCaseId" integer NOT NULL REFERENCES "missing_person_cases"("id") ON DELETE CASCADE,
  "foundPersonCaseId" integer NOT NULL REFERENCES "found_person_cases"("id") ON DELETE CASCADE,
  "suggestedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "matchNotes" text,
  "status" text NOT NULL DEFAULT 'pending', -- 'pending' | 'confirmed' | 'rejected'
  "reviewedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "reviewedAt" timestamp,
  "rejectionReason" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "candidate_matches_missing_case_idx" ON "missing_person_candidate_matches" ("missingPersonCaseId");
CREATE INDEX IF NOT EXISTS "candidate_matches_found_case_idx" ON "missing_person_candidate_matches" ("foundPersonCaseId");

CREATE TABLE IF NOT EXISTS "reunifications" (
  "id" serial PRIMARY KEY,
  "missingPersonCaseId" integer NOT NULL REFERENCES "missing_person_cases"("id") ON DELETE CASCADE,
  "foundPersonCaseId" integer NOT NULL REFERENCES "found_person_cases"("id") ON DELETE CASCADE,
  "candidateMatchId" integer REFERENCES "missing_person_candidate_matches"("id") ON DELETE SET NULL,
  "verifiedByUserId" integer NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "guardianVerifiedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "reunifiedAt" timestamp NOT NULL DEFAULT now(),
  "notes" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "reunifications_missing_case_idx" ON "reunifications" ("missingPersonCaseId");
CREATE INDEX IF NOT EXISTS "reunifications_found_case_idx" ON "reunifications" ("foundPersonCaseId");

ALTER TABLE "missing_person_cases" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "found_person_cases" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "missing_person_candidate_matches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reunifications" ENABLE ROW LEVEL SECURITY;
