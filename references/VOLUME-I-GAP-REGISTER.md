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

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Canonical taxonomy and category CRUD | `taxonomy` router, CKM taxonomy structures, Navigate search | Needs Expansion | Add a governed human-intent taxonomy that does not duplicate existing CKM categories. |
| Intent-to-journey, organization, knowledge, document, location, service, and regulation mappings | Existing taxonomy and CKM relationship surfaces | Needs Expansion | Define canonical relationship types and completeness rules; backfill only through reviewed CKM records. |
| Full Volume I intent coverage | No evidence of a complete explicit list for all stated objectives | Missing | Seed vocabulary and mapping workflow, not hard-coded civic content. |

## Chapter 4 — User Archetypes

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Inclusion, profile, household, and accessibility foundations | Existing profile/household/inclusion models and Accessibility Hub | Needs Expansion | Add governed archetype records with needs, constraints, preferences, trust, and accessibility profiles. |
| Every listed archetype mapped to needs and journeys | No complete canonical matrix found | Missing | Create data-driven archetype capabilities and mappings. |
| Low-literacy, disability, senior, offline, and emergency support | Existing accessibility/offline/emergency foundations | Needs Refinement | Audit actual interaction accommodations and create visible, voluntary preference controls. |

## Chapter 5 — Universal Interaction Model

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Touch, search, map, offline, AI, multilingual, guest and anonymous support | React UI, Universal Search, maps, offline packs, public routes, existing language/inclusion structures | Needs Expansion | Build an interaction capability matrix and expose supported modes consistently. |
| Voice, camera, QR, OCR, barcode, notifications | No end-to-end constitutional evidence located | Missing | Evaluate against privacy, accessibility, offline, and device contracts before adding. |
| Large text, screen reader, low bandwidth | Accessibility Hub and constitution references | Needs Refinement | Perform browser and assistive-technology validation rather than relying on component presence. |

## Chapter 6 — Journey Architecture

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Intent, eligibility, requirements, organizations, documents, steps, alternatives, risks, completion | CKM workflows, UDRE rules/results, journey/resume surfaces | Needs Expansion | Establish an explicit journey-component coverage matrix and missing-component indicators. |
| State, resume, analytics, trust, knowledge, AI, maps | Existing journey/resume, OPS, CKM, UDRE, and map surfaces | Needs Refinement | Verify end-to-end state recovery, consent-aware analytics, and explainable recommendation evidence. |
| Continuous compliance and monitoring | Governance and OPS foundations | Needs Expansion | Map journey dependencies to monitored policies and change flags. |

## Chapter 7 — Navigation Engine

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Intent resolution and deterministic journey recommendation | UDRE, taxonomy, Navigate, and search | Needs Refinement | Separate suggestions from decisions and make recommendation rationale inspectable. |
| Context, location, relationship, knowledge, and organization graphs | CKM relationship structures and map/context surfaces | Needs Expansion | Define graph-query contracts and source/verification constraints. |
| Alternatives, emergency, offline, predictive routing | Existing emergency search path and offline foundation | Needs Expansion | Add safe fallback ordering and a no-network routing test matrix. |

## Chapter 8 — Search Experience

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Natural-language, knowledge, organization, journey, document, law, location search | Universal Search and CKM search surfaces | Needs Refinement | Document corpus coverage, filters, ranking, and source verification display. |
| Autocomplete, suggestions, ranking | Existing search UI and taxonomy/search APIs | Needs Expansion | Add trust-aware ranking and deterministic empty/offline recovery states. |
| Semantic, voice, image, OCR, barcode, QR, personalized, offline search | Semantic/voice/image/OCR/barcode/QR evidence incomplete | Missing / Needs Expansion | Implement only through governed capability declarations and explicit privacy/offline designs. |

## Chapter 9 — Personal Workspace

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Public/anonymous-first discovery and consent-aware profile context | Public procedures, profile/household structures, constitution | Needs Refinement | Verify no mandatory account gate across discovery and journey entry routes. |
| Saved journeys, bookmarks, history, continue journey, checklists, temporary workspace | Resume and user-context foundations | Needs Expansion | Map current persistence and lifecycle to an explicit anonymous/local-first workspace model. |
| Offline downloads, local encryption, consented cross-device sync, reminders | Offline packs foundation; full workspace evidence incomplete | Missing / Needs Expansion | Define secure storage and consent requirements before data-model changes. |

## Chapter 10 — Guidance Model

| Requirement group | Evidence | Classification | Additive action |
|---|---|---|---|
| Step-by-step, legal, document, context, trust, completion, and continuous guidance | CKM, UDRE, law/source, workflow, emergency, and disclosure foundations | Needs Expansion | Build a reusable guidance renderer that requires evidence, alternatives, uncertainty, and recovery actions. |
| Adaptive and AI guidance | UDRE and AI-learning/OPS surfaces | Needs Refinement | Preserve deterministic authority; expose rationale and no-AI alternatives. |
| Visual, map, emergency, accessibility guidance | Map, emergency, inclusion, and accessibility surfaces | Needs Expansion | Standardize accessible multimodal fallback and emergency prioritization. |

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
