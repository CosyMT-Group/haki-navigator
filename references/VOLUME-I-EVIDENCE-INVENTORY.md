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
| 3. Human Intent Model | Taxonomy, life events, workflows, identity, business, emergency, UDRE query and orchestration | Missing canonical taxonomy artifact | No confirmed canonical **Human Intent** taxonomy with required mappings to journeys, organisations, knowledge, documents, locations, services, and regulations |
| 4. User Archetypes | `shared/userArchetypes.ts` (30-archetype catalog), `drizzle/schema.ts` (`user_archetypes`, `user_archetype_journey_mappings`), `server/routers/userArchetypes.ts`, `client/src/pages/UserArchetypeDirectory.tsx`, `server/userArchetypes.test.ts` | **Evidenced** | 30 canonical archetypes with needs, capabilities, constraints, preferred interactions, accessibility flags, and supported intent slugs. 24 tests pass. Routes `/archetypes` and `/archetypes/:slug` live. AccessibilityHub links to directory. |
| 5. Universal Interaction Model | Touch/web, search, maps/location, offline packs, accessibility, notices, no-login public routes | Needs expansion | Voice, camera, QR/OCR/barcode, multilingual, anonymous/guest governance, AI conversation, and modality-specific failure/offline behavior need evidence or additive implementation |
| 6. Journey Architecture | CKM workflows/steps, required documents, laws, organisations, UDRE, Orchestrator, resume and analytics structures | Needs refinement | Explicit costs, risks, dependencies, alternatives, continuous compliance, trust and map integration need end-to-end coverage validation |
| 7. Navigation Engine | Taxonomy, UDRE plans/query, location finder, emergency execution, offline packs | Needs expansion | Explicit intent resolution, contextual/predictive/rerouting, relationship/knowledge/organisation graph traversal, and offline routing need formal interface/test evidence |
| 8. Search Experience | UniversalSearch, UDRE cross-entity query, CKM search, workflow/knowledge/organisation/law data | Needs expansion | Semantic, voice, image/OCR/barcode/QR, autocomplete/suggestions, trust/personalized/offline ranking require evidence or compliant reuse/implementation |
| 9. Personal Workspace | Profile, household, my journeys, resume, offline packs, notices | Needs expansion | Privacy-first anonymous/temporary workspace, bookmarks/history/preferences/language/reminders, encrypted local storage, and consented sync need evidence or scoped implementation |
| 10. Guidance Model | Workflow renderer, orchestrator, decision explainer, location finder, emergency and legal/knowledge surfaces | Needs refinement | Adaptive, visual, accessibility, trust, completion, and continuous guidance behavior require journey-level verification |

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
| 3. Human Intent Model | `Navigate.tsx`, `ContextIntakePage.tsx`, `OrchestratorPage.tsx` | taxonomy and UDRE routers; CKM workflow, service, organisation, location, law, and document structures | `server/haki.test.ts` establishes journey template behavior only | Missing canonical intent taxonomy and end-to-end mapping tests |
| 4. User Archetypes | `shared/userArchetypes.ts`, `server/routers/userArchetypes.ts`, `client/src/pages/UserArchetypeDirectory.tsx` | `UserArchetypeRow`, `UserArchetypeJourneyMappingRow`, `UserArchetypeSlug`, `UserArchetypeGroup`, `UserArchetypeAccessibilityFlag` | `server/userArchetypes.test.ts` — 24 tests (catalog unit + tRPC router, all in-memory, all pass) | **Complete** — 30 archetypes, 7 groups, all groups covered, all accessibility flags validated |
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
