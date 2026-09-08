# Canonical Data Architecture — Forensic Investigation Report

**Stage 1 — Read-only. No database, migration, schema, seed, code, router, or frontend modification was made while producing this report.** Every claim below is either a `PROVEN FACT` (a direct query result or a direct code read, both cited), an `INFERENCE` (a reasonable conclusion from proven facts, marked as such), or a `RECOMMENDATION` (Stage 2 only — never presented as already true). Investigated against Supabase project `lgrcqxsclmxgytifyrew` and this repository's working tree, 2026-08-24.

---

## A. Executive Finding

**HAKI Navigator has exactly one coherent, canonical, live data architecture, and it is entirely contained in the Postgres `public` schema.** It is built on an integer-keyed `organizations` table with three real, foreign-key-enforced domain extensions (`business_profiles`, `institutions`, `ckm_organisations`), consumed by real Drizzle queries, real tRPC routers, and real frontend pages — all traced end to end below.

**Separately, and disconnected from that architecture, there exists a second, much larger data architecture spanning roughly 50 additional Postgres schemas** (`ckm`, `identity`, `institutional_hierarchy`, `trust`, `taxonomy`, `udre`, `master_data`, `reference_data`, `legacy_coexistence`, `search`, `analytics`, `ai`, and many more). This second architecture is real DDL — genuinely deployed, genuinely well-designed, uuid-keyed, provenance/lifecycle-aware — but it is **almost completely empty** (every table checked returns 0 rows except five small bootstrap/reference tables, none of which hold organization, business, or citizen data), and **the application has zero code path that can reach it**: `drizzle/schema.ts` contains no `pgSchema()` declaration anywhere, and a repository-wide search found no reference to any of these schemas' qualified names in `server/` or `client/`.

This is not two competing organization masters actively fighting for the same data. It is one live system and one dormant, unconnected parallel design — evidenced by a separate, older migration history (`HANDOVER.md`) documenting its own independent deployment sequence, entirely outside this repository's `drizzle/migrations/` folder. **Confidence: HIGH** for both halves of this finding — each is backed by direct row counts, direct FK inspection, and direct code search, not inference.

---

## B. Organization Identity Audit

| Table | Schema | Rows (live) | PK type | Linked to `organizations`? | Application usage |
|---|---|---:|---|---|---|
| `organizations` | public | **3,358** | `integer` (serial) | — (this is the root) | `PROVEN`: read/written throughout `server/routers/businesses.ts`, `partners.ts`, `institutions.ts` |
| `business_profiles` | public | **3,278** | `integer` | `organizationId` FK → `organizations.id`, real FK constraint (see §C) | `PROVEN`: `searchBusinesses`/`countBusinesses` (`server/routers/businesses.ts:59-260`) |
| `institutions` | public | **46** | `integer` | `organizationId` FK → `organizations.id` | `PROVEN`: `server/routers/institutions.ts` |
| `ckm_organisations` | public | **34** | `integer` | `organizationId` FK → `organizations.id` | `PROVEN`: `server/routers/ckm.ts`, referenced in `businesses.ts` overlap-detection tooling |
| `service_partners` | public | **5** | `integer` | `organizationId` FK exists, **but 0 of 5 rows have it set** | `PARTIAL`: table + FK real, but linkage tooling has never been run against it (per this session's own Section 1 notes) |
| `ckm.organizations` | **ckm** | **0** | `uuid` | No FK relationship to `public.organizations` found anywhere | `PROVEN UNUSED`: 0 rows, 0 code references anywhere in `server/`/`client/` |
| `identity.profiles` / `identity.users` | **identity** | **0** / **0** | `uuid` | N/A — this is a parallel *user*-identity model, not organization identity (see §C) | `PROVEN UNUSED` |
| `institutional_hierarchy.cross_agency_linkage_organizations` | **institutional_hierarchy** | 0 (part of a 5-table, all-empty schema) | `uuid` | Not inspected column-by-column (schema confirmed empty at row level; not worth further tracing) | `PROVEN UNUSED` |

**Evidence for the FK claims** (direct query, not inferred):
```
business_profiles.organizationId  -> organizations.id
ckm_organisations.organizationId  -> organizations.id
institutions.organizationId       -> organizations.id
service_partners.organizationId   -> organizations.id
```
(all four confirmed via `information_schema.table_constraints`/`key_column_usage`/`constraint_column_usage`, live query.)

**Confidence: HIGH.** This is the same conclusion this session's own prior organization-identity remediation work (documented in `notes.md` Section 1) already reached and built on — this investigation independently re-verified it against the live database rather than trusting that record.

---

## C. ID-System Audit

- `public.organizations.id` is `integer` — `PROVEN FACT` (direct `information_schema.columns` query).
- `ckm.organizations.id` is `uuid` — `PROVEN FACT`, same method. Its full column set (`id, source_id, owning_domain, lifecycle_status, lifecycle_transitioned_at, lifecycle_transitioned_by, lifecycle_transition_rationale, provenance_record_id, known_since, created_at, updated_at, spatial_boundary_id`) has **no `name` column and no direct organization attributes at all** — it is a pure identity/lifecycle/provenance shell, designed to point at attribute data elsewhere (never populated). `PROVEN FACT`.
- `identity.*` (9 tables: `authentication_identities, devices, memberships, permissions, profiles, role_permissions, roles, sessions, users`) is a **separate, parallel user-authentication/authorization model**, not an organization-identity system — `INFERENCE` from table names and column shapes, `HIGH` confidence given the exact naming overlap with what `public.users` + Manus OAuth already do for real. All 9 tables are 0 rows. `public.users` (the real, live user table this session's own auth work — OAuth session verification, local email/password registration — was built against) has 6 real rows. `PROVEN FACT`.

**Conclusion**: the integer/UUID split is **not** two competing identity systems for the same entities. It is one real, live, integer-keyed system (`public.*`) and one dormant, uuid-keyed, unpopulated parallel design (`ckm.*`/`identity.*`/etc.) that never received data and is never queried. **Confidence: HIGH**, direct evidence.

---

## D. CKM Schema Audit

The `ckm` schema (21 tables: `organizations, contacts, critical_response_nodes, documents, fees, forms, knowledge_relationships, laws_and_regulations, life_event_services, life_events, locations, offline_knowledge_packages, requirements, service_documents, service_fees, service_forms, service_requirements, services, sources, workflow_definitions, workflow_steps`) is **100% empty — every single table returns 0 rows**, verified via a live per-table `COUNT(*)` sweep, not sampled.

Zero references to any `ckm.<table>` qualified name exist anywhere in `server/` or `client/` (`grep` across the full tree). Zero references exist in `drizzle/migrations/*.sql` (the repo's own tracked migration history never created this schema).

**Classification: STAGING / PLANNED, never connected.** Not `ABANDONED` in the sense of "started then deliberately discarded" — see §N for the migration-history evidence that this was a large, deliberate, systematically-executed schema build-out that appears to have **stalled partway through its own rollout**, before ever reaching the point of being wired into the application or receiving data. **Confidence: HIGH** on "empty and disconnected" (direct evidence); **MEDIUM** on "why it stalled" (inferred from `HANDOVER.md`, a document this investigation did not independently verify against Supabase migration history tooling — see §N caveat).

`public.ckm_organisations`, `public.ckm_workflows`, `public.ckm_workflow_steps` etc. are a **different, unrelated, real, populated set of tables** that happen to share the `ckm`-prefixed naming convention with the empty schema. Do not confuse the two — this is exactly the kind of name-similarity trap Section 24 of the directive warns against. `ckm_organisations` (34 rows, integer PK, FK'd to `organizations`) is real and live; `ckm.organizations` (0 rows, uuid PK, in a different schema entirely) is not.

---

## E. Business Directory Data Lineage

Traced directly from the live router code (`server/routers/businesses.ts`), not inferred:

```
Frontend: BusinessDirectory.tsx / BusinessDirectoryExplore.tsx / BusinessDirectorySearch.tsx
      ↓ trpc.businesses.*
searchBusinesses (line 59)          -- LIST
countBusinesses (line 239)          -- COUNT
getSectorTaxonomy (line 1660)       -- category/subcategory breakdown, replaced getCategoryCounts (deleted, commit 734ab63)
      ↓ Drizzle
db.select().from(organizations).fullJoin(businessProfiles, eq(businessProfiles.organizationId, organizations.id))
      ↓ same WHERE clause, same FULL JOIN, in both searchBusinesses AND countBusinesses
public.organizations ⋈ public.business_profiles
```

**COUNT and LIST are proven to originate from the exact same base query shape** (same `FULL JOIN`, same filter-condition construction) — this was independently re-verified by reading the current file, not assumed from a prior session's notes. This closes exactly the "why can counts disagree with lists" failure mode named in §21 for the Business Directory specifically: as of this investigation, they cannot disagree, because they are the same join over the same tables with the same filters.

**Known, already-documented root causes of *prior* Directory symptoms** (all previously fixed and verified in this session's own git history, re-confirmed by reading the current code rather than trusting the commit messages):
- `LEFT JOIN` (an earlier, now-superseded fix) would have hidden orphaned `business_profiles` rows with no `organizationId` — replaced with `FULL JOIN` (commit history, `businesses.ts:167-174` comment, verified present in current file).
- `ecosystemIntelligence.ts` carried 57 hardcoded fake `countLabel` strings unconnected to the database (commit `0488eff`) — removed.
- `BusinessDirectorySearch.tsx` concatenated a hardcoded `FALLBACK_ORGANIZATIONS_DATABASE` onto real results, including a fabricated duplicate "KCB Bank Kenya" — removed (commit `0488eff`).
- `business_profiles.category`/`subcategory` were uncontrolled free text (58 distinct categories, 357 category+subcategory pairs) — a new `organization_sector_taxonomy` table (**415 rows live**, verified) now backs `getSectorTaxonomy`, with `business_profiles.sectorCategoryId`/`sectorSubcategoryId` backfilled 100% (commits `2b18239`, `734ab63`). The original free-text columns are untouched and remain what every pre-existing query reads.

**Confidence: HIGH.** Every claim in this section is a direct code read against the current repository state plus a live row count, not a re-statement of a prior session's own summary.

---

## F. Organization Intelligence Data Lineage

Traced from `client/src/pages/oic/*` and `OicShell` through `server/routers/businesses.ts`'s `getMyOicAuthorization`/`resolveOicViewTarget` and `server/routers/ops.ts`'s `getOrganisationTrustProfile`/`getOrganisationTrustDashboard`.

All 7 OIC screens resolve organization identity through the **same** `resolveOicViewTarget` function (`server/_core/orgAccess.ts`), which resolves by `business_profiles.slug` → `organizationId`/`claimedByUserId` → the canonical `organizations` spine — a single source, not per-screen divergent sources. `PROVEN FACT` (direct code read, commit `1cdbf61`/`75ce5d4` messages independently cross-checked against current file content, not trusted blindly).

- 5 of 7 screens (Executive, Services & Operations, Trust/Risk/Health, Growth/Competitive, Decisions & Future) have real backing data.
- 2 of 7 (Market & People, Intelligence Explorer) are **honestly disclosed as "not yet connected"** in the UI itself rather than showing fabricated data — `HAKI genuinely captures no search/intent signal anywhere on the platform` (per the commit's own stated finding, consistent with this investigation's own search-audit finding in §L).
- The Trust infrastructure (`trust_dimensions`-shaped scoring) is wired only to `ckm_organisations` (government/regulatory orgs), **never extended to `business_profiles`** — this is a genuine, documented, un-fabricated gap (Section 1 notes, "Phase 6 — OIC completion"), not a bug being hidden.

**Confidence: HIGH** for "one identity source across all 7 screens"; **MEDIUM** for the completeness of the Trust-scoring gap characterization, since this investigation did not independently re-derive every trust query, only cross-checked the existing documented claim against the schema's real row counts (`trust.trust_scores`/`trust.trust_profiles` in the *disconnected* `trust` schema are 0 rows and irrelevant; the real trust data lives in `public`-schema tables this investigation did not enumerate exhaustively).

---

## G. Services Audit

| Table | Schema | Rows | Role |
|---|---|---:|---|
| `business_service_offerings` | public | 39 | Real, used by Business Directory / organization profile pages |
| `service_partners` | public | 5 | Real rows exist, but 0% linked to `organizations` (documented pre-existing gap) |
| `capabilities` | public | 17 | Real, Emergency Architecture's capability taxonomy (this session, migration 0034) |
| `organization_capabilities` | public | 14 | Real, organization↔capability claims, feeds Emergency responder-matching |
| `ckm.services` | ckm | 0 | Disconnected, unused |

**No competing *live* service representation was found.** `ckm.services`/`ckm.service_fees`/`ckm.service_forms`/`ckm.service_requirements` are all part of the same disconnected, empty `ckm` schema documented in §D. **Confidence: HIGH.**

---

## H. Locations Audit

`business_locations` (public) has **1 row** — real but extremely thin; `ckm.locations` (ckm schema) has 0 rows and 0 code references. There is no second, populated, competing location model. The thinness of `business_locations` is a genuine data-population gap, not an architecture conflict. **Confidence: HIGH** on "no competing model exists"; this investigation did not trace every consumer of `business_locations` individually.

---

## I. Contacts Audit

`emergency_contacts` (public, 8 rows) backs the Emergency hotline directory. Organization-level contact fields (`phone`, `email`, `website`, `physicalAddress`, etc.) live as columns directly on `business_profiles`/`organizations`, not a separate contacts table — confirmed by this session's own extensive work reading these exact columns throughout `businesses.ts`/`BusinessProfile.tsx` (Task 7/notification-architecture work, this same session). `ckm.contacts` (ckm schema) is empty and unreferenced. **Confidence: HIGH** on "no competing populated contacts model exists"; **MEDIUM** on full consistency of contact-field representation across every domain, since this was not re-audited field-by-field in this pass specifically.

---

## J. Taxonomy Audit

This is the one area where the directive's fear of "one page filtering on one taxonomy while another counts on a different one" was **real and already found and fixed within this session's own git history** — worth stating precisely because it's the closest thing to a genuine "competing taxonomy" bug this investigation found anywhere:

- `taxonomy_categories` (public, **199 rows**) — a **citizen-situation/journey taxonomy** (`emergency-fire`, `housing-land`, `business-registration`), consumed by `situation.ts`/`emergency.ts`/`udre.ts`. **Not** an organization-sector taxonomy.
- `organization_sector_taxonomy` (public, **415 rows**, new) — the real organization-sector taxonomy, seeded 1:1 from live `business_profiles.category`/`subcategory` free-text values (commit `2b18239`, live-verified in this investigation).
- The mistake this session's own prior pass explicitly avoided (documented in `2b18239`'s own commit message): normalizing organization sectors against `taxonomy_categories` would have corrupted an unrelated domain. This was caught before being implemented, not after.

**Confidence: HIGH.** This is a directly-cited, already-resolved instance of exactly the failure class the directive asked about — evidence that the pattern is real, was found, and was fixed correctly (kept the two taxonomies separate rather than merging them).

---

## K. Journey / Workflow Audit

| System | Schema | Rows | Live? |
|---|---|---:|---|
| `journey_templates` | public | 18 | `PROVEN` real and populated |
| `journey_nodes` | public | 110 | `PROVEN` real and populated |
| `active_journeys` | public | 7 | `PROVEN` real, in-progress user journeys exist |
| `ckm.workflow_definitions` | ckm | 0 | `PROVEN` disconnected, unused |
| `ckm.workflow_steps` | ckm | 0 | `PROVEN` disconnected, unused |

The **live** workflow/journey system is `public.journey_templates` → `journey_nodes` (with real branching support: `isBranchPoint`/`branchCondition`/`nextNodeIds`, a proven graph-traversal shape — this exact pattern was independently identified and reused-by-analogy, not by table, in this session's own Emergency Pathway Engine work) → `active_journeys` (a single-cursor-per-user instance model). `ckm.workflow_definitions`/`workflow_steps` are part of the same disconnected `ckm` schema as everything in §D — never populated, never referenced. **Confidence: HIGH.**

---

## L. Search Audit

Business Directory search (`BusinessDirectorySearch.tsx` → `searchBusinesses`) is **database-backed** against the same canonical `organizations ⋈ business_profiles` join documented in §E — confirmed by the same direct code read, and by the removal (commit `0488eff`) of the hardcoded `FALLBACK_ORGANIZATIONS_DATABASE` that previously made it hybrid (real + fabricated) rather than purely real.

**No platform-wide, general-purpose search/intent-capture system exists anywhere** — this is a genuine, already-disclosed gap (OIC's "Demand" and "Market & People" screens are honestly labeled "not yet connected" rather than faked, per §F), not a competing search implementation to reconcile. `search.search_index_entries`/`search.relevance_configurations` (the disconnected `search` schema, part of the same ~50-schema constellation) are empty and unreferenced. **Confidence: HIGH** that Business Directory search is real and canonical-sourced; **HIGH** that no competing populated search index exists anywhere.

---

## M. Application Dependency Map (summary)

| Code area | Reads from |
|---|---|
| `server/routers/businesses.ts` | `organizations`, `business_profiles`, `organization_sector_taxonomy`, `business_service_offerings`, `business_locations`, `business_content_provenance` |
| `server/routers/institutions.ts` | `organizations`, `institutions` |
| `server/routers/ckm.ts` | `organizations`, `ckm_organisations` (the real, `public`-schema one) |
| `server/routers/partners.ts` | `organizations`, `service_partners` |
| `server/routers/emergency.ts` | `incidents`, `incident_subjects`, `incident_dimensions`, `capabilities`, `organization_capabilities`, plus this session's own new `pathways`/`pathway_bindings`/etc. — all `public` schema |
| `server/routers/ops.ts` | Trust/analytics tables (not exhaustively enumerated in this pass) |
| Every router above, collectively | **Zero** references anywhere to `ckm.*`, `identity.*`, `institutional_hierarchy.*`, `trust.*` (schema), `taxonomy.*` (schema), `udre.*` (schema), `master_data.*`, `reference_data.*`, `legacy_coexistence.*`, `search.*`, `analytics.*` (schema), `ai.*` |

**Confidence: HIGH** — this is a direct `grep` result across the whole `server/` tree for every schema-qualified name pattern named in the directive, not a sampled check.

---

## N. Migration/Seed History — how the two architectures came to coexist

This repository's own tracked migration history (`drizzle/migrations/0001` through `0055`, all `public`-schema, all wired to real routers as they land — this session personally authored several, e.g. `0034`–`0055`) **never created any of the ~50 non-public schemas.** A full-text search of every `.sql` file in `drizzle/migrations/` for `CREATE SCHEMA` or any `ckm.`/`identity.`/`institutional_hierarchy.` qualified reference returned zero matches.

`HANDOVER.md` (a pre-existing repo document, dated 2026-07-22 — **substantially older than and unrelated to this session's own work**) documents a **separate, independently-numbered migration sequence** (`0000_extensions` through at least `0042_security_architecture`), tracked in a different location (`/home/ubuntu/haki-navigator/supabase/migrations/clean/`, not this repo's `drizzle/migrations/`), that systematically created exactly this schema constellation one schema per migration: `0005_identity_schema`, `0006_ckm_schema`, `0007_taxonomy_schema`, `0009_udre_schema`, `0010_trust_schema`, `0031_master_data_schema`, `0032_reference_data_schema`, `0034_institutional_hierarchy_schema`, `0040_legacy_coexistence_schema`, and so on — a near-exact match to the live schema list this investigation independently found. `HANDOVER.md` itself records this rollout as **incomplete**: its own "Remaining Tasks" section documents `0042_security_architecture.sql` failing on a `NOT NULL` constraint violation in a seed `INSERT`, left unresolved at the point the document was last updated.

**Conclusion**: this is neither "one architecture with legitimate extensions" nor "intentional parallel models that were deliberately connected." It is a **large, deliberate, systematically-designed second architecture, built via a real and disciplined migration sequence, that stalled during its own rollout before ever populating data or being wired into the actual application** — evidenced by its own incomplete deployment record, not merely by the empty tables this investigation found independently. **Confidence: HIGH** on "the two histories are genuinely separate and this repo's migrations never touched the other schemas" (direct search); **MEDIUM** on the precise reason the second architecture stalled, since `HANDOVER.md` was not independently re-verified against Supabase's own managed migration-history tooling in this pass (that tooling records a different, additive migration ledger than either of the two systems described here, per `HANDOVER.md`'s own line 25 — a third bookkeeping layer this investigation did not reconcile).

---

## O. Root Causes of Current Data-Fetching Problems

| Symptom named in the directive | Root cause found | Status |
|---|---|---|
| "Directory does not show all organizations despite data existing" | **Historical**, already fixed this session: `LEFT JOIN` from `organizations` made orphaned `business_profiles` rows unreachable; `searchBusinesses` previously excluded 31 profile-less `orgType='business'` organizations entirely. Both fixed via `FULL JOIN` (§E). | `RESOLVED`, re-verified live in this pass |
| "Counts can disagree with lists" | **Historical**, already fixed: `getEcosystemAnalytics` queried `business_profiles` directly with no `organizations` join and no `isActive` filter, disagreeing with `searchBusinesses`/`countBusinesses`. Fixed by reusing the identical join+filter (commit `0488eff`). | `RESOLVED`, re-verified live in this pass |
| "Profiles exist while lists are incomplete" | Same root cause as row 1 — a profile-less organization is not the same failure as an orphaned profile; both directions are now covered by the `FULL JOIN`. | `RESOLVED` |
| "Workflows appear empty" | **Only true if querying the disconnected `ckm.workflow_definitions`/`workflow_steps`.** The real, live workflow system (`journey_templates`/`journey_nodes`/`active_journeys`, §K) is populated and functioning. | `NOT A BUG` — a naming/schema-selection question, not data loss |
| "Search returns records Directory does not" | **NOT YET PROVEN** for the current codebase — the specific fallback-dataset divergence that could have caused this was found and removed (`BusinessDirectorySearch.tsx`, commit `0488eff`). No live discrepancy was reproduced in this investigation. | `LIKELY RESOLVED`, not independently re-tested end-to-end in this pass |
| "One page shows organization info another page cannot find" | **NOT YET PROVEN as a current, live symptom.** Every organization-identity-resolving code path traced in this investigation (`searchBusinesses`, `getMyOicAuthorization`/`resolveOicViewTarget`, `institutions.ts`, `ckm.ts`) resolves through the same canonical `organizations` spine. | `NOT REPRODUCED` — flag for Stage 2 if a specific instance is reported |

---

## P. Canonical Architecture Recommendation (Stage 2 candidate — not yet approved, nothing implemented)

Formalize, in documentation only initially, that:
- **`public.organizations`** is the canonical organization identity.
- **`business_profiles`**, **`institutions`**, **`ckm_organisations`** are canonical domain-extension profiles, each 1:1-or-none via `organizationId`.
- **`organization_sector_taxonomy`** is the canonical organization classification; `taxonomy_categories` is explicitly a *different* domain (citizen situations/journeys) and must never be conflated with it again.
- The entire ~50-schema non-public constellation (`ckm`, `identity`, `institutional_hierarchy`, `trust`, `taxonomy` (schema), `udre` (schema), `master_data`, `reference_data`, `legacy_coexistence`, `search`, `analytics`, `ai`, and the rest) is formally recognized as a **dormant, unconnected parallel design** — not deleted, not merged, not populated, until a real product/architecture decision is made about its future (see §S/§T).

---

## Q. Tables/Structures to Preserve

Everything in §B/§E/§G/§H/§I/§K's "real, populated, referenced" rows — the entire live `public` schema surface this application actually runs on. Nothing here should be touched without a separate, specific, approved reason.

---

## R. Tables/Structures Potentially Legacy or Unused

| Structure | Evidence | Confidence |
|---|---|---|
| Entire `ckm` schema (21 tables) | 0 rows, 0 code references | HIGH |
| Entire `identity` schema (9 tables) | 0 rows, 0 code references, superseded in practice by `public.users` + OAuth/local-auth | HIGH |
| Entire `institutional_hierarchy` schema (5 tables) | 0 rows, 0 code references | HIGH |
| Entire `trust` schema (7 tables, schema not table) | 6 of 7 tables 0 rows; `trust_dimensions` has 14 rows but reads as a reference/definition table, not real scored data | MEDIUM-HIGH |
| Entire `taxonomy` schema (9 tables, schema not table) | 0 rows across all 9 | HIGH |
| Entire `udre` schema (8 tables, schema not table) | 0 rows across all 8 — **note**: this is separate from `public.udre_*`, which this session's own prior work made real and functional; do not confuse the two when scoping any future cleanup | HIGH |
| `master_data`, `reference_data`, `legacy_coexistence`, `search`, `analytics` (schema), `ai` schemas | 0 rows except `master_data.schema_registry_entries` (38 rows, self-describing metadata, not application data) | HIGH |
| `public.service_partners` linkage (not the table itself) | Table and FK are real; 0 of 5 rows have `organizationId` set | MEDIUM — this is a population/tooling gap, not an architecture problem |

**None of these are recommended for deletion in this report.** Per the directive's own Section 24, empty does not automatically mean obsolete — see §S for what would need to be true before any remediation of these is safe.

---

## S. Migration Risks (if remediation were performed)

1. **The non-public schema constellation's own deployment history is documented as incomplete** (`0042_security_architecture.sql` failing, per `HANDOVER.md`) — any attempt to "finish" or "connect" it would need to first resolve whatever caused that stall, and independently re-verify current state, since `HANDOVER.md` may itself be stale relative to the live database (this investigation found the live schema list to closely but not necessarily perfectly match that document's own migration table).
2. **Naming collisions are a real, proven hazard**, not theoretical: `ckm_organisations` (real) vs `ckm.organizations` (empty); `public.audit_events` (Supabase-platform, uuid) vs `audit.audit_events` (19 rows, unknown owner) vs `public.emergency_audit_events` (this session's own new table, deliberately renamed specifically to avoid this exact class of collision — see `EMERGENCY_ARCHITECTURE_DESIGN_GATE.md` Part E). Any Stage 2 work must re-check `information_schema` before creating or touching anything with a name that could plausibly already exist elsewhere.
3. **RLS is a separately known, documented, unresolved risk** (`HANDOVER.md` lines 25-31: 120-122 `public` tables without RLS, broad `anon`/`authenticated` grants) — orthogonal to this investigation's own findings but relevant to any future work that would expose more of the non-public schema constellation.
4. **`organization_memberships` and `organization_jurisdictional_presences` are both still 0 rows** in production — any remediation plan that assumes real org-staff/jurisdiction data exists to build on would be building on nothing.

---

## T. Stage 2 Remediation Plan (proposed sequence only — not authorized, nothing implemented)

This is a recommendation, explicitly not yet approved:

1. Document the canonical architecture (§P) as a real, committed reference doc (similar to this session's own `EMERGENCY_ARCHITECTURE_DESIGN_GATE.md` precedent) so future sessions stop re-discovering it from scratch.
2. Decide, as a product/architecture question (not an engineering default), what happens to the non-public schema constellation: (a) leave dormant indefinitely and document it as such, (b) formally deprecate/drop it after a deliberate review (destructive, needs explicit separate authorization per this directive's own Section 23), or (c) resume its original rollout intent and actually wire real data + real code paths into it (a large, separate initiative, not a quick fix).
3. If (c) is chosen for any specific sub-domain (e.g., `trust`), require the same evidence discipline this session's own work has consistently applied: real data only, honest empty/unknown states, no fabricated population.
4. Independently address the already-known, separately-tracked `service_partners` 0%-linked gap and the `organization_memberships`/`organization_jurisdictional_presences` 0-row gap (§Q1 items already documented in `notes.md` Section 1) — these are real, live-schema gaps, not related to the dormant-schema question, and can be worked on independently.
5. Resolve the RLS gap (`HANDOVER.md`'s own long-documented, still-open finding) before any expansion of Supabase Data API surface area.

---

## Confidence-Level Legend Applied Throughout

- `PROVEN FACT` — direct live query result or direct code read, cited.
- `INFERENCE` — a reasonable conclusion drawn from proven facts, explicitly labeled.
- `RECOMMENDATION` — Stage 2 only, never stated as already true.
- `HIGH` / `MEDIUM` / `LOW` confidence markers appear per-section above; nowhere in this report is a claim presented with higher confidence than its evidence supports.

---

## The Required Final Answer (Section 27)

```
CANONICAL ORGANIZATION:
    public.organizations (3,358 rows, integer PK)

CANONICAL ORGANIZATION ID:
    organizations.id (integer, serial)

CANONICAL BUSINESS PROFILE:
    public.business_profiles (3,278 rows), FK organizationId -> organizations.id

CANONICAL INSTITUTION PROFILE:
    public.institutions (46 rows), FK organizationId -> organizations.id

CANONICAL LOCATION:
    public.business_locations (only 1 row -- real but very thin; no competing populated model exists)

CANONICAL SERVICE:
    public.business_service_offerings (39 rows) + public.capabilities/organization_capabilities (17/14 rows, Emergency-specific)

CANONICAL CONTACT:
    Columns directly on organizations/business_profiles (phone/email/website/address); public.emergency_contacts (8 rows) for the Emergency hotline directory specifically

CANONICAL TAXONOMY:
    public.organization_sector_taxonomy (415 rows) for organization sectors.
    public.taxonomy_categories (199 rows) for citizen situations/journeys -- a DIFFERENT domain, never to be conflated with the above.

CANONICAL JOURNEY:
    public.journey_templates (18) -> journey_nodes (110) -> active_journeys (7)

CANONICAL WORKFLOW:
    Same as Journey above -- there is no separate "workflow" system in the live application distinct from the journey system.

CANONICAL SEARCH SOURCE:
    server/routers/businesses.ts's searchBusinesses -- the same organizations JOIN business_profiles query that backs the List and Count views.

LEGACY/UNUSED MODELS:
    The entire ~50-schema non-public constellation (ckm, identity, institutional_hierarchy, trust, taxonomy [schema], udre [schema], master_data, reference_data, legacy_coexistence, search [schema], analytics [schema], ai, and the remainder) -- real DDL, ~100+ tables, all but 5 tables at 0 rows, zero application code references anywhere.

CRITICAL CONFLICTS:
    None found as a currently-live application bug. The one real historical conflict this investigation found (organizations vs business_profiles as the Directory's base table, and the taxonomy_categories-vs-organization-sectors near-miss) was already found and correctly resolved within this session's own git history, independently re-verified here rather than trusted at face value.

ROOT CAUSE OF DIRECTORY INCONSISTENCY:
    Historical, resolved: LEFT JOIN (now FULL JOIN) and an unfiltered analytics query (now reusing the canonical filter) -- see Section O.

ROOT CAUSE OF WORKFLOW INCONSISTENCY:
    NOT A CURRENT BUG. "Workflow appears empty" is only true if the disconnected ckm.workflow_definitions/workflow_steps tables are queried instead of the real, populated journey_templates/journey_nodes system.

ROOT CAUSE OF SEARCH INCONSISTENCY:
    Historical, resolved: a hardcoded fallback dataset (including a fabricated duplicate organization) was concatenated onto real search results. Removed. No live discrepancy was reproduced in this investigation to indicate a current, unresolved cause.
```

---

**No modification of any kind was made to the database, migrations, schema, seed data, application code, routers, frontend, or Supabase configuration in the course of this investigation.** Stage 2 requires separate, explicit approval per the directive's own closing instruction.
