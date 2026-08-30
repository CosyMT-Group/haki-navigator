-- Canonical Global Organizations Architecture -- Stage 1 (Schema).
--
-- Permanent rule going forward: one real-world organization = one canonical
-- row in `organizations`. Specialized profile tables (business_profiles,
-- ckm_organisations, institutions) are extensions of that identity, not
-- competing identity systems -- an organization may legitimately have zero,
-- one, or several of them (a state corporation with government AND business
-- characteristics; a university hospital with institutional, healthcare,
-- research, and commercial characteristics). No cross-table exclusivity
-- constraint is added here; migration 0029's existing per-table partial
-- unique index on organizationId is left exactly as-is (it only guarantees
-- at most one row *within* a given profile table per organization, which is
-- correct and unrelated to cross-table multiplicity).
--
-- Purely additive: no existing table, column, or constraint is touched or
-- dropped. organizationId FKs on the new tables are NOT NULL from the start
-- (unlike the legacy profile tables) since these are new tables with no
-- pre-existing orphaned rows to accommodate.
--
-- Deliberately NOT included here (sequenced as later, separate work per the
-- approved plan): generalizing organization_sector_taxonomy into a
-- multi-scheme classification_schemes/taxonomy_nodes model with ltree --
-- organization_classifications below references the EXISTING
-- organization_sector_taxonomy table directly, which already fully supports
-- the immediate need (many-to-many classification, resolving the legacy/new
-- sector FK disagreements) without the added risk of an ltree migration on
-- the identity-critical path.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- An IMMUTABLE wrapper is required because Postgres classifies unaccent()
-- itself as STABLE (dictionary-lookup dependent), which a GENERATED STORED
-- column expression rejects. Pinning the dictionary name explicitly makes
-- this safe and is the standard, widely-used pattern for this exact case.
CREATE OR REPLACE FUNCTION immutable_unaccent(text) RETURNS text AS $$
  SELECT unaccent('unaccent', $1);
$$ LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT;

ALTER TABLE organizations ADD COLUMN IF NOT EXISTS "publicId" uuid NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS organizations_public_id_unique ON organizations ("publicId");

-- "active" | "merged" | "inactive" -- lets a duplicate be retired (Part 12
-- of the plan) without ever hard-deleting a canonical organization row.
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS "status" varchar(24) NOT NULL DEFAULT 'active';

-- jurisdiction_administrative_levels is currently flat (county/region/
-- province all tagged with a string `level`, no nesting). Additive parentId
-- enables County -> Sub-county -> Ward for Kenya and an equivalent depth for
-- any future jurisdiction, with no new table.
ALTER TABLE jurisdiction_administrative_levels ADD COLUMN IF NOT EXISTS "parentId" integer REFERENCES jurisdiction_administrative_levels(id) ON DELETE SET NULL;

-- ─── Names & Aliases ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS organization_names (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "nameText" varchar(255) NOT NULL,
  "normalizedName" varchar(255) GENERATED ALWAYS AS (lower(immutable_unaccent("nameText"))) STORED,
  "nameType" varchar(32) NOT NULL DEFAULT 'alias', -- legal | trading | acronym | alias | former | local_translation
  "languageCode" varchar(8) NOT NULL DEFAULT 'en',
  "isPrimary" boolean NOT NULL DEFAULT false,
  "validFrom" timestamp,
  "validTo" timestamp,
  "sourceId" integer,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS organization_names_primary_unique ON organization_names ("organizationId") WHERE "isPrimary" = true;
CREATE INDEX IF NOT EXISTS organization_names_org_idx ON organization_names ("organizationId");
CREATE INDEX IF NOT EXISTS organization_names_normalized_idx ON organization_names ("normalizedName");
CREATE INDEX IF NOT EXISTS organization_names_normalized_trgm ON organization_names USING gin ("normalizedName" gin_trgm_ops);

-- ─── Classifications (many-to-many against the existing sector taxonomy) ───
CREATE TABLE IF NOT EXISTS organization_classifications (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "taxonomyNodeId" integer NOT NULL REFERENCES organization_sector_taxonomy(id) ON DELETE CASCADE,
  "isPrimary" boolean NOT NULL DEFAULT false,
  "confidence" varchar(16),
  "classifiedBy" varchar(32) NOT NULL DEFAULT 'system',
  "classifiedAt" timestamp DEFAULT now() NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS organization_classifications_unique ON organization_classifications ("organizationId", "taxonomyNodeId");
CREATE INDEX IF NOT EXISTS organization_classifications_org_idx ON organization_classifications ("organizationId");
CREATE INDEX IF NOT EXISTS organization_classifications_node_idx ON organization_classifications ("taxonomyNodeId");
CREATE UNIQUE INDEX IF NOT EXISTS organization_classifications_primary_unique ON organization_classifications ("organizationId") WHERE "isPrimary" = true;

-- ─── Locations ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS organization_locations (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "locationType" varchar(32) NOT NULL DEFAULT 'branch', -- headquarters | registered_office | branch | regional_office | county_office | service_centre | campus | facility | operational_site
  "addressLine1" text,
  "addressLine2" text,
  "city" varchar(128),
  "administrativeAreaId" integer REFERENCES jurisdiction_administrative_levels(id) ON DELETE SET NULL,
  "countryJurisdictionId" integer REFERENCES jurisdictions(id) ON DELETE SET NULL,
  "postalCode" varchar(32),
  "latitude" decimal(10,7),
  "longitude" decimal(10,7),
  "isPrimary" boolean NOT NULL DEFAULT false,
  "sourceId" integer,
  "verificationStatus" varchar(32) NOT NULL DEFAULT 'unverified',
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS organization_locations_org_idx ON organization_locations ("organizationId");
CREATE INDEX IF NOT EXISTS organization_locations_area_idx ON organization_locations ("administrativeAreaId");

-- ─── Organization jurisdictions (legal / operational / service / regulatory /
--     incorporation coverage -- distinct from organization_locations, which
--     is physical presence, and from organization_jurisdictional_presences,
--     which already models legal registration presence) ────────────────────
CREATE TABLE IF NOT EXISTS organization_jurisdiction_coverage (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "jurisdictionId" integer NOT NULL REFERENCES jurisdictions(id) ON DELETE CASCADE,
  "coverageType" varchar(32) NOT NULL, -- legal | operational | service | regulatory | incorporation
  "sourceId" integer,
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS organization_jurisdiction_coverage_unique ON organization_jurisdiction_coverage ("organizationId", "jurisdictionId", "coverageType");

-- ─── Relationships (directional graph, replacing bare parent pointers) ─────
CREATE TABLE IF NOT EXISTS organization_relationships (
  id bigserial PRIMARY KEY,
  "fromOrganizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "toOrganizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "relationshipType" varchar(32) NOT NULL, -- parent_of | child_of | owns | owned_by | regulates | regulated_by | supervises | supervised_by | licenses | licensed_by | accredits | accredited_by | partners_with | member_of | subsidiary_of | successor_of | predecessor_of | affiliated_with | merged_into
  "validFrom" timestamp,
  "validTo" timestamp,
  "sourceId" integer,
  "confidence" varchar(16),
  "notes" text,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT organization_relationships_not_self CHECK ("fromOrganizationId" <> "toOrganizationId")
);
CREATE UNIQUE INDEX IF NOT EXISTS organization_relationships_unique ON organization_relationships ("fromOrganizationId", "toOrganizationId", "relationshipType");
CREATE INDEX IF NOT EXISTS organization_relationships_from_idx ON organization_relationships ("fromOrganizationId");
CREATE INDEX IF NOT EXISTS organization_relationships_to_idx ON organization_relationships ("toOrganizationId");

-- ─── Services ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS organization_services (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "serviceName" varchar(255) NOT NULL,
  "description" text,
  "taxonomyNodeId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL,
  "locationId" integer REFERENCES organization_locations(id) ON DELETE SET NULL,
  "deliveryChannel" varchar(32) NOT NULL DEFAULT 'in_person', -- in_person | online | phone | hybrid
  "sourceId" integer,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS organization_services_org_idx ON organization_services ("organizationId");

-- ─── Contacts (normalized, optionally attached to a specific location) ─────
CREATE TABLE IF NOT EXISTS organization_contacts (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "locationId" integer REFERENCES organization_locations(id) ON DELETE SET NULL,
  "contactType" varchar(24) NOT NULL, -- phone | whatsapp | email | website | social | emergency
  "value" text NOT NULL,
  "label" varchar(128),
  "isPrimary" boolean NOT NULL DEFAULT false,
  "verificationStatus" varchar(32) NOT NULL DEFAULT 'unverified',
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS organization_contacts_org_idx ON organization_contacts ("organizationId");

-- ─── Verifications (append-only history, not a single overwritten status) ──
CREATE TABLE IF NOT EXISTS organization_verifications (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "verificationType" varchar(32) NOT NULL, -- identity | registration | address | ownership | regulatory_license
  "status" varchar(32) NOT NULL DEFAULT 'unverified',
  "verifiedBy" varchar(32), -- system | admin | third_party_registry | self_attested
  "verifiedAt" timestamp,
  "expiresAt" timestamp,
  "evidenceRef" text,
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS organization_verifications_org_idx ON organization_verifications ("organizationId");

-- ─── Source provenance (field-level, not just row-level) ───────────────────
CREATE TABLE IF NOT EXISTS organization_sources (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "fieldName" varchar(64),
  "sourceType" varchar(32) NOT NULL, -- seed | admin_entered | self_submitted | government_registry_import | user_correction | web_research
  "sourceReference" text,
  "confidence" varchar(16),
  "recordedAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS organization_sources_org_idx ON organization_sources ("organizationId");

-- ─── External identifiers (open vocabulary -- no new column per country) ───
CREATE TABLE IF NOT EXISTS organization_identifiers (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "identifierType" varchar(64) NOT NULL,
  "identifierValue" varchar(255) NOT NULL,
  "issuer" varchar(255),
  "jurisdictionId" integer REFERENCES jurisdictions(id) ON DELETE SET NULL,
  "validFrom" timestamp,
  "validTo" timestamp,
  "isPrimary" boolean NOT NULL DEFAULT false,
  "verificationStatus" varchar(32) NOT NULL DEFAULT 'unverified',
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS organization_identifiers_org_idx ON organization_identifiers ("organizationId");
CREATE UNIQUE INDEX IF NOT EXISTS organization_identifiers_verified_unique ON organization_identifiers ("identifierType", "identifierValue", "jurisdictionId") WHERE "verificationStatus" = 'verified';

-- ─── Migration support: merge mapping -- never hard-delete a retired org ───
CREATE TABLE IF NOT EXISTS organization_merge_map (
  id bigserial PRIMARY KEY,
  "retiredOrganizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "canonicalOrganizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "reason" text,
  "mergedAt" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT organization_merge_map_not_self CHECK ("retiredOrganizationId" <> "canonicalOrganizationId")
);
CREATE UNIQUE INDEX IF NOT EXISTS organization_merge_map_retired_unique ON organization_merge_map ("retiredOrganizationId");

-- ─── Migration support: ambiguous case review queue -- never silently guessed ─
CREATE TABLE IF NOT EXISTS organization_dedup_review (
  id bigserial PRIMARY KEY,
  "subjectTable" varchar(32) NOT NULL,
  "subjectId" integer NOT NULL,
  "candidateOrganizationIds" json,
  "reason" text NOT NULL,
  "confidenceScore" real,
  "status" varchar(24) NOT NULL DEFAULT 'pending', -- pending | resolved | rejected
  "resolvedBy" integer,
  "resolvedAt" timestamp,
  "resolutionNotes" text,
  "createdAt" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS organization_dedup_review_status_idx ON organization_dedup_review ("status");
