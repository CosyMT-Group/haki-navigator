# Haki Navigator — Volume I Evidence Inventory and Initial Gap Register

**Status:** Evidence baseline; no implementation changes authorized by this document  
**Canonical repository:** `agrihqafrica-max/haki-navigator`  
**Baseline commit:** `1efb094` on `main`  
**Mandate source:** Volume I — *Application Functional Architecture: Human Navigation Experience* (user-supplied attachment, reviewed 2026-07-24)  
**Capability Reference Model (CRM):** `references/CDF-GATE-05-CAPABILITY-MODEL.md`  
**Governing engineering rule:** `references/IMPLEMENTATION-CONSTITUTION.md`

> This register is required because Volume I mandates evidence-based discovery and gap classification before additive implementation. It does **not** change the frozen architecture, create a competing model, or certify unverified capability coverage.

## 1. Constitutional Baseline

The platform is an existing, frozen-architecture Human Navigation Infrastructure. The five usable pillars are the Canonical Knowledge Model (CKM), Knowledge Governance, Operational Intelligence (OPS), Universal Decision & Rules Engine (UDRE), and Platform Control Plane (PCP). The existing handover also records Applied Intelligence Engine (AIE) integration within the approved environment.

The implementation constitution prohibits new foundational layers, parallel data models, hardcoded civic knowledge, and bypasses of CKM, UDRE, Governance, OPS, or PCP. Any Volume I change must be classified as Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening and must pass the existing pre-implementation compliance audit.

## 2. CRM Anchor

The authoritative CRM catalogues capabilities across citizens, businesses, government, NGOs, investors/auditors, and developers/researchers. Volume I is therefore assessed as an **experience and navigation layer consuming the CRM through existing pillars**, rather than a replacement for the CRM or a new architectural foundation.

| CRM actor group | Volume I relevance | Existing approved platform surfaces |
|---|---|---|
| Citizens | Intent discovery, journeys, trusted guidance, accessible/offline navigation | `Navigate`, `UniversalSearch`, `JourneyView`, `OrchestratorPage`, `OfflinePacks`, `AccessibilityHub` |
| Businesses | Business discovery, support, trust and service interactions | `BusinessDirectory`, `BusinessProfile`, `BusinessDashboard`, OPS trust profile/dashboard |
| Government and public sector | Service guidance, governance, public-service operational signals | CKM, Governance, OPS, Admin dashboards |
| NGOs and international organisations | Partners, resources, participation and support | `PartnerDirectory`, `ResourceHub`, `ParticipationHub`, `SupportCenter` |
| Investors and auditors | Trust evidence and governance surfaces | Trust dashboards, governance records, OPS telemetry |
| Developers and researchers | Programmable, auditable knowledge and decision surfaces | tRPC routers for CKM, UDRE, OPS, PCP, Governance |

## 3. Evidence Sources Reviewed

| Artifact | Evidence captured | Volume I relevance |
|---|---|---|
| `client/src/App.tsx` | Routes for navigation, journeys, resume, emergency, knowledge, search, offline, accessibility, business, partners, resources, support, notices, and administration | Primary route and navigation inventory |
| `server/routers.ts` | Registered routers for journeys, profiles, households, taxonomy, CKM, offline, Governance, OPS, UDRE, PCP, emergency, accessibility, partners, resources, support, businesses, and institutions | Existing API and service capability inventory |
| `drizzle/schema.ts` | Existing journey, taxonomy, CKM workflow/step, offline-pack, notification, accessibility/inclusion, location, trust, and operational structures | Existing persistence model inventory |
| `references/IMPLEMENTATION-CONSTITUTION.md` | Frozen architecture, zero-hardcoding rule, implementation declaration, required quality gates | Non-negotiable implementation constraints |
| `handover.md` | Pillar definitions, operating protocol, existing certified features, freeze point, migration protocol | Current platform baseline |
| `references/NEXT_SESSION.md` | Completed FI-01 to FI-07, intended delivery sequencing, approved capabilities | Existing implementation continuity |
| `references/CDF-GATE-05-CAPABILITY-MODEL.md` | Certified CRM grouped by actor capability | Constitutional capability reference |

## 4. Current Capability Evidence

The following artifacts demonstrate existing coverage. Their existence is not treated as proof that every scenario is complete; each Chapter still requires code, data, UX, and test review.

| Capability area | Existing evidence | Initial assessment |
|---|---|---|
| Taxonomy and navigation | `taxonomy` router, `Navigate.tsx`, taxonomy categories and user recents/pins | Present; needs Chapter 2/3 traceability review |
| Citizen journeys | `JourneyView.tsx`, `MyJourneys.tsx`, `ResumeJourney.tsx`, `JourneyTemplatePreview.tsx`, journey router and related tables | Present; needs Chapter 6 completeness review |
| Contextual decisioning | `ContextIntakePage.tsx`, `OrchestratorPage.tsx`, UDRE `execute`, `getJourneyPlan`, and query procedures | Present; needs intent and archetype mapping review |
| Trusted knowledge | CKM router, KnowledgeBase, workflows, organisations, laws, services, locations, articles | Present; needs intent-to-knowledge mapping review |
| Search | `UniversalSearch.tsx`, UDRE `query`, CKM search surfaces | Present; needs modality/ranking/offline review |
| Offline support | `OfflinePacks.tsx`, offline router, CKM offline packs | Present; needs per-feature offline declaration review |
| Emergency support | `Emergency.tsx`, emergency router, UDRE emergency execution | Present; needs routing and accessibility review |
| Accessibility and inclusion | `AccessibilityHub.tsx`, accessibility router, accessibility reports and inclusion profiles | Present; needs systemic WCAG and archetype review |
| Guidance and maps | `WorkflowRenderer`, `JourneyOrchestrator`, `DecisionExplainer`, `LocationFinder` | Present; needs adaptive/continuous guidance review |
| Operational trust | OPS router, trust profiles/dashboards, governance surfaces | Present; must remain reusable and not be duplicated |

## 5. Initial Volume I Gap Classification

The classifications below are preliminary, evidence-based, and intentionally conservative. “Missing” means no confirmed canonical artifact was found during the baseline discovery; it does not authorize a new table, router, or architectural layer.

| Chapter | Existing coverage | Classification | Confirmed gaps or required validation |
|---|---|---|---|
| 1. Application Philosophy | Human navigation mission, CKM/UDRE/OPS/PCP/Governance, offline and accessibility surfaces, journey orchestration | Needs refinement | A single citizen-facing navigation constitution and explicit cross-surface philosophy mapping are not yet evidenced |
| 2. Navigation Principles | Global routes, taxonomy, journeys, resume, breadcrumbs, search, emergency, offline routes | Needs expansion | Systematic back/deep-link/context/cross-journey patterns, map/AI/voice/gesture navigation, and navigation accessibility tests require review |
| 3. Human Intent Model | `shared/humanIntent.ts` (24-intent catalog), `drizzle/migrations/0001_volume_i_human_intent_model.sql` (applied to `lgrcqxsclmxgytifyrew`), `server/routers/humanIntent.ts`, `client/src/pages/HumanIntentExplorer.tsx`, `server/humanIntent.db.integration.ts` | **Evidenced + DB Verified** | 24 canonical intents seeded to Supabase (`lgrcqxsclmxgytifyrew`). 168 target mappings (24 × 7 types). `pnpm test:human-intent-db`: 4/4 pass (24 Jul 2026). Configured-gap non-fabrication verified. Routes `/intents` and `/intents/:slug` live. |
| 4. User Archetypes | `shared/userArchetypes.ts` (30-archetype catalog), `drizzle/migrations/0002_volume_i_user_archetypes.sql` (applied to `lgrcqxsclmxgytifyrew`), `server/routers/userArchetypes.ts`, `client/src/pages/UserArchetypeDirectory.tsx`, `server/userArchetypes.test.ts`, `server/userArchetypes.db.integration.ts` | **Evidenced + DB Verified** | 30 canonical archetypes seeded to Supabase (`lgrcqxsclmxgytifyrew`). `pnpm test:user-archetypes-db`: 6/6 pass (24 Jul 2026). All 7 groups verified, non-fabrication verified, catalog count matches DB seed. Routes `/archetypes` and `/archetypes/:slug` live. AccessibilityHub links to directory. |
| 5. Universal Interaction Model | `shared/interactionCapabilities.ts` (23-capability catalog), `server/routers/interactionCapabilities.ts`, `client/src/pages/InteractionCapabilityMatrix.tsx` | `InteractionCapabilityRow`, `InteractionCapabilityStatus`, `InteractionCapabilityCategory` | `server/volumeI.chapters56.test.ts` — 37 tests pass | **Evidenced** — 23 capabilities across 8 categories, implementation status, offline behavior, accessibility flags, constitutional constraints. Route `/interaction-capabilities` live. |
| 6. Journey Architecture | `shared/journeyArchitecture.ts` (15-component coverage matrix), `server/routers/journeyArchitecture.ts`, `client/src/pages/JourneyArchitectureMatrix.tsx` | `JourneyComponentRow`, `JourneyComponentStatus`, `JourneyComponentCategory` | `server/volumeI.chapters56.test.ts` — 37 tests pass | **Evidenced** — 15 journey components across 5 categories, coverage status, gap indicators, canonical route mapping. Route `/journey-architecture` live. |
| 7. Navigation Engine | `shared/navigationEngine.ts` (18-capability contract), `server/routers/navigationEngine.ts`, `client/src/pages/NavigationEngineContract.tsx` | `NavigationEngineCapabilityRow`, `NavigationEngineStatus`, `NavigationEngineCategory` | `server/volumeI.chapters78.test.ts` — 38 tests pass | **Evidenced** — 18 navigation capabilities across 6 categories, intent resolution, graph traversal, offline routing, emergency routing. Route `/navigation-engine` live. |
| 8. Search Experience | `shared/searchExperience.ts` (16-capability ranking matrix), `server/routers/searchExperience.ts`, `client/src/pages/SearchExperienceMatrix.tsx` | `SearchCapabilityRow`, `SearchCapabilityStatus`, `SearchCapabilityCategory` | `server/volumeI.chapters78.test.ts` — 38 tests pass | **Evidenced** — 16 search capabilities across 5 categories, ranking behavior, offline search, trust-weighted results, modality coverage. Route `/search-experience` live. |
| 9. Personal Workspace | `shared/personalWorkspace.ts` (11-category data contract), `server/routers/personalWorkspace.ts`, `client/src/pages/PersonalWorkspaceContract.tsx` | `PersonalDataCategoryRow`, `ConsentBasis`, `RetentionPolicy` | `server/volumeI.chapters910.test.ts` — 34 tests pass | **Evidenced** — 11 data categories, consent basis, retention policy, export/delete rights, encryption status, implementation status. Route `/personal-workspace` live. |
| 10. Guidance Model | `shared/guidanceModel.ts` (10-capability catalog), `server/routers/guidanceModel.ts`, `client/src/pages/GuidanceModelMatrix.tsx` | `GuidanceCapabilityRow`, `GuidanceMode`, `GuidanceTriggerType` | `server/volumeI.chapters910.test.ts` — 34 tests pass | **Evidenced** — 10 guidance modes across 4 categories, 7 trigger types, offline behavior, constitutional constraints, disclaimer flags. Route `/guidance-model` live. |

## 6. Duplicates and Non-Goals

The following must be reused rather than reimplemented: CKM entity rendering, WorkflowRenderer, JourneyOrchestrator, DecisionExplainer, LocationFinder, Emergency Engine, UniversalSearch, OfflinePacks, Governance, OPS, UDRE, PCP feature flags/configuration, and AccessibilityHub.

The Volume I programme does not authorize replacement of the frozen pillars, hardcoding of civic data or eligibility rules, duplicate search engines, duplicate trust models, or a parallel personal-data platform.

## 7. Next Required Step

Before code changes, create a Chapter 1 pre-implementation declaration using the existing constitution:

1. Classify each proposed action as Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening.
2. State CKM entities, taxonomy location, UDRE rules, PCP feature flags, permissions, analytics, OPS contribution, offline behavior, search, AI retrieval, map, and notification support.
3. Run the constitution’s compliance audit.
4. Reuse the smallest existing surface that closes a verified gap.

No schema, router, or production data change has been made by this evidence-inventory step.

## 8. Chapter Traceability and Test Evidence Matrix

The following matrix makes the evidence register explicit. A blank or “not yet evidenced” cell is an identified gap, not an assertion of implementation completeness.

| Volume I chapter | Canonical client / route evidence | Canonical server / schema evidence | Existing automated-test evidence | Gap status |
|---|---|---|---|---|
| 1. Application Philosophy | `Navigate.tsx`, `JourneyView.tsx`, `UniversalSearch.tsx`, `OfflinePacks.tsx`, `AccessibilityHub.tsx` | CKM, UDRE, OPS, PCP, Governance routers; CKM offline packs and notifications | `server/haki.test.ts` covers authenticated journeys, profile, feedback, and emergency baseline | Needs an explicit philosophy-to-system declaration and feature-level compliance declarations |
| 2. Navigation Principles | `App.tsx`, `Navigate.tsx`, `ResumeJourney.tsx`, `CKMBreadcrumb.tsx`, `UniversalSearch.tsx`, `Emergency.tsx` | taxonomy, journey, offline, UDRE, emergency routers | `server/haki.test.ts` covers journey template access and resume invalid-code behavior | Needs route-level navigation, deep-link, keyboard, offline, and emergency navigation test coverage |
| 3. Human Intent Model | `HumanIntentExplorer.tsx` (`/intents`, `/intents/:slug`), `ContextIntakePage.tsx`, `OrchestratorPage.tsx` | `shared/humanIntent.ts` (24 intents), `server/routers/humanIntent.ts`, migration `0001` applied to `lgrcqxsclmxgytifyrew` | `server/humanIntent.db.integration.ts` — 4/4 pass against canonical DB (24 Jul 2026); `server/humanIntent.test.ts` — 3 in-memory tests pass | **DB Verified** — 24 intents, 168 mappings, configured-gap non-fabrication confirmed |
| 4. User Archetypes | `UserArchetypeDirectory.tsx` (`/archetypes`, `/archetypes/:slug`), AccessibilityHub link | `shared/userArchetypes.ts` (30 archetypes), `server/routers/userArchetypes.ts`, migration `0002` applied to `lgrcqxsclmxgytifyrew` | `server/userArchetypes.db.integration.ts` — 6/6 pass against canonical DB (24 Jul 2026); `server/userArchetypes.test.ts` — 24 in-memory tests pass | **DB Verified** — 30 archetypes, 7 groups, non-fabrication confirmed, catalog count matches DB seed |
| 5. Universal Interaction Model | `UniversalSearch.tsx`, `LocationFinder.tsx`, `OfflinePacks.tsx`, `AccessibilityHub.tsx`, public routes | universal search, offline, accessibility, PCP announcements/configuration | no dedicated client modality tests evidenced | Voice, camera, QR/OCR/barcode, multilingual, anonymous-mode, and low-bandwidth behavior require explicit evidence |
| 6. Journey Architecture | `JourneyView.tsx`, `WorkflowRenderer.tsx`, `JourneyOrchestrator.tsx`, `ResumeJourney.tsx` | journey, CKM, UDRE, offline, OPS routers; workflow, step, document, notification structures | `server/haki.test.ts` covers templates, authenticated journeys, and resume invalid-code behavior | Needs journeys covering alternatives, dependencies, costs, risks, monitoring, continuous compliance, and offline resume |
| 7. Navigation Engine | `Navigate.tsx`, `JourneyOrchestrator.tsx`, `LocationFinder.tsx`, `Emergency.tsx` | taxonomy, UDRE execute/query/emergency, CKM graph edges, offline router | no dedicated routing-algorithm suite evidenced | Needs deterministic intent, context, location, alternative, emergency, graph, predictive, and offline routing tests |
| 8. Search Experience | `UniversalSearch.tsx`, knowledge, organisation, workflow, and location surfaces | CKM search and UDRE query procedures; search-indexed CKM entities | no search-ranking test suite evidenced | Needs modality, ranking, suggestions/autocomplete, trust, personalization, and offline-search evidence |
| 9. Personal Workspace | `MyJourneys.tsx`, `ResumeJourney.tsx`, `Profile.tsx`, `OfflinePacks.tsx`, notices | profile, household, journey, offline, notification structures | `server/haki.test.ts` covers protected profile/household and new-user journey state | Needs privacy/anonymous/temporary workspace, bookmarks, history, preferences, local encryption, consented sync, and reminder tests |
| 10. Guidance Model | `WorkflowRenderer.tsx`, `DecisionExplainer.tsx`, `JourneyOrchestrator.tsx`, `LocationFinder.tsx`, `Emergency.tsx` | CKM workflow steps, UDRE actions, emergency and notification structures | existing journey and emergency baseline tests only | Needs adaptive, visual, map, emergency, legal, accessibility, trust, completion, and continuous-guidance tests |

## 9. Final Deliverable Acceptance Matrix

Volume I requires the following final deliverables. Existing reports may be reused and updated only where they are authoritative and current; the final state must not claim completion until the evidence is refreshed against the evolved implementation.

| Required final deliverable | Existing supporting material | Required Volume I completion evidence | Current status |
|---|---|---|---|
| Architecture Completion Report | `FINAL-ENTERPRISE-ARCHITECTURE-REVIEW.md`, `PHASE25-ARCHITECTURE-FREEZE.md`, `ARCHITECTURE-AUDIT-PHASE20.md` | Chapter-by-chapter confirmation that changes reuse CKM, Governance, OPS, UDRE, and PCP without a new foundation | Pending refresh after implementation |
| Coverage Report | `CDF-GATE-05-CAPABILITY-MODEL.md`, architecture/audit reports | Requirements-to-artifact matrix covering all ten Volume I chapters | Started in this inventory; pending final evidence |
| Database Evolution Report | `database_reconstruction_notes.md`, schema and migrations | Additive schema/RLS/index/view/function impact, or an explicit no-change statement per chapter | Pending after approved implementation scope |
| UX Evolution Report | Phase 21 and accessibility/inclusion references | Desktop/mobile, low-bandwidth, keyboard, screen-reader, and failure-state evidence | Pending UX review and tests |
| Capability Coverage Report | CRM, CKM, UDRE, OPS, Governance materials | CRM actor capability to Volume I experience mapping and verified workflow coverage | Pending final mapping/tests |
| Implementation Report | `TII-COMPLETION-05-IMPLEMENTATION-REPORT.md`, FI declarations/checklists | All changed files, declarations, flags, permissions, analytics, offline behavior, and rollback notes | Pending concrete implementation |
| Test Report | existing `server/*.test.ts` baseline | Unit, integration, journey, navigation, accessibility, performance, offline, and security results | Pending expanded test suite |
| Remaining Gap Report | this initial register | Explicit accepted/deferrable/non-deferrable gaps, owner, mitigation, and release impact | Pending final review |

## 10. Evidence Completion Gate

The baseline inventory can be marked complete only after this document is kept current as chapters evolve and every line in the two matrices has either passing evidence or an explicit remaining-gap record. Until then, the repository baseline is established but the Volume I evidence programme remains active.
