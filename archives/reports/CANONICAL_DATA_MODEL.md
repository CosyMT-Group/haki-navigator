# HAKI Navigator — Canonical Data Model

**Status:** Authoritative. Established by the Stage 2 Canonical Architecture Remediation (2026-08-24), on the evidence base of `CANONICAL_DATA_ARCHITECTURE_FORENSIC_REPORT.md` (Stage 1, read-only investigation).

This document is the single source of truth for "what is the real HAKI organization/business/service/location/taxonomy/journey data model." If another document in this repository (including `DATABASE_ARCHITECTURE_CONSTITUTION.md`, which predates the current Postgres/Supabase/Drizzle stack and describes a MySQL/MariaDB design that was never built) disagrees with this file, **this file wins for the organization-identity domain.**

---

## 1. Canonical Organization Spine

```
                    public.organizations   (3,358 rows, integer PK, serial)
                              │
                       organization_id
                              │
        ┌─────────────────────┼──────────────────────┐
        │                     │                      │
        ▼                     ▼                      ▼
 business_profiles       institutions          ckm_organisations
  (3,278 rows)              (46 rows)               (34 rows)
        │
        ├── business_service_offerings (39 rows)
        ├── business_locations (1 row)
        ├── business_content_provenance
        └── organization_sector_taxonomy (415 rows, via sectorCategoryId/sectorSubcategoryId)
```

- **Canonical Organization Identity:** `public.organizations`
- **Canonical Organization ID:** `organizations.id` (`integer`, `serial`)
- **Domain extensions** (each FK'd to `organizations.id`, verified live): `business_profiles`, `institutions`, `ckm_organisations`, `service_partners` (FK exists, not yet backfilled — see §7).

No table other than `public.organizations` may be treated as an organization master. `ckm.organizations` (uuid PK, 0 rows, zero code references) is **not** the canonical organization table — do not confuse it with `public.ckm_organisations`, which is real and live.

## 2. Domain Models

| Domain | Canonical source | Relationship |
|---|---|---|
| Business profile | `public.business_profiles` | `organizationId → organizations.id` |
| Institution profile | `public.institutions` | `organizationId → organizations.id` |
| Government/regulatory profile | `public.ckm_organisations` | `organizationId → organizations.id` |
| Location | `public.business_locations` | real but thin (1 row); no competing populated model exists |
| Service | `public.business_service_offerings` (general) + `public.capabilities`/`organization_capabilities` (Emergency-specific) | `organizationId → organizations.id` |
| Contact | Columns directly on `organizations`/`business_profiles`; `public.emergency_contacts` for the hotline directory | n/a |
| Taxonomy — organization sector | `public.organization_sector_taxonomy` (415 rows) | `business_profiles.sectorCategoryId` / `sectorSubcategoryId` |
| Taxonomy — citizen situation | `public.taxonomy_categories` (199 rows) | consumed by `situation.ts`/`emergency.ts`/`udre.ts` — **a different domain; never conflate with organization sectors** |
| Journey / Workflow | `public.journey_templates` (18) → `public.journey_nodes` (110) → `public.active_journeys` (7) | one system, real branching via `isBranchPoint`/`nextNodeIds` |
| Search | `businesses.ts`'s `searchBusinesses` query (same join as `countBusinesses`) | no separate search index exists |

## 3. Rule: No New Organization Masters

> **No new application feature may create an independent organization master.**

Any new organization-related table must be classified as one of:

- **profile** — a domain-specific extension of `organizations` (like `business_profiles`)
- **extension** — adds fields/behavior to an existing profile without new identity
- **relationship** — connects two canonical entities (e.g. `organization_capabilities`)
- **derived** — computed/cached from canonical data (must document its rebuild path)
- **reference** — static/config lookup data (e.g. taxonomy)

A table that doesn't fit one of these categories needs an explicit architectural decision recorded in this document before it's created.

## 4. Pre-Migration Checklist

Before creating any new table, run through this list (this exists because of a real collision this session hit: `emergency_audit_events` almost silently collided with a pre-existing, unrelated `audit_events` table):

```
[ ] Search information_schema.tables across ALL schemas, not just public
[ ] Search this repository for an existing equivalent concept
[ ] Search drizzle/migrations/ for a prior attempt
[ ] Search drizzle/schema.ts for a prior export
[ ] Search server/seeds/ for existing seed data
[ ] Identify the canonical entity this table extends or relates to
[ ] Identify the FK relationship back to public.organizations (if org-related)
[ ] Classify the table: profile / extension / relationship / derived / reference
[ ] Record the decision in this document if it's a new domain
```

## 5. The Dormant Schema Constellation — Disposition

**Finding (re-verified 2026-08-24, supersedes the "~50 schemas" estimate in the Stage 1 report with an exact count):** 39 non-public schemas exist (`admin`, `ai`, `analytics`, `audit`, `citizen_contributed_knowledge`, `citizen_knowledge`, `ckm`, `communication`, `consent`, `constitutional_amendment`, `data_sovereignty`, `documents`, `dpi`, `emergency`, `engagement`, `fees`, `forms`, `geospatial`, `i18n`, `identity`, `identity_federation`, `institutional_hierarchy`, `integration`, `invariant_constraints`, `knowledge_governance`, `legacy_coexistence`, `master_data`, `non_repudiation`, `open_data`, `platform_config`, `reference_data`, `search`, `security`, `security_architecture`, `signature_notarization`, `taxonomy`, `temporal`, `trust`, `udre`, `workflow_queue`), roughly 170 tables total.

**Only 5 of the 39 have any rows, all of it bootstrap/config metadata — zero organization, business, citizen, service, or location data anywhere:**

| Schema.table | Rows | Content |
|---|---|---|
| `master_data.schema_registry_entries` | 38 | Names of the constellation's own schemas — self-registration bootstrap |
| `audit.audit_events` | 19 | Internal audit log of the constellation's own DDL/seed operations |
| `trust.trust_dimensions` | 14 | Config listing trust *dimension types* (not actual org trust scores — `trust_scores` itself has 0 rows) |
| `security_architecture.database_roles` | 5 | Proposed RBAC role definitions (`role_citizen`, `role_platform_admin`, etc.) |
| `knowledge_governance.provenance_records` | 1 | Single bootstrap provenance record |

**External-consumer verification (new for Stage 2, database-level, not just code-level):**

- Supabase Edge Functions: **zero** deployed to this project.
- Cross-schema foreign keys touching `public`: **zero** in either direction (verified via `information_schema.table_constraints`/`constraint_column_usage`).
- Database functions referencing any dormant schema: exactly 2, both in `public`, both are internal self-validation triggers belonging to the constellation's own governance system (`enforce_rls_policy_subject_table_exists`, `enforce_schema_manifest_subject_registered` — both check `master_data.schema_registry_entries`, called only by triggers on tables *inside* the constellation, never by `public`-schema tables).
- Repository code references (Stage 1): zero, in either `server/` or `client/`.

**Disposition: formally superseded / paused, not resumed, not deleted.** The evidence supports treating this as a real, systematically-designed, more-ambitious rebuild that stalled during its own rollout before any live data or application wiring — not an active parallel system to reconcile with, and not safe to bulk-delete without per-schema review (see Stage 2 Remediation Plan §R for the schema-by-schema removal-safety table). This document is the formal closure record required so it isn't silently rediscovered again.

## 6. `0042_security_architecture.sql` — Resolved

`HANDOVER.md` (2026-07-22) documented an open blocker: the migration's seed `INSERT` into `security_architecture.database_roles` failed on a `provenance_record_id NOT NULL` violation.

**Verified live (2026-08-24): this was already fixed.** `security_architecture.database_roles` exists with 5 rows, each `provenance_record_id = NULL`, `created_at = 2026-07-22 20:22:38 UTC` — i.e. the constraint was relaxed (option (b) from `HANDOVER.md`'s own fix list) and the seed succeeded, the same day the blocker was documented; `HANDOVER.md` itself was simply never updated afterward. No further action is needed on this migration. `HANDOVER.md`'s "Remaining Tasks" section is stale on this point.

## 7. Known, Documented Gaps (not defects — do not "fix" by fabricating data)

- `service_partners` has 5 real rows, 0% linked to `organizations` — thin, not broken.
- `business_locations` has 1 real row — thin, not broken; no competing populated model exists to migrate from.
- No platform-wide search/intent-capture system exists. Business Directory search is real and database-backed; there is no separate search index to keep in sync.
- Organization Intelligence's Market & People and Intelligence Explorer panels are honestly disclosed as "not yet connected" rather than backed by fabricated data.
- `Emergency.tsx`'s Facilities tab (Step 2) still shows a static hospital list; real facility ranking needs a dimension to rank against and is dimension-scoped work, not part of this remediation pass.

## 8. Agreement Across Layers

As of this remediation, the following are confirmed to agree (verified by the integrity tests in `server/canonicalArchitecture.test.ts`):

```
PostgreSQL (public schema)  ==  Drizzle (drizzle/schema.ts)  ==  server routers  ==  frontend consumers  ==  seeds  ==  tests
```

No schema/ORM drift was found for the canonical spine during this remediation.
