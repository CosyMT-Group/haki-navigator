-- Emergency Architecture: Institutional Reporting & Reference Layer.
-- Same Architecture Decision Gate pattern as 0034-0050: additive only,
-- idempotent (CREATE TABLE IF NOT EXISTS / WHERE NOT EXISTS), no destructive
-- change to any existing table.
--
-- Real, sourced investigation (Kenyan NPS/DCI/legal-sector material) before
-- writing this file established: an OB (Occurrence Book) entry is a
-- reporting/audit-anchor record at a SPECIFIC STATION, determined by where
-- the incident occurred, not distance, not the reporter's location. An OB
-- number never implies a case, investigation, prosecution, or verdict. Real
-- OB digitization today (NPS e-OB, launched at Kasarani, phased rollout per
-- 2023/2025 government reporting) is INTERNAL station tooling, not a
-- citizen- or third-party-facing API -- there is no real integration to
-- point at yet. Numbering format, amendment rules, duplicate handling, and
-- inter-station transfer mechanics are genuinely unconfirmed by any
-- authoritative source found, and are therefore never hard-coded here as if
-- real -- the simulator below builds its own explicitly-non-official
-- reference format instead of guessing at NPS's real one.
--
-- CRITICAL ARCHITECTURAL PRINCIPLE (do not violate when extending this):
-- there is no "Incident.obNumber" field anywhere, and never should be. An
-- institutional report -- police OB or otherwise -- belongs to the specific
-- incident_dimension it concerns (e.g. the theft/crime dimension), never to
-- the whole incident. One incident (e.g. "robbed and stabbed") can have a
-- medical dimension that never touches this table at all, alongside a
-- crime dimension that does.
--
-- Two new tables, not five, deliberately. The originally-sketched
-- PoliceReport/OBRegistration/OBReference concepts are real, but do not
-- each need their own table:
--   - institution-specific structured fields (for police: complainant,
--     station, nature of offence, ...) live in institutional_reports'
--     own "reportPackage" jsonb, keyed by institutionType. This is what
--     keeps the outer table genuinely institution-agnostic -- a hospital's
--     reportPackage shape differs from a police one, but the outer
--     lifecycle (draft -> submitted -> acknowledged -> registered ->
--     rejected/transferred -> closed) is the same real shape both need,
--     including for police (OBRegistration's lifecycle is this table's
--     status column, not a separate table).
--   - external_references generalizes OBReference: any institution's
--     returned reference (an OB number, a hospital admission reference, a
--     court case reference later) is the same shape -- authority,
--     reference type, reference value, official/simulated, environment,
--     issued at. A police OB is the first populated specialization, not a
--     police-only table.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character, and strips
-- "--" to end-of-line even inside a quoted string literal. Do not put a
-- semicolon or a literal "--" inside any string value in this file.

CREATE TABLE IF NOT EXISTS "institutional_reports" (
  "id" serial PRIMARY KEY,
  "dimensionId" integer NOT NULL REFERENCES "incident_dimensions"("id") ON DELETE CASCADE,
  -- 'police' is the first real specialization. Deliberately free text, not
  -- an enum, so a future hospital/child-protection/gbv-referral/fire-rescue/
  -- disaster-authority specialization never requires a schema migration --
  -- only a new adapter and a new reportPackage shape convention.
  "institutionType" text NOT NULL,
  "targetInstitutionName" text,
  -- Real Kenyan jurisdiction rule (sourced above): responsibility is
  -- determined by where the incident occurred, never by distance or the
  -- reporter's own location. Nullable and honestly "unknown" when HAKI has
  -- no real station-level directory to resolve against -- never invented.
  "targetJurisdiction" text,
  "routingReason" text,
  "routingConfidence" text NOT NULL DEFAULT 'unknown', -- 'confirmed' | 'estimated' | 'unknown'
  -- HAKI's own pre-submission workflow decision, distinct from the
  -- institutional lifecycle below -- never an invented official NPS state,
  -- always honestly labeled as HAKI's own recommendation, not NPS's.
  "eligibilityStatus" text NOT NULL DEFAULT 'not_required', -- 'not_required' | 'recommended' | 'requested'
  -- Institutional submission lifecycle -- the real shape every institution
  -- type shares (this is what "OBRegistration" collapses into for police).
  "status" text NOT NULL DEFAULT 'draft', -- 'draft' | 'offline_pending' | 'submitted' | 'acknowledged' | 'registered' | 'rejected' | 'transferred' | 'closed'
  -- The structured report package -- reuses HAKI's own already-captured
  -- incident/subject/dimension data by reference (Section 13's explicit
  -- "do not duplicate the citizen's story" requirement), plus whatever
  -- institution-specific fields that data doesn't cover. Shape is a
  -- documented convention per institutionType, not a rigid column set.
  "reportPackage" json NOT NULL DEFAULT '{}',
  "adapterName" text NOT NULL, -- e.g. 'SIMULATED_POLICE' | 'NPS' (future)
  "submittedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "submittedAt" timestamp,
  "acknowledgedAt" timestamp,
  "closedAt" timestamp,
  "rejectionReason" text,
  "retryCount" integer NOT NULL DEFAULT 0,
  -- Idempotency key for duplicate-retry prevention (Section 15, Scenario 1:
  -- "same person retries the same HAKI police submission" must never create
  -- a second institutional_reports row for the same submission attempt).
  "idempotencyKey" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "institutional_reports_idempotency_unique"
  ON "institutional_reports" ("dimensionId", "idempotencyKey")
  WHERE "idempotencyKey" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "institutional_reports_dimension_idx"
  ON "institutional_reports" ("dimensionId");

CREATE TABLE IF NOT EXISTS "external_references" (
  "id" serial PRIMARY KEY,
  "institutionalReportId" integer NOT NULL REFERENCES "institutional_reports"("id") ON DELETE CASCADE,
  -- Explicit, non-negotiable source-of-truth tag (Section 9/10). A
  -- simulated reference must never be structurally indistinguishable from
  -- a real one -- authority names the issuing system, isOfficial and
  -- environment are redundant-on-purpose so no single dropped field could
  -- ever let a simulated reference silently read as official.
  "authority" text NOT NULL, -- 'HAKI_POLICE_SIMULATOR' | 'NPS' (future) | ...
  "referenceType" text NOT NULL, -- 'OB_NUMBER' | 'ADMISSION_REFERENCE' | 'CASE_REFERENCE' | ...
  "referenceValue" text NOT NULL,
  "isOfficial" boolean NOT NULL DEFAULT false,
  "environment" text NOT NULL DEFAULT 'simulation', -- 'simulation' | 'production'
  "issuedAt" timestamp NOT NULL DEFAULT now(),
  "expiresAt" timestamp,
  "provenance" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "external_references_report_idx"
  ON "external_references" ("institutionalReportId");

-- A namespace-separation guard, not just documentation: a real NPS
-- reference (isOfficial = true) can never simultaneously be authored by the
-- simulator's own authority name. Reference-value collision avoidance is
-- also structural, not just conventional -- see the simulator's own
-- generation logic (server/institutionalReporting/simulatedPoliceAdapter.ts)
-- for the actual namespace-separated prefix.
ALTER TABLE "external_references"
  ADD CONSTRAINT "external_references_simulated_authority_check"
  CHECK (NOT ("isOfficial" = true AND "authority" = 'HAKI_POLICE_SIMULATOR'));

ALTER TABLE "institutional_reports" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "external_references" ENABLE ROW LEVEL SECURITY;

-- Additive-only: two new scenarios under the existing 'criminal_security'
-- dimension type (migration 0039). Neither theft nor robbery existed in the
-- scenario vocabulary before this file -- the Section 16 acceptance test
-- ("robbed and stabbed") has no scenario to attach the crime dimension to
-- without this. Resolved by dimension-key join, same idempotent pattern
-- 0035/0039 already established.
INSERT INTO "emergency_scenarios" ("key", "label", "description", "dimensionTypeId")
SELECT v.key, v.label, v.description, dt."id"
FROM (VALUES
  ('theft', 'Theft', 'Property has been stolen without direct confrontation or violence against the victim.', 'criminal_security'),
  ('robbery', 'Robbery', 'Property has been stolen through force, threat, or violence against the victim.', 'criminal_security')
) AS v(key, label, description, dimension_key)
JOIN "emergency_dimension_types" dt ON dt."key" = v.dimension_key
WHERE NOT EXISTS (SELECT 1 FROM "emergency_scenarios" s WHERE s."key" = v.key);
