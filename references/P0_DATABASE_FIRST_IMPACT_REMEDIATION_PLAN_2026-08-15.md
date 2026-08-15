# P0 Database-First Impact and Remediation Plan

**Status:** Planning only — no implementation authorized by this document.  
**Prepared:** 15 August 2026  
**Scope:** Civic polls, trusted notices, Canonical Knowledge Model (CKM), journey templates, and Business Directory search.  
**Preservation boundary:** No application code, Supabase data, schema, migrations, runtime configuration, UI, or P0/P1 remediation was changed while producing this plan.

## 1. Governing gate and decision boundary

This plan is governed by root [`AGENTS.md`](../AGENTS.md) and the detailed [Frozen Database-First Rule](FROZEN_DATABASE_FIRST_RULE.md). Every implementation package must use the canonical flow:

> **Supabase/PostgreSQL → backend/data access → API/tRPC → React query → UI**

The required replacement behavior is always an honest loading, empty, unavailable, or error state. It is never a process-memory, seed, mock, or static HAKI-information fallback.

P0 is intentionally divided into five independently deployable workstreams. The civic-poll workstream is the only one with a live-schema prerequisite. No real-world poll content may be copied from the present illustrative records: source-verified publisher material must be persisted separately before the UI can render it.

## 2. Read-only managed-database readiness verification

The managed HAKI Navigator application database (`lgrcqxsclmxgytifyrew`) was inspected read-only. Existing canonical data is available for notices, CKM, journeys, and business directory search. The schema definitions for civic polls exist in source, but the civic-poll tables do **not** exist in the managed database.

| Canonical area | Verified managed table status | Read-only row count | Remediation implication |
|---|---|---:|---|
| Notices | `notices`, `notice_sources`, `notice_versions`, `notice_tags` exist | 20 notices; 17 sources | Remove fallback only after preserving current query filters and empty states. |
| CKM | Core organisation, location, contact, law, workflow, step, service, life-event, and article tables exist | 34 organisations; 24 locations; 92 contacts; 57 laws; 15 workflows; 165 steps; 17 services; 15 life events; 28 articles | Replace `VERIFIED_*` fallback branches with database-only results. |
| Journey engine | `journey_templates` and `journey_nodes` exist | 18 templates; 110 nodes | Remove seed return paths; retain direct slug and variant behavior using DB data. |
| Business directory | `business_profiles` and `business_service_offerings` exist | 622 profiles; 39 offerings | Remove client-side organization merge and default values. |
| Civic polls | `civic_polls`, responses, receipts, aggregates, and subscriptions are absent | Not applicable | Apply the already-versioned additive migration only after an approved migration package; then persist verified records before changing poll UI behavior. |

## 3. P0 workstream matrix

| Workstream | Current violation | Canonical Supabase source | Deployment dependency | Risk | Proposed remediation result |
|---|---|---|---|---|---|
| P0-A Civic polls | Production router serves `SEED_POLLS`, in-memory responses, generated distributions, and fabricated regional themes. | `civic_polls`, `civic_poll_responses`, `civic_poll_receipts`, `civic_poll_aggregates`, `civic_poll_notification_subscriptions`. | Additive migration `drizzle/0023_civic_polls_and_surveys.sql`; source-verified poll records; response/receipt transaction design. | **Critical** — public participation content and totals are presently non-durable and non-authoritative. | Database-only polling with explicit empty/unavailable state until verified content exists. |
| P0-B Notices | Router serves `FALLBACK_NOTICES` and `FALLBACK_SOURCES` after query errors or no canonical result. | `notice_sources`, `notices`, `notice_versions`, `notice_tags`, `notice_reads`, `notice_saves`. | Preserve existing published/verification/category filters and UI sort contract. | **Critical** — dated, authority, and public-notice facts can mask an incident. | Canonical query results only; `NOT_FOUND` or unavailable result replaces static notice content. |
| P0-C CKM | Router imports and serves `VERIFIED_*` seed arrays for organisations, locations, contacts, laws, workflows, services, life events, articles, and search. | `ckm_jurisdictions`, `ckm_organisations`, `ckm_locations`, `ckm_contacts`, `ckm_laws`, `ckm_workflows`, `ckm_workflow_steps`, `ckm_services`, `ckm_life_events`, `ckm_knowledge_articles`. | Preserve existing query shapes, pagination, filters, relations, and search grouping. | **Critical** — core knowledge can be stale while appearing verified. | DB-only CKM procedures with typed empty/error response contracts. |
| P0-D Journeys | Router uses `SEED_JOURNEY_TEMPLATES` after DB failure, zero results, or indirect lookup. | `journey_templates`, `journey_nodes`; existing active-journey tables remain outside this P0 change. | Preserve passport variant slug mapping and template/node response shape. | **Critical** — action guidance, fees, contacts, and steps can become fabricated. | Database-only lookup; missing template returns `NOT_FOUND`; missing active list returns `[]`; DB failure returns unavailable error. |
| P0-E Business Directory | Client merges `FALLBACK_ORGANIZATIONS_DATABASE` into server results and invents contacts, ratings, locations, scores, and descriptions; landing page includes named spotlight fallback. | `business_profiles`, `business_service_offerings`, and the existing `businesses.searchBusinesses` procedure. | Preserve query/filter URL behavior and profile links; add any missing typed fields to canonical response only if actual columns exist. | **Critical** — duplicate organization facts and fabricated contact/reputation data can be displayed. | Directory/search renders only router rows; no-result and unavailable states replace static catalogues and named defaults. |

## 4. Every affected file and dependency chain

### P0-A — Civic polls

| Layer | Affected file | Current role | Proposed change |
|---|---|---|---|
| Schema | `drizzle/schema.ts` | Defines `civic_polls`, responses, receipts, aggregates, and subscriptions. | Keep definitions; reconcile only if managed migration inspection finds drift. |
| Migration | `drizzle/0023_civic_polls_and_surveys.sql` | Existing additive, idempotent civic-poll contract; not applied to managed Supabase. | Review, apply through managed Supabase migration workflow, and record migration history. Do not alter unrelated tables. |
| Router | `server/routers/polls.ts` | Directly returns `SEED_POLLS`, mutates memory, and constructs analytics values. | Replace all seed/memory reads and writes with typed Drizzle transactions and aggregate retrieval. Return explicit `NOT_FOUND`, empty, and unavailable responses. |
| Router registration | `server/routers.ts` | Registers `pollsRouter`. | No routing redesign expected; preserve namespace and procedure names where response compatibility permits. |
| Home consumer | `client/src/components/HomeCipePanel.tsx` | Renders poll feed alongside consultations. | Preserve query use; show a truthful “No published polls” state when DB returns none. |
| Detail consumer | `client/src/components/IntelligentPollExperience.tsx` | Uses default illustrative slug `finance-bill-2026-digital-tax` and `poll-001` analytics fallback. | Remove static default IDs; require route-selected poll, gate analytics on actual ID, and distinguish loading, not-found, unavailable, and no-aggregate states. |
| Hub consumer | `client/src/pages/PollsHub.tsx` | Initializes `briefingPollId` as `poll-001` and contains static polling claims. | Derive selected ID only from returned DB poll; replace data-bearing static claims with query-derived values or neutral UI text. |
| Tests | `server/civicFilterRibbons.test.ts`, `server/civicParticipation.test.ts`, `server/phase5CivicDispatchAudit.test.ts` | Assert illustrative seed behavior and in-memory mutation. | Replace with isolated DB fixtures or transaction mocks proving persisted poll, response, receipt, aggregate, error, and empty-state behavior. |

**Dependency chain:** `civic_polls` and dependent tables → `server/routers/polls.ts` → `trpc.polls.*` → `HomeCipePanel`, `PollsHub`, `IntelligentPollExperience` → public poll cards, detail, response receipt, analytics, AI context.

**Mandatory sequence:**

1. Approve and apply the additive civic-poll migration to the managed Supabase project.
2. Verify tables, indexes, and expected permissions without changing existing unrelated data.
3. Establish an editorial/source-verification intake for real poll issuer, source URL, deadline, options, and verification status.
4. Persist only source-verified poll records, or retain a truthful zero-poll state.
5. Replace router reads/writes with DB procedures and transaction-safe receipt issuance.
6. Replace UI default poll IDs and illustrative analytics fallback behavior.

**Specific risks and controls:**

| Risk | Control |
|---|---|
| Publishing fabricated civic content by copying current illustrative records into Supabase | Treat current `SEED_POLLS` as non-migratable prototype content. Insert only independently source-verified records. |
| Duplicate vote or receipt issuance | Add a unique/idempotency strategy using user/session, poll ID, vote ID, and receipt transaction handling; test retry behavior. |
| Exposing sensitive response data | Return only published aggregate records meeting `minimumAggregationThreshold`; never derive public analytics from an in-memory sample. |
| Empty database appears broken | Render “No published polls are available” with a sourced timestamp/availability state, not a replacement poll. |

### P0-B — Trusted notices

| Layer | Affected file | Current role | Proposed change |
|---|---|---|---|
| Router | `server/routers/notices.ts` | Defines `FALLBACK_SOURCES` and `FALLBACK_NOTICES`; supplies them after failures in `getHomeNotices`, `listNotices`, `getNotice`, and `getSourceList`. | Remove static data constants and every fallback branch; preserve board classification only when it is deterministic presentation derived from a canonical notice row. |
| Home consumer | `client/src/components/HomeNoticePanel.tsx` | Uses `getHomeNotices({ includeHistory: true })`. | Add explicit query-error and zero-row states while preserving filter-ribbon layout. |
| Index consumer | `client/src/pages/NoticeInbox.tsx` | Uses list and source procedures, filters, and read/save interactions. | Preserve source/filter controls using canonical source rows; add unavailable/empty states. |
| Detail consumer | `client/src/pages/NoticeDetail.tsx` | Uses `getNotice` plus read/save mutations. | Convert missing slug to a not-found page and query error to unavailable state; never show a fallback notice. |
| Tests | `server/civicFilterRibbons.test.ts` and any notice-specific regression tests added in the package. | Currently assumes a populated static result. | Seed only isolated test DB rows or mock query outputs; verify zero rows and errors do not return static notice facts. |

**Dependency chain:** `notice_sources/notices/versions/tags` → `server/routers/notices.ts` → `trpc.notices.*` → Home panel, Inbox, Detail → filters, detail, source badges, saves/reads.

**Source and readiness:** The managed database already has 17 sources and 20 notices. This workstream does not require a new schema. It does require validating that current procedures filter published/verified rows consistently with existing UI labels before the fallback removal is released.

### P0-C — CKM entities and universal search

| Layer | Affected file | Current role | Proposed change |
|---|---|---|---|
| Seed fixture | `server/seeds/ckm.ts` | Exports `VERIFIED_*` data arrays. | Retain only as an isolated test/development fixture; no runtime router imports. |
| Router | `server/routers/ckm.ts` | Imports seed arrays and returns them after database errors/empty results across list, detail, and search procedures. | Remove production seed imports and all seed-derived contact/location fabrication; database queries must return `[]`, `null`/`NOT_FOUND`, or unavailable error as appropriate. |
| Location consumer | `client/src/components/LocationFinder.tsx` | Consumes `ckm.listLocations`. | Verify loading, no location, and query error states remain usable. |
| Administration consumer | `client/src/pages/AdminCKM.tsx` | Consumes lists for management and stats. | Preserve filters/pagination; display empty data rather than static records. |
| Knowledge consumers | `client/src/pages/KnowledgeBase.tsx`, `OrganisationDetail.tsx`, `OrganisationTrustProfilePage.tsx`, `TrustIntelligenceDashboardPage.tsx`, `WorkflowDetail.tsx`, `OrchestratorPage.tsx`, `IdentityDomain.tsx` | Consume CKM lists/details/search. | Preserve response shapes where possible; provide typed not-found/unavailable handling before fallback removal. |
| Tests | `server/haki.test.ts`, `server/landSearchAndIntent.test.ts`, `server/passportJourney.test.ts`, plus new `ckmDatabaseFirst` regressions. | Existing tests may assume seeded runtime content. | Move expected data into controlled test fixtures and prove routers do not import `server/seeds/ckm`. |

**Dependency chain:** CKM entity tables → `server/routers/ckm.ts` → `trpc.ckm.*` → universal knowledge, search, organization, workflow, map, and administration interfaces.

**Source and readiness:** Core CKM tables are populated in the managed database. CKM fallback removal is therefore a code-contract and UI-state exercise rather than a mandatory schema migration. The implementation must audit coverage by procedure/filter, because a non-empty table does not prove every requested jurisdiction, slug, or relation exists.

### P0-D — Journey templates and action nodes

| Layer | Affected file | Current role | Proposed change |
|---|---|---|---|
| Router | `server/routers/journey.ts` | Embeds `SEED_JOURNEY_TEMPLATES` and returns it from `listTemplates`, `getTemplate`, `getTemplateBySlug`, a later template selection path, and fee-sync fallback behavior. | Remove seed returns from production procedures. Preserve supported passport variant-slug normalization but resolve only the canonical database template. |
| Home consumer | `client/src/pages/Home.tsx` | Displays template preview list. | Render no-content or unavailable state when no active templates are returned. |
| Preview consumer | `client/src/pages/JourneyTemplatePreview.tsx` | Loads by numeric ID or slug. | Support not-found and unavailable states, retaining direct URL behavior. |
| Active journey consumer | `client/src/pages/JourneyView.tsx` | Loads canonical template/action context. | Preserve active-journey state; do not replace a missing template with a seed object. |
| Tests | `server/passportJourney.test.ts`, `server/landSearchAndIntent.test.ts`, `server/haki.test.ts`, plus new `journeyDatabaseFirst` regressions. | Tests may depend on current fixture IDs/slugs. | Build isolated test template/node fixtures and test DB-empty, missing-slug, DB-error, and variant-map behavior. |

**Dependency chain:** `journey_templates/journey_nodes` → `server/routers/journey.ts` → `trpc.journey.*` → Home, preview, active journey, intent resolution, action views.

**Source and readiness:** The managed database contains 18 templates and 110 nodes. No P0 schema change is required for core list/detail work. The plan requires a separate review of `getFeeSyncStatus`, which still has a fallback path, before calling this workstream complete.

### P0-E — Business Directory and organization search

| Layer | Affected file | Current role | Proposed change |
|---|---|---|---|
| Canonical router | `server/routers/businesses.ts` | `searchBusinesses` already queries `business_profiles` and throws an unavailable error instead of using samples. | Preserve router as the only organization result source; add fields only if they map to real persisted columns. |
| Search page | `client/src/pages/BusinessDirectorySearch.tsx` | Defines `FALLBACK_ORGANIZATIONS_DATABASE`, merges it with results, uses it as empty result, and injects fake county, contact, rating, reviews, score, description, and website values. | Delete/retire the static organisation catalogue and merge logic. Map only router fields; render explicit result-empty and query-error states. |
| Directory landing | `client/src/pages/BusinessDirectory.tsx` | Defines static categories/sector/trending/county data and renders named AAR Hospital/default location/default description fallback. | Scope the named organization fallback into P0-E. Replace spotlight with `null`/empty state when no canonical result exists. Separate generic UI filter labels from data-bearing catalogues for a subsequent taxonomy review if not resolved in this package. |
| Explorer | `client/src/pages/BusinessDirectoryExplore.tsx`, `client/src/lib/ecosystemIntelligence.ts` | Contains data-bearing example organizations and trend metadata. | Include in the P0 hardcode sweep when it can render organization facts; otherwise document technical presentation-only entries and leave them for P1 taxonomy normalization. |
| Cards and profile links | `client/src/components/BusinessCard.tsx`, `client/src/pages/BusinessProfile.tsx` | Render query result links and profile route. | Ensure empty search has no fabricated link; preserve existing database-first Phase 4 profile behavior. |
| Tests | New `businessDirectoryDatabaseFirst.test.ts` plus existing organization remediation tests. | No focused test currently verifies that static search records cannot leak into a no-result query. | Add tests for zero DB rows, DB failure, query filtering, absence of fallback imports, and cross-organization profile isolation. |

**Dependency chain:** `business_profiles/business_service_offerings` → `businesses.searchBusinesses` → `BusinessDirectory`, `BusinessDirectorySearch`, explorer/cards → `/directory/:slug` → database-first `BusinessProfile`.

**Source and readiness:** The managed database contains 622 business profiles and 39 offerings. Search router behavior is already compliant. P0-E primarily removes the client-side duplicate catalogue and named/default data, preserving URL filters and all real profile links.

## 5. Cross-workstream implementation order

| Sequence | Work | Why this order prevents incorrect behavior |
|---:|---|---|
| 1 | Baseline and test-fixture design | Current tests rely on seeds. Isolate fixtures before removing runtime fallbacks so test failures identify genuine compatibility gaps. |
| 2 | P0-A schema readiness and verified-source intake | Poll tables are absent. No router rewrite should ship until the DB contract and real editorial records exist. |
| 3 | P0-B notices | Tables and records exist; removes public-information masking with low schema risk. |
| 4 | P0-D journeys | Tables and records exist; preserves direct-link and variant behavior while removing sensitive guidance fallbacks. |
| 5 | P0-C CKM | Broadest consumer surface; apply after shared empty/not-found/error contract patterns are proven by notices and journeys. |
| 6 | P0-E Business Directory | Search router is already canonical; removal of UI duplication follows the verified empty-state pattern. |
| 7 | Cross-system hardcode audit and visual regression | Searches changed paths for prohibited static data and verifies no P0 screen silently substitutes content. |

No workstream may move from planning to implementation without separate explicit approval. P0-A additionally requires a dedicated migration approval because it changes managed database schema.

## 6. Required validation plan

### Unit and router regressions

| Test ID | Required assertion |
|---|---|
| P0-POLL-01 | No production procedure imports `SEED_POLLS` or reads/writes an in-memory poll response store. |
| P0-POLL-02 | Empty poll table returns `[]`; detail lookup returns `NOT_FOUND`; no illustrative ID, count, analytics, or source URL is returned. |
| P0-POLL-03 | A persisted poll, response, receipt, and published aggregate are returned accurately and survive a fresh caller/request. |
| P0-NOTICE-01 | Database error and zero rows never return `FALLBACK_NOTICES` or `FALLBACK_SOURCES`. |
| P0-NOTICE-02 | Published source, list, detail, read, save, history, filter-ribbon, and not-found behavior operate from canonical rows. |
| P0-CKM-01 | No production router imports `server/seeds/ckm`; every list returns `[]` and every missing detail returns `NOT_FOUND`/`null` by explicit contract. |
| P0-CKM-02 | Canonical organisation, location, contact, law, workflow, service, article, and search records are accurately scoped by slug/jurisdiction/filter. |
| P0-JOURNEY-01 | Database failure/no record does not return `SEED_JOURNEY_TEMPLATES`; passport variant alias continues to resolve only to an existing canonical template. |
| P0-JOURNEY-02 | A database create/update/remove of a template/node changes the returned and rendered journey after invalidation/reload. |
| P0-DIRECTORY-01 | Empty business query renders no static organisation, contact, location, rating, score, review count, or profile URL. |
| P0-DIRECTORY-02 | Database error renders unavailable state; stored business update changes search/card output; one organization never shows another’s profile data. |
| P0-SCAN-01 | Static scan of P0 production paths fails if `FALLBACK_NOTICES`, `FALLBACK_SOURCES`, `SEED_POLLS`, `POLL_RESPONSES_STORE`, `VERIFIED_*`, `SEED_JOURNEY_TEMPLATES`, `FALLBACK_ORGANIZATIONS_DATABASE`, `AAR Hospital`, or data-bearing default IDs remain in a production fallback path. |

### Browser and visual verification

The implementation package must verify public Home, Notices, Notice Detail, Polls, CKM Knowledge, Workflow, Directory, Directory Search, and organization-profile routes at desktop and mobile widths. For each page, test loading, canonical-result, zero-result, not-found, and simulated unavailable states. UI verification must confirm that an unavailable state is clear and does not preserve stale static cards behind a spinner.

### Managed-database verification

For each workstream, read the target table before and after approved migrations. Use non-destructive count and targeted-record verification queries. For P0-A, verify `civic_poll_*` table creation, indexes, foreign-key/uniqueness design, and zero-row handling before inserting an independently sourced poll record. Do not seed demonstrative civic data.

## 7. Rollout, monitoring, and rollback

### Rollout controls

1. Create a checkpoint before each independently approved workstream.
2. Run migrations through the managed Supabase migration mechanism only after reviewing generated/reconciled SQL.
3. Release router and UI changes together for each workstream so a compliant empty state exists before fallback removal is visible.
4. Monitor server logs for `NOT_FOUND`, query failures, and fallback-marker strings; the target is **zero fallback-marker executions** after deployment.
5. Review user-facing error volume and zero-result rates after release. A high rate is a data-coverage finding, not permission to restore static content.

### Rollback procedure

| Condition | Safe rollback |
|---|---|
| Router/UI regression after fallback removal | Restore the immediately preceding code checkpoint. Do **not** reintroduce static data; retain the truthful unavailable state while correcting the canonical query. |
| P0-A migration issue | Roll back application code first. Preserve additive tables and rows unless a separately reviewed migration rollback proves they are safe to remove. |
| Missing canonical content discovered | Keep zero-result/unavailable UI and create a verified-data intake task. Do not copy prototype seed content into production. |
| Incorrect canonical record displayed | Correct or unpublish the persisted record through the authorized data-governance path; invalidate query caches and verify provenance. |

## 8. Approval gates

| Gate | Required approval |
|---|---|
| P0-A schema migration | Separate explicit approval for managed Supabase DDL and the existing civic-poll migration contract. |
| P0-A data population | Separate confirmation of source-verification and editorial provenance for each initial civic poll. |
| P0-B through P0-E implementation | Explicit approval of this P0 package or separately scoped workstream approval. |
| Any migration beyond civic polls | Separate approval if inspection reveals a genuine schema gap; no schema deletion is in scope. |
| RLS/grants/runtime configuration | Explicitly excluded; requires separate security-governance approval. |

## 9. Final implementation recommendation

Approve P0-B, P0-D, P0-C, and P0-E as a code-only database-first fallback-removal package after the listed regression fixtures are designed. Keep P0-A civic polls as a distinct two-step package: first its additive migration and source-verification intake, then its router/UI replacement. This ordering removes the most dangerous existing public-data masking while preserving the rule that no source-verified data may be invented to fill a schema.

No remediation has been initiated by this plan.
