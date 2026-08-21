-- Emergency Architecture Phase 2: structured, queryable capability model.
-- Additive only. Connects to the canonical, production-verified
-- `organizations` table (migration 0026) -- no second organization graph.
-- Reusable outside the Emergency domain by design (any future feature
-- needing "what can this organization actually do" can read this table);
-- not an Emergency-only concept, per the approved architecture.

CREATE TABLE IF NOT EXISTS "capabilities" (
  "id" serial PRIMARY KEY,
  "key" varchar(64) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "description" text,
  -- Extensible grouping, not a fixed enum: medical/rescue/safeguarding/
  -- shelter/transport/etc. New groups require a data row, not a schema
  -- change or an application-code enum edit.
  "domainGroup" varchar(64) NOT NULL DEFAULT 'general',
  "isActive" boolean NOT NULL DEFAULT true,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "organization_capabilities" (
  "id" serial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
  "capabilityId" integer NOT NULL REFERENCES "capabilities"("id") ON DELETE RESTRICT,
  -- Static capability claim, provenance-aware -- deliberately NOT live
  -- capacity/operational status (that is a separate, time-bounded
  -- FactAssertion concept, a later phase; conflating the two here would
  -- repeat the exact "capability is not enough" mistake the architecture
  -- gate exists to prevent).
  "verificationStatus" varchar(32) NOT NULL DEFAULT 'unverified', -- 'unverified' | 'verified' | 'stale' | 'critical'
  "lastVerifiedAt" timestamp,
  "sourceName" varchar(255),
  "sourceUrl" varchar(512),
  "notes" text,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

-- A given organization may re-claim a capability after a prior claim was
-- retracted (isActive=false) without violating uniqueness -- same partial-
-- unique-index pattern already established in this schema (migration 0029).
CREATE UNIQUE INDEX IF NOT EXISTS "organization_capabilities_org_capability_active_unique"
  ON "organization_capabilities" ("organizationId", "capabilityId")
  WHERE "isActive" = true;

CREATE INDEX IF NOT EXISTS "organization_capabilities_capability_idx"
  ON "organization_capabilities" ("capabilityId") WHERE "isActive" = true;

-- Seed the capability VOCABULARY only (configuration data -- naming what a
-- capability is). This does NOT assert that any specific organization has
-- any of these capabilities; no organization_capabilities rows are seeded
-- here, since HAKI does not yet have a verified source for real per-
-- organization capability claims and fabricating one would violate the
-- "no fake data" rule. Idempotent: re-running this file inserts nothing
-- if the key already exists.
INSERT INTO "capabilities" ("key", "label", "description", "domainGroup")
SELECT v.key, v.label, v.description, v.domain_group
FROM (VALUES
  ('trauma_care', 'Trauma care', 'Emergency treatment for severe physical injury (road accidents, violence, falls).', 'medical'),
  ('pediatric_care', 'Pediatric care', 'Medical treatment specialized for infants and children.', 'medical'),
  ('burns_care', 'Burns care', 'Specialized treatment for burn injuries.', 'medical'),
  ('maternity_care', 'Maternity care', 'Childbirth and obstetric emergency care.', 'medical'),
  ('surgical_care', 'Surgical care', 'Emergency surgical intervention capability.', 'medical'),
  ('icu_care', 'Intensive care', 'ICU-level critical care capacity.', 'medical'),
  ('mental_health_care', 'Mental health / crisis care', 'Crisis counselling and mental-health emergency response.', 'medical'),
  ('gbv_response', 'GBV response', 'Gender-based-violence medical, legal, and psychosocial response.', 'safeguarding'),
  ('child_protection', 'Child protection', 'Statutory or specialized child-safeguarding response.', 'safeguarding'),
  ('shelter', 'Shelter / safe housing', 'Emergency or transitional safe housing capacity.', 'shelter'),
  ('technical_rescue', 'Technical rescue', 'Structural collapse, confined-space, or complex extraction rescue.', 'rescue'),
  ('water_rescue', 'Water rescue', 'Drowning response and water-based rescue.', 'rescue'),
  ('structural_fire_response', 'Structural fire response', 'Building/structure firefighting capability.', 'rescue'),
  ('ambulance_transport', 'Ambulance transport', 'Emergency patient transport capability.', 'transport'),
  ('police_response', 'Police / law-enforcement response', 'Active crime, threat, or security-emergency response authority.', 'safeguarding'),
  ('legal_aid', 'Legal aid', 'Free or subsidized legal assistance and representation.', 'legal'),
  ('missing_person_response', 'Missing-person response', 'Search, coordination, and case-management for missing persons.', 'safeguarding')
) AS v(key, label, description, domain_group)
WHERE NOT EXISTS (SELECT 1 FROM "capabilities" c WHERE c."key" = v.key);
