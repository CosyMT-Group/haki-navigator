# Volume I Chapter 1 — Application Philosophy Implementation Declaration

**Status:** Partially implemented; final cross-surface validation pending  
**Scope:** Application philosophy and cross-cutting experience constraints  
**Constitutional baseline:** Existing five-layer architecture—CKM, Governance, OPS, UDRE, and PCP—remains authoritative. No new parallel foundation, shadow data store, or bypass path is permitted.[1]

## 1. Purpose

Haki Navigator is to behave as a human-navigation system rather than a document catalogue, form directory, or opaque automated decision-maker. The application must help a person understand a situation, discover relevant public or civic pathways, assess eligibility and requirements, complete steps, recover from failure, and retain control of privacy, data sharing, and next actions.

The implementation must remain additive. Existing CKM entities supply verified knowledge, UDRE supplies deterministic evaluation and rendering, Governance supplies trust and accountability, OPS supplies operational learning, and PCP supplies configuration and safe rollout.[1] [2]

## 2. Canonical Philosophy Contract

The following contract is the binding interpretation of Chapter 1 for all Volume I changes.

| Principle | Required system behaviour | Existing foundation reused | Acceptance evidence |
|---|---|---|---|
| Human-first | Language, choices, and state must reflect a person’s stated situation and never force expert terminology as a prerequisite. | CKM plain-language articles, life events, taxonomy, UDRE result rendering | Intent, archetype, and guidance flows accept understandable descriptions and expose plain-language explanations. |
| Journey-first | A user can enter through a life event, intent, service, organisation, location, search result, or emergency surface and obtain a resumable path. | CKM workflows/life events, `journey` router, Resume Journey UI | Entry-point parity and resume-state tests. |
| Privacy-first | No optional personal context is required merely to discover public information; data requests must be minimal and consent-aware. | public CKM/UDRE reads, profile/household models, Governance policies | Anonymous/public discovery remains available; authenticated enrichment is explicit. |
| Offline-first | Essential guidance must fail safely when connectivity is poor and make offline availability clear before a user depends on it. | CKM offline packs, offline router, Offline Packs UI | Offline pack eligibility, stale-state, cached guidance, and recovery tests. |
| Trust-first | Guidance must distinguish verified information, uncertainty, source material, user choice, and emergency escalation. | CKM verification metadata, laws, sources, Governance, OPS signals | Evidence/verification display and no-fabrication tests. |
| Knowledge-first | Knowledge is reused from CKM and never copied into page-specific hard-coded content. | CKM entities, taxonomy, universal search, UDRE | All new renderers retrieve canonical entities by route/query. |
| Context-aware | Voluntary context such as location, household situation, accessibility preference, and task progress can refine—not silently determine—guidance. | profile, household, inclusion, taxonomy recents/pins, UDRE context | Context use is explainable, editable, and does not block baseline navigation. |
| AI-assisted, not AI-dependent | AI or heuristic routing can suggest and explain; deterministic CKM/UDRE rules remain the authority for decisions. | UDRE rules/decisions and existing explainers | Suggestions expose their basis and offer alternative/manual routes. |
| Universally usable | Essential journeys remain operable via keyboard, assistive technology, low-bandwidth UI, offline packs, and non-textual interaction extensions where supported. | Accessibility Hub, inclusion data, offline services | Accessibility and low-bandwidth acceptance tests. |
| Scalable by design | New capabilities are feature-flagged, observable, reviewed, and attached to existing reusable models rather than one-off infrastructure. | PCP flags, OPS analytics, Governance policies | Declaration, flag, analytics, rollout, and rollback evidence for every substantive feature. |

## 3. Additive Implementation Plan

Chapter 1 itself does not justify a replacement application shell or a new database foundation. Its implementation is through a shared **Human Navigation Contract** that will be represented in existing taxonomy metadata, CKM relationship records, UDRE context inputs, PCP feature flags, and OPS telemetry.

The implementation will first introduce typed shared definitions and read-only resolver logic for the intent, archetype, guidance, trust, and offline states required by later chapters. It will then adapt existing entry points—Navigate, Universal Search, Journey, Resume Journey, Emergency, Offline Packs, and Accessibility Hub—to consume that contract. No user-facing civic fact will be hard-coded; all guidance remains sourced through CKM, UDRE, or governed content records.

## 4. Architecture and Safety Guardrails

| Guardrail | Enforced approach |
|---|---|
| No architecture replacement | Reuse existing CKM, Governance, OPS, UDRE, and PCP routers, tables, policies, telemetry, and flags. |
| No direct UI database access | Client surfaces use tRPC procedures only. |
| No uncontrolled data acquisition | New knowledge or external data requires provenance, verification status, trust classification, and governance compatibility. |
| No silent personalization | Context inputs remain voluntary, visible, correctable, and explainable. |
| No fabricated support | User-facing content must not invent civic requirements, eligibility, contacts, rights, or outcomes. |
| No unsafe automation | Routing suggestions must preserve human review, alternatives, uncertainty, and emergency escalation. |
| No destructive migration | Schema changes, if later required, must be additive, reversible where possible, migration-reviewed, and covered by tests. |

## 5. Feature Declaration Requirements for Later Chapters

Before any Chapter 2–10 implementation starts, its declaration must identify the CKM entities, taxonomy location, UDRE rules and context keys, PCP flag, permission surface, OPS events, offline behaviour, accessibility impact, security/privacy impact, rollout condition, and rollback plan. This extends the established FI declaration format rather than duplicating it.[3]

## 6. Chapter 1 Acceptance Criteria

Chapter 1 is complete only when the following conditions can be demonstrated:

1. The shared Human Navigation Contract exists as typed, testable code and is reused across the Volume I implementations.
2. Existing public discovery remains usable without optional authentication or personal data.
3. Every new guidance surface exposes verification/trust state, evidence, alternatives, and a recoverable next action.
4. Every new routing or personalization surface is feature-flagged, observable through OPS, and governed through existing policy surfaces.
5. Existing mature navigation, knowledge, workflow, privacy, offline, and accessibility functionality remains intact, as shown by regression tests and manual route review.

## 7. Implementation Record

The first additive implementation is now present and intentionally reuses existing platform boundaries:

| Deliverable | Canonical location | Status |
|---|---|---|
| Typed Human Navigation Contract | `shared/humanNavigation.ts` | Implemented |
| Accessible trust, availability, and user-choice disclosure | `client/src/components/GuidanceDisclosure.tsx` | Implemented |
| Feature-flag evaluation through PCP | `client/src/hooks/useHumanNavigationContract.ts` | Implemented; an explicit PCP disable wins, while legacy deployments remain transparently safe until the flag record is provisioned |
| Anonymized exposure telemetry through OPS | `client/src/hooks/useHumanNavigationDisclosureTelemetry.ts` | Implemented; no optional personal context is collected |
| PCP rollout seed and rollback metadata | `drizzle/0021_human_navigation_contract_rollout.sql` | Implemented; applies the `human_navigation_contract` flag and its provision audit record additively when migrations run |
| Navigate entry point reuse | `client/src/pages/Navigate.tsx` | Implemented |
| Universal Search entry point reuse | `client/src/pages/UniversalSearch.tsx` | Implemented; emergency fast-path remains ahead of disclosure telemetry |
| Journey entry point reuse | `client/src/pages/JourneyView.tsx` | Implemented; preserves existing CKM/UDRE journey state and resume behavior |
| Resume Journey entry point reuse | `client/src/pages/ResumeJourney.tsx` | Implemented; preserves code-based recovery flow |
| Offline Packs entry point reuse | `client/src/pages/OfflinePacks.tsx` | Implemented; explicitly identifies offline-ready guidance without changing pack behavior |
| Emergency entry point reuse | `client/src/pages/Emergency.tsx` | Implemented; appears only after a category is selected so urgent contacts remain primary |
| Accessibility Hub entry point reuse | `client/src/pages/AccessibilityHub.tsx` | Implemented; preserves profile-backed preference controls |
| Contract unit tests | `server/humanNavigation.test.ts` | Passing (3/3) |

`pnpm check` passes after the cross-surface implementation. The repository-wide test command still contains pre-existing database-dependent suites that cannot connect in this sandbox because the configured TLS database connection is unavailable; this is tracked as an environment-validation gap rather than being treated as a Chapter 1 regression.

The remaining Chapter 1 work is to apply and verify the `human_navigation_contract` PCP migration in the approved deployment environment and complete browser/manual regression review. Chapter 1 remains partially implemented until those evidence gaps are closed.

## References

[1]: ./IMPLEMENTATION-CONSTITUTION.md "Haki Navigator Implementation Constitution"
[2]: ./CDF-GATE-05-CAPABILITY-MODEL.md "Capability Model Reference"
[3]: ./IMPLEMENTATION-DECLARATION-FI-01.md "Feature Implementation Declaration Template"
