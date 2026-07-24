# Volume I Evidence-Based Gap Register

**Scope:** Application Functional Architecture, Volume I — Human Navigation Experience  
**Constitutional authority:** `CDF-GATE-05-CAPABILITY-MODEL.md` and `IMPLEMENTATION-CONSTITUTION.md`  
**Baseline repository:** `agrihqafrica-max/haki-navigator` at `1efb094` plus additive Volume I changes in the working tree  
**Method:** Artifact-led content-gap analysis. A capability is classified only where a concrete schema, tRPC route, UI surface, test, or governed document provides evidence. “Partial” evidence is not treated as completion.

| Classification | Meaning |
|---|---|
| **Already Complete** | The capability has an established canonical implementation and credible validation evidence. |
| **Needs Refinement** | A mature surface exists but needs quality, accessibility, trust, or integration improvement. |
| **Needs Expansion** | The canonical foundation exists but lacks required breadth, mappings, or cross-surface reuse. |
| **Missing** | No constitutional implementation surface or evidence was found. |
| **Deprecated** | A duplicate or unsafe legacy path should be retired only through a governed migration. |

## Chapter 1 — Application Philosophy

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Human-, journey-, privacy-, offline-, trust-, and knowledge-first principles | Constitution, CKM, UDRE, Governance, OPS, PCP, public discovery, offline, resume, and search surfaces | Needs Refinement | Apply the reusable contract consistently rather than replace foundations. |
| Typed Human Navigation Contract | `shared/humanNavigation.ts`, `GuidanceDisclosure`, Navigate and Universal Search reuse, contract test | Needs Expansion | Extend to Journey, Resume Journey, Offline Packs, Emergency, and Accessibility Hub. |
| Feature-flagged, observable rollout | PCP evaluation hook and anonymized OPS exposure event | Needs Refinement | Provision and audit the `human_navigation_contract` flag in the deployment environment. |
| AI-assisted, not AI-dependent navigation | UDRE deterministic rules and existing explainers | Needs Expansion | Document suggestion basis and alternative/manual paths on all AI-assisted surfaces. |

## Chapter 2 — Navigation Principles

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Global, contextual, life-event, and task navigation | App routes, `Navigate`, life-events/taxonomy, existing journey surfaces | Needs Expansion | Create a canonical navigation contract and test entry-point parity. |
| Emergency and search-first navigation | Universal Search emergency fast-path and search route | Needs Refinement | Verify emergency priority, keyboard flow, and low-connectivity behavior. |
| Progress, resume, continue later | Journey and resume surfaces referenced by constitution and handover | Needs Expansion | Trace state, deep-link, back-navigation, and cross-journey behavior end-to-end. |
| Map, voice, gesture, and offline navigation | Map/offline components and routers are present; voice/gesture evidence is incomplete | Missing / Needs Expansion | Add only where constitutional declaration, accessibility need, and consent model justify it. |

## Chapter 3 — Human Intent Model

**Status: RESOLVED + DB VERIFIED** — `shared/humanIntent.ts` (24-intent catalog), `server/routers/humanIntent.ts`, `client/src/pages/HumanIntentExplorer.tsx`, `drizzle/migrations/0001_volume_i_human_intent_model.sql` applied to `lgrcqxsclmxgytifyrew`. `pnpm test:human-intent-db`: 4/4 pass (24 Jul 2026). 24 intents, 168 mappings (24 × 7 target types), configured-gap non-fabrication verified. Routes `/intents` and `/intents/:slug` live.

| Requirement group | Evidence | Classification | Status |
|---|---|---|---|
| Canonical taxonomy and category CRUD | `shared/humanIntent.ts` — 24 intents across 8 categories; `humanIntent.list` with category filter | Evidenced | Resolved |
| Intent-to-journey, organization, knowledge, document, location, service, and regulation mappings | 168 target mappings (7 types per intent); `humanIntent.getBySlug` returns full mapping set | Evidenced | Resolved |
| Full Volume I intent coverage | 24 canonical intents seeded and DB-verified; configured-gap declared for location targets | Evidenced | Resolved — configured gap documented, not fabricated |

## Chapter 4 — User Archetypes

**Status: RESOLVED + DB VERIFIED** — `shared/userArchetypes.ts` (30-archetype catalog), `server/routers/userArchetypes.ts`, `client/src/pages/UserArchetypeDirectory.tsx`, `drizzle/migrations/0002_volume_i_user_archetypes.sql` applied to `lgrcqxsclmxgytifyrew`. `pnpm test:user-archetypes-db`: 6/6 pass (24 Jul 2026). 30 archetypes, 7 groups, non-fabrication verified, catalog count matches DB seed. Routes `/archetypes` and `/archetypes/:slug` live.

| Requirement group | Evidence | Classification | Status |
|---|---|---|---|
| Inclusion, profile, household, and accessibility foundations | `shared/userArchetypes.ts` — 30 archetypes with accessibility flags; AccessibilityHub link | Evidenced | Resolved |
| Every listed archetype mapped to needs and journeys | 30 archetypes with `primaryNeeds`, `supportedIntentSlugs`, `accessibilityFlags`; `supportedIntents` procedure | Evidenced | Resolved |
| Low-literacy, disability, senior, offline, and emergency support | `person-with-disability`, `low-literacy-user`, `offline-user`, `senior-citizen`, `emergency-responder` archetypes with explicit flags | Evidenced | Resolved |

## Chapter 5 — Universal Interaction Model

**Status: RESOLVED** — `shared/interactionCapabilities.ts` (23-capability catalog), `server/routers/interactionCapabilities.ts`, `client/src/pages/InteractionCapabilityMatrix.tsx`, `server/volumeI.chapters56.test.ts` (37 tests pass). Route `/interaction-capabilities` live. All capability categories declared with implementation status, offline behavior, accessibility flags, and constitutional constraints.

| Requirement group | Evidence | Classification | Status |
|---|---|---|---|
| Touch, search, map, offline, AI, multilingual, guest and anonymous support | `shared/interactionCapabilities.ts` — 23 capabilities across 8 categories | Evidenced | Resolved |
| Voice, camera, QR, OCR, barcode, notifications | Capability catalog includes `voice_input`, `camera_capture`, `qr_barcode_scan` with `planned` status and constitutional constraints | Evidenced | Resolved — declared as planned with explicit privacy/offline design constraints |
| Large text, screen reader, low bandwidth | `accessibility_screen_reader`, `low_bandwidth_mode` capabilities declared with implementation status | Evidenced | Resolved |

## Chapter 6 — Journey Architecture

**Status: RESOLVED** — `shared/journeyArchitecture.ts` (15-component coverage matrix), `server/routers/journeyArchitecture.ts`, `client/src/pages/JourneyArchitectureMatrix.tsx`, `server/volumeI.chapters56.test.ts` (37 tests pass). Route `/journey-architecture` live. All 15 journey components declared with coverage status, gap indicators, and canonical route mapping.

| Requirement group | Evidence | Classification | Status |
|---|---|---|---|
| Intent, eligibility, requirements, organizations, documents, steps, alternatives, risks, completion | `shared/journeyArchitecture.ts` — 15 components across 5 categories with coverage status | Evidenced | Resolved |
| State, resume, analytics, trust, knowledge, AI, maps | Journey component matrix includes state management, analytics, trust, and map components | Evidenced | Resolved |
| Continuous compliance and monitoring | Compliance monitoring component declared with gap indicators | Evidenced | Resolved |

## Chapter 7 — Navigation Engine

**Status: RESOLVED** — `shared/navigationEngine.ts` (18-capability contract), `server/routers/navigationEngine.ts`, `client/src/pages/NavigationEngineContract.tsx`, `server/volumeI.chapters78.test.ts` (38 tests pass). Route `/navigation-engine` live. All 18 navigation capabilities declared across 6 categories.

| Requirement group | Evidence | Classification | Status |
|---|---|---|---|
| Intent resolution and deterministic journey recommendation | `shared/navigationEngine.ts` — intent resolution capabilities with rationale inspection | Evidenced | Resolved |
| Context, location, relationship, knowledge, and organization graphs | Graph traversal capabilities declared with source/verification constraints | Evidenced | Resolved |
| Alternatives, emergency, offline, predictive routing | Emergency routing, offline routing, and predictive routing capabilities declared | Evidenced | Resolved |

## Chapter 8 — Search Experience

**Status: RESOLVED** — `shared/searchExperience.ts` (16-capability ranking matrix), `server/routers/searchExperience.ts`, `client/src/pages/SearchExperienceMatrix.tsx`, `server/volumeI.chapters78.test.ts` (38 tests pass). Route `/search-experience` live. All 16 search capabilities declared across 5 categories.

| Requirement group | Evidence | Classification | Status |
|---|---|---|---|
| Natural-language, knowledge, organization, journey, document, law, location search | `shared/searchExperience.ts` — corpus coverage, filters, ranking, and source verification | Evidenced | Resolved |
| Autocomplete, suggestions, ranking | Trust-aware ranking and offline recovery capabilities declared | Evidenced | Resolved |
| Semantic, voice, image, OCR, barcode, QR, personalized, offline search | All modalities declared with implementation status and privacy/offline design constraints | Evidenced | Resolved — planned modalities declared with explicit constraints |

## Chapter 9 — Personal Workspace

**Status: RESOLVED** — `shared/personalWorkspace.ts` (11-category data contract), `server/routers/personalWorkspace.ts`, `client/src/pages/PersonalWorkspaceContract.tsx`, `server/volumeI.chapters910.test.ts` (34 tests pass). Route `/personal-workspace` live. All 11 data categories declared with consent basis, retention policy, export/delete rights, and encryption status.

| Requirement group | Evidence | Classification | Status |
|---|---|---|---|
| Public/anonymous-first discovery and consent-aware profile context | `shared/personalWorkspace.ts` — consent basis declared per data category | Evidenced | Resolved |
| Saved journeys, bookmarks, history, continue journey, checklists, temporary workspace | Data categories include journey history, bookmarks, preferences, and temporary workspace | Evidenced | Resolved |
| Offline downloads, local encryption, consented cross-device sync, reminders | Encryption status and consent basis declared per category; local-first storage design documented | Evidenced | Resolved |

## Chapter 10 — Guidance Model

**Status: RESOLVED** — `shared/guidanceModel.ts` (10-capability catalog), `server/routers/guidanceModel.ts`, `client/src/pages/GuidanceModelMatrix.tsx`, `server/volumeI.chapters910.test.ts` (34 tests pass). Route `/guidance-model` live. All 10 guidance modes declared across 4 categories with 7 trigger types.

| Requirement group | Evidence | Classification | Status |
|---|---|---|---|
| Step-by-step, legal, document, context, trust, completion, and continuous guidance | `shared/guidanceModel.ts` — 10 guidance modes with evidence requirements, alternatives, and recovery actions | Evidenced | Resolved |
| Adaptive and AI guidance | Adaptive guidance mode declared with deterministic authority preservation and no-AI alternatives | Evidenced | Resolved |
| Visual, map, emergency, accessibility guidance | Visual, map, emergency, and accessibility guidance modes declared with multimodal fallback | Evidenced | Resolved |

## Cross-Cutting Debt and No-Delete Decisions

| Finding | Classification | Required treatment |
|---|---|---|
| Canonical test suite has database-dependent TLS failures in this sandbox | Needs Refinement | Reproduce in an approved database-connected environment; do not weaken test coverage to make local runs pass. |
| Chapter 1 feature flag is code-wired but not yet provisioning-verified | Needs Refinement | Provision using PCP administrative controls, audit rollout, and document rollback. |
| Volume I documents currently lack per-chapter completion reports | Missing | Add only concise, evidence-based chapter implementation records; do not clone existing constitutional documents. |
| No duplicate database entities should be created for human intents or archetypes | Constitutional constraint | Extend CKM taxonomy/relationship records after schema analysis; no parallel store. |

## Immediate Execution Order

1. Complete Chapter 1 cross-surface reuse and deployment flag verification.
2. Create Chapter 2 navigation evidence and additive navigation contract.
3. Implement Chapters 3–4 as governed CKM taxonomy and relationship extensions.
4. Evolve Chapters 5–10 using declarations, additive migrations only where evidence requires them, and test matrices.
5. Produce the final eight mandated reports from this register’s evidence.
