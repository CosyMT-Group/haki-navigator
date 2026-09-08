# HAKI Navigator — Project-Wide Database-First Forensic Audit

**Audit date:** 15 August 2026  
**Scope:** Read-only inspection of the repository, runtime data contracts, tRPC routers, React consumers, static-data indicators, and project-configuration persistence.  
**Change boundary:** No application code, schema, migration, Supabase data, runtime configuration, or UI was changed by this audit.

## Method and interpretation

The audit applied the following distinction. User-interface text, layout, icons, technical constants, generic empty states, and generic error states are not treated as violations. A value is recorded as a violation only when it represents HAKI-managed, civic, organization, service, journey, notice, location, contact, metric, count, badge, status, or other real-world platform information that is embedded in production code or used after a database/API failure.

The review covered the major production source surfaces under `server/routers`, `client/src/pages`, `client/src/components`, canonical schema contracts, and repository governance references. It identified **at least 20 active hardcoded-information source clusters**. This is a source-cluster count, not a count of every individual literal: a single poll dataset, notice catalogue, or organization fallback catalogue can contain dozens of individual facts.

## A. Global rule status

> **Status: PARTIALLY applied.**

The rule is implemented correctly in the recently remediated Phase 4 organization-profile path, but it is not applied project-wide. Multiple core features still return static seed or fallback information when their database queries are unavailable or empty. The clearest counterexamples are the complete in-memory poll system, the notice-board fallback catalogue, CKM fallback entities, journey-template seed fallbacks, and static frontend organization fallback records.

The repository's stated rule is unambiguous: the application must obtain HAKI-managed information through PostgreSQL/Supabase, backend procedures, and typed frontend queries; missing data must produce an honest state rather than manufactured content (`references/FROZEN_DATABASE_FIRST_RULE.md`, lines 8–26). Current production behavior does not consistently meet that rule.

## B. Persistence status

> **Status: NO automatic project-level enforcement mechanism was verified.**

The rule is preserved in the repository at `references/FROZEN_DATABASE_FIRST_RULE.md` and is referenced by the Phase 4 audit, remediation record, and tracker. The document declares that it applies to future HAKI work and defines the required flow and completion gate.

However, the current project configuration search found **no `database-first` project instruction or persistent configuration entry**. A repository document is durable source material, but it is not evidence that every future coding session automatically loads or enforces it before implementation. Therefore the rule is **documented but not automatically enforced**. No project-configuration change was made during this read-only audit.

## C. Codebase audit

| Area | Confirmed active hardcoded-information source clusters | Assessment |
|---|---:|---|
| Backend/router logic | 10 | High-risk; several procedures substitute or generate civic, journey, knowledge, analytics, or organization information. |
| Frontend/pages/components | 10 | High-risk; several pages merge static records into query results or render fallback datasets directly. |
| Configuration/project governance | 0 data catalogues; 1 enforcement gap | No production civic dataset was confirmed in runtime configuration, but no automatic project-level rule was found. |
| Tests and seed modules | Numerous, permitted only in isolation | Seed data is acceptable in test/development fixtures. It becomes a violation where a production router imports or serves it. |

### Confirmed backend clusters

| File and procedure | Evidence | Classification |
|---|---|---|
| `server/routers/polls.ts` | `SEED_POLLS` (lines 59–244) is returned by `listPolls` (272–296) and `getPollBySlug` (302–307); submissions mutate memory (321–362); analytics invent weighted distributions, counties, themes, and counts (365–427). | **Critical** |
| `server/routers/notices.ts` | `FALLBACK_SOURCES` (9–23) and `FALLBACK_NOTICES` (25–476) are served by home, list, detail, and source procedures after database errors or missing rows (505–556, 584–826). | **Critical** |
| `server/routers/ckm.ts` | Imports `VERIFIED_*` arrays from `server/seeds/ckm` (24–31) and serves/fabricates organization, location, contact, law, workflow, service, and search data on fallback paths (115–172, 240–855). | **Critical** |
| `server/routers/journey.ts` | `SEED_JOURNEY_TEMPLATES` replaces database templates, nodes, and slug lookup when the DB is unavailable or empty (113–208). | **Critical** |
| `server/routers/cipe.ts` | Seed consultations, identity-verification records, and memoranda remain available through production fallback paths. | **High** |
| `server/routers/humanIntent.ts` | `CANONICAL_INTENT_CATALOG` is returned when the database is absent or no record is found (99–113). | **High** |
| `server/routers/citizen.ts` | A category-based `defaultData` object supplies organization/performance information when query paths do not return canonical rows (195–223 onward). | **High** |
| `server/routers/pel.ts` | `createFallbackJourneyBundle` fabricates journey guidance after missing or failed database retrieval (435–483); fallback search content is also constructed. | **High** |
| `server/routers/taxonomy.ts` | Taxonomy hierarchy supports an explicit canonical fallback dataset when managed taxonomy is absent. | **High** |
| `server/routers/phase5Intelligence.ts` | `getSemanticMetrics` returns hardcoded values, KCB metrics, trend percentages, provenance, confidence, and sample sizes when the table is empty (48–95). | **High** |

### Confirmed frontend clusters

| File and component/page | Evidence | Classification |
|---|---|---|
| `client/src/pages/BusinessDirectorySearch.tsx` | `FALLBACK_ORGANIZATIONS_DATABASE` (69+) is merged with server results (528–558), becomes the entire result set on no results (559–560), and injects default county, contact, score, rating, count, and website values (537–555). | **Critical** |
| `client/src/pages/Emergency.tsx` | Database category/contact queries are replaced by `ALL_EMERGENCY_CATEGORIES` and `STATIC_CONTACTS` when no rows arrive (541–573). | **Critical** |
| `client/src/pages/Phase5IntelligenceDashboard.tsx` | `MOCK_TIME_SERIES` drives the primary trend chart (16–21 and chart use later in the page); default preset and comparison industries are also static. | **High** |
| `client/src/pages/ContextIntakePage.tsx` | `KENYA_COUNTIES` and `COMMON_DOCUMENTS` are embedded as data-bearing lists (54–66). | **High** |
| `client/src/pages/IdentityDomain.tsx` | `IDENTITY_WORKFLOWS` and `QUICK_CONTACTS` embed journey and contact information in the UI (36, 104). | **High** |
| `client/src/pages/Profile.tsx` | `KENYA_COUNTIES` is a hardcoded geographical reference list (17). | **Medium** |
| `client/src/pages/Home.tsx` | `EXAMPLE_SITUATIONS` and navigation action data are static (45 onward). Generic prompt examples are permissible, but any actual service/civic routing content should be reviewed against taxonomy data. | **Medium** |
| `client/src/pages/KnowledgeBase.tsx` | Static organization-type/domain/type filter lists coexist with canonical CKM/taxonomy data. | **Medium** |
| `client/src/components/DomainBadge.tsx` and `TaxonomyNav.tsx` | DB-driven taxonomy is present, but fallback/category presentation maps require separation between technical presentation metadata and civic category data. | **Medium** |
| `client/src/lib/categoryFilterMetadata.ts` and related directory components | Static filter metadata can become a second source of category/count/badge information where it mirrors taxonomy or directory records. | **Medium** |

## D. Critical violations and intended canonical sources

| Priority | File / component | Hardcoded information and failure mode | Why it belongs in Supabase | Intended canonical source |
|---|---|---|---|---|
| P0 | `server/routers/polls.ts` | Entire poll catalogue, issuers, questions, deadlines, response counts, regional analytics, themes, and mutable responses are process-local. | Polls and responses are civic records; values must survive restart and be attributable. | A durable civic-poll, poll-option, poll-response, and poll-analytics contract; none was verified as the live source for this router. |
| P0 | `server/routers/notices.ts` | Authorities, notices, dates, counties, sources, and counts are displayed after DB errors. | Notices and source status are public information whose accuracy changes. | Existing `notices`, `notice_sources`, `notice_tags`, `notice_versions`, and related tables. |
| P0 | `client/src/pages/BusinessDirectorySearch.tsx` | Static organizations are mixed with query results and inject fictional defaults. | Organization identity, address, contact, verification, rating, and count data must be singular and organization-scoped. | `business_profiles`, `business_service_offerings`, and canonical directory router results. |
| P0 | `server/routers/ckm.ts` | Seed organizations, locations, contacts, laws, workflows, services, life events, and articles are served on fallback. | CKM tables already represent the intended source of truth. | `ckm_organisations`, `ckm_locations`, `ckm_contacts`, `ckm_laws`, `ckm_workflows`, `ckm_services`, and knowledge tables. |
| P0 | `server/routers/journey.ts` | Journey templates and process steps are substituted with seed objects. | Journey guidance, fees, timelines, and requirements must be maintained as canonical records. | `journey_templates` and `journey_nodes`. |
| P1 | `client/src/pages/Emergency.tsx` | Static emergency categories and hotline contacts replace query results. | Emergency contacts and category instructions require current verified provenance. | Emergency/CKM contact and category tables already queried by the page. |
| P1 | `server/routers/phase5Intelligence.ts` + `client/src/pages/Phase5IntelligenceDashboard.tsx` | Empty database produces fabricated metrics; a mock chart remains visible even when query data exists. | Metrics, provenance, confidence, and time series must be traceable to persisted observations. | `phase5_semantic_metrics`, analytics events, provenance records, and a persisted time-series/aggregation contract. |
| P1 | `server/routers/cipe.ts` | Consultations, verification, and memoranda have seed/memory fallback paths. | Participation records must be source-verifiable and durable. | Existing `consultations`, `consultation_questions`, `consultation_audit_events`, participation and response tables. |
| P1 | `server/routers/humanIntent.ts` and `server/routers/pel.ts` | Intent and journey bundles are returned/generated from static fallbacks. | Intent mapping and guidance drive citizen actions and need a canonical trace. | `human_intents`, `human_intent_mappings`, journeys, CKM knowledge, and evidence records. |
| P1 | `ContextIntakePage.tsx` and `IdentityDomain.tsx` | Counties, documents, identity workflows, and contacts are embedded in page code. | Geographic, document, workflow, and contact information must change with data records. | Taxonomy, administrative-area, journey, institution, contact, and official-document records. |

## E. Areas already correct or materially improved

The Phase 4 organization profile retrieval path is materially compliant. `server/routers/businesses.ts` reads `business_profiles`, service offerings, locations, documents, media, and organization announcements by `businessProfileId` (150–228). A missing profile returns `NOT_FOUND`; a failed canonical lookup returns an unavailable error rather than falling back to Muthokinju or another seed profile. The Phase 4 React page consumes the typed query result and its products, locations, documents, and communication panels now show honest unavailable states rather than substituting a catalogue.

The organization-notification and announcement analytics router was also remediated in the preceding checkpoint to use `business_announcements`, `organization_announcement_events`, and `platform_notifications`, rather than the removed sample organization records. The organization remediation regression suite verifies missing-slug behavior, source isolation, and the absence of `SAMPLE_BUSINESSES` in production routers.

Several general patterns are also directionally correct: tRPC is the standard transport, Drizzle/PostgreSQL provides the intended data layer, taxonomy and CKM have canonical tables, and many pages call typed queries. Those strengths do not negate the active fallback paths identified above.

## F. Data-source and connection gaps

| Feature | Existing source / intended source | Current connection failure |
|---|---|---|
| Public notices | Notice tables exist. | Router falls back to embedded notices and sources instead of honest error/empty states. |
| Civic polls | No durable source was verified for the active router. | Entire lifecycle is static/in-memory; schema and router contract are required before a compliant migration. |
| CKM search and profiles | CKM tables exist. | Router uses seed arrays when database retrieval is absent, incomplete, or unsuccessful. |
| Journeys | Template and node tables exist. | Router uses seed journey templates when the DB has no result or errors. |
| Organization directory search | Business profile tables and search procedure exist. | Frontend merges query results with a large static fallback catalogue and invents missing fields. |
| Emergency | Queries for categories and contacts exist. | UI renders static category/contact records when query data is unavailable. |
| Phase 5 intelligence | Semantic metric, event, and provenance tables exist. | Backend invents metric rows on empty data; UI chart is wired to mock series. |
| Participation / CIPE | Consultation and response tables exist. | Production paths retain seed/memory consultation and response behavior. |

## G. Duplicate sources of truth

The most significant duplicates are the database tables versus their fallback counterparts: notice tables versus `FALLBACK_NOTICES`/`FALLBACK_SOURCES`; CKM tables versus `VERIFIED_*` arrays; journey tables versus `SEED_JOURNEY_TEMPLATES`; business tables versus `FALLBACK_ORGANIZATIONS_DATABASE`; emergency queries versus `STATIC_CONTACTS`/`ALL_EMERGENCY_CATEGORIES`; and Phase 5 tables versus static metric/chart data.

These are not harmless display defaults. In several places the duplicate source is selected after a database error or a zero-row result, so it masks broken data flow and produces an apparently functional but inaccurate platform.

## H. Future coding guarantee

The rule cannot currently be guaranteed to apply automatically in every future session. The repository documentation is clear and should be treated as authoritative during manual review, but the audit found no matching persistent project-level configuration instruction that forces agents or developers to load it before work begins.

To establish a real future coding gate, a separately approved governance action should add the rule and the following pre-implementation checklist to the persistent project instructions, then require it in code review and tests:

1. Identify all information the feature displays.
2. Identify its canonical Supabase source.
3. Reuse the existing schema, helper, and tRPC procedure where available.
4. Connect the UI through a typed query.
5. Remove any static duplicate or fallback dataset.
6. Verify loading, empty, unavailable, and error states.
7. Prove that a database mutation changes the rendered UI.
8. Re-run a static fallback scan and focused regression test.

If a canonical source is unknown or missing, implementation must stop at a truthful unavailable state or a separately approved schema/data-contract plan; it must not invent a record.

## I. Final declaration

> **The HAKI Navigator Database-First / Zero-Hardcoded-Information rule is PARTIALLY applied. Future HAKI Navigator coding tasks will require a persistent project-level coding gate, a canonical-source review, typed database-to-UI wiring, fallback removal, and mutation-based verification before the rule can be claimed as automatically enforced.**

## Recommended approval sequence

1. Approve a narrow governance change to persist the coding gate as a project-level instruction and add a repeatable compliance checklist.
2. Approve a P0 civic-information package covering polls, notices, CKM, journeys, and Business Directory search; each needs replacement of runtime fallbacks with canonical queries and honest unavailable states.
3. Approve a P1 data-contract package for Phase 5 time series, emergency data, CIPE participation, and intent/PEL fallbacks.

No implementation work is authorized or included by this audit.
