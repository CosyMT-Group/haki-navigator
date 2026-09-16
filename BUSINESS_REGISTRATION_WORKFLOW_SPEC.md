# Business Registration Workflow — Experience and Architecture Specification

**Status:** Partially implemented on 2026-09-14. The two routes with current, verified BRS sources (Business Name and Private Limited Company) now use canonical CKM records. A data-backed UDRE recommendation model and verified coverage for other entity types remain future work.

## Executive outcome

HAKI Navigator will guide a person from “I want to start a business” to a saved, evidence-backed action plan and a clear handoff to the appropriate official service. It will not submit a registration or represent itself as the registering authority.

This is the reference pattern for all HAKI navigation workflows: discover, understand, decide, prepare, act through the authoritative service, return, and continue.

## Evidence and existing-system fit

### Observed

| Existing element | Evidence | Reuse decision |
| --- | --- | --- |
| Business-structure chooser | `client/src/pages/ChooseBusinessEntity.tsx` at `/start-a-business/choose` | Extend |
| Entity detail and journey entry | `client/src/pages/BusinessEntityRoute.tsx` | Extend |
| Saved, authenticated journey progression | `server/routers/journey.ts`, `active_journeys`, `action_completions` | Reuse |
| Journey templates and ordered nodes | `journey_templates`, `journey_nodes` in `drizzle/schema.ts` | Reuse |
| Official forms with source and verification metadata | `official_forms` in `drizzle/schema.ts`; `businessFormation.getFormsForJourney` | Reuse |
| Explicit external-service handoff | `OfficialServiceHandoffCard` in `JourneyView.tsx` | Reuse |
| Step provenance, feedback and blocked-step reporting | `JourneyView.tsx` | Reuse |

### Architecture gap to resolve before implementation

`shared/businessEntityTypes.ts` and `shared/businessFormationDecision.ts` currently contain business structures, regulatory descriptions, document lists, questions, and recommendation rules in source code. Those are HAKI-managed real-world information and decision logic. They must not remain a runtime source of truth.

**Required target flow:**

`PostgreSQL/Supabase → backend/tRPC → React Query → UI`

The target must reuse the existing journey and official-form architecture. A data-contract and migration proposal is required before moving this content into production; this document deliberately does not invent a schema or seed regulatory facts.

## Product intent

| Audience | Job | Success condition |
| --- | --- | --- |
| Prospective founder | Understand which lawful route to explore and what to do next | Leaves with a verified, understandable plan and correct official destination |
| Returning founder | Resume preparation or registration work | Sees the next incomplete action and prior blockers without re-answering everything |
| Assisted user | Complete the journey with a helper, limited digital confidence, or weak connectivity | Can understand, save, print/share, and safely resume the plan |
| HAKI content/admin team | Maintain guidance responsibly | Changes have source, verification status, effective date, and visible impact |

**Trust boundary:** A recommendation is explanatory decision support, not legal, tax, licensing, investment, or registration advice. Official requirements, fees, availability, and service outcomes remain the responsibility of the relevant authority.

## Capability and information architecture

```text
Start a business
├─ Understand the journey
│  ├─ What HAKI can help with
│  └─ What must be done with the official authority
├─ Choose a structure
│  ├─ Guided questions
│  ├─ Explainable comparison
│  └─ Browse all verified options
├─ Prepare a plan
│  ├─ Eligibility and readiness
│  ├─ Documents and information
│  ├─ Official forms
│  ├─ Fees, timing and source status
│  └─ Dependencies and risks
├─ Complete registration
│  ├─ Official-service handoff
│  ├─ Self-recorded completion/status
│  └─ Blocker reporting and recovery
└─ Continue after registration
   ├─ Tax and statutory setup
   ├─ County and sector licences
   ├─ Banking, employment and operations journeys
   └─ Keep evidence and return to the plan
```

### Canonical information categories

| Information displayed | Canonical source required | UI behavior if unavailable |
| --- | --- | --- |
| Entity type, legal route, eligibility, documents, obligations | Approved canonical knowledge/journey record with provenance | State that verified guidance is unavailable; do not show a substitute |
| Questions and decision rules | Approved UDRE/canonical decision-rule records | Offer browse/compare only; do not generate a recommendation |
| Steps, forms, fees, authority, external handoff | `journey_templates`, `journey_nodes`, `official_forms`, authoritative organization/service records | Show step-level unavailable/error state and preserve progress |
| Founder’s selections, progress, notes and reported blockers | `active_journeys`, `action_completions`, existing journey feedback/blocker path | Preserve locally only where explicitly supported; explain unsaved state |
| Post-registration obligations | Linked canonical journeys/services, scoped by verified answers | Show only verified, applicable continuations; otherwise state no guidance is connected |

## End-to-end workflow

### 1. Entry and orientation

**Entry points:** Search/Ask HAKI, the Business Registration category, saved journeys, direct route, and related organization/service pages.

The landing surface answers four questions before asking for data:

1. What this journey helps the person do.
2. That HAKI guides and does not register a business for them.
3. Whether sign-in is needed now (it is not required for exploration; it is required to save progress).
4. The official authority and verification/freshness status of the available guidance.

Primary actions: **Find a suitable structure** and **Compare structures**. Secondary action: **Resume saved plan** when one exists.

### 2. Decision support and comparison

The person may use a short guided assessment or compare options directly. Every question includes “Not sure” where an answer is non-obvious; no answer is silently inferred.

Results must show:

- “May suit your answers” rather than a definitive instruction.
- The specific answers/rules that affected the result, in plain language.
- At least one meaningful alternative where the evidence supports it.
- Liability, ownership, governance, continuing obligations, and source/freshness.
- Whether HAKI has a verified detailed journey for that option.

If no decision-rule data is connected, the guided assessment is unavailable with a reason; comparison remains available only for verified records.

### 3. Route confirmation and plan creation

Before a plan is saved, show a confirmation page:

- selected route and why it was selected;
- the official authority/service;
- an honest estimate only when sourced;
- preparatory requirements and outstanding unknowns;
- privacy statement explaining what HAKI stores and what is never sent to the authority;
- “Start and save my plan” (authenticated) or “Preview the plan” (anonymous).

On starting, create one `active_journeys` record using the existing protected journey flow. Store only answers necessary for the plan; do not request identity numbers, credentials, payment details, or documents unless a separately approved secure collection capability exists.

### 4. Readiness workspace

The active journey uses the existing ordered-node model, but groups nodes into understandable phases:

| Phase | User outcome | Example node types |
| --- | --- | --- |
| Decide | The route is understood and confirmed | compare, understand implications, choose route |
| Prepare | Required information is ready | identity/document checklist, name ideas, ownership details |
| Submit officially | The person completes the authoritative transaction | official portal/office handoff, official form reference |
| Confirm | The person records the verified outcome | certificate/receipt available, outcome pending, correction needed |
| Operate lawfully | Relevant next journeys are visible | tax, local licence, sector-specific compliance |

Each node contains: purpose, authoritative organization, required inputs, prerequisites, sourced timing/fees only when verified, source/freshness, action, and recovery path. Nodes may be complete, current, blocked, pending external outcome, skipped with reason, or unavailable.

### 5. Official-service handoff

The handoff is a deliberate, unmistakable boundary:

- Name the destination authority/service and display its verified URL.
- Say exactly what happens there and what HAKI does not do.
- Open external destinations only after an explicit action.
- Offer a return action: “I completed this,” “I am waiting for an outcome,” or “I was blocked.”
- Never claim submission, payment, approval, certificate issuance, or completion without user-reported or authority-integrated evidence.

### 6. Return, tracking and recovery

On return, a user chooses a truthful status. “Completed” confirms their own action was done; it does not imply authority approval. “Waiting for outcome” keeps the next action visible without artificial deadlines. “Blocked” collects a plain-language reason and offers verified alternatives only where present.

The journey dashboard prioritizes the current action, previously reported blocker, last updated date, and resume capability. It must not convert an API failure into “all steps complete” or “no requirements.”

### 7. Post-registration continuation

After the route is recorded as complete, present a scoped “What may be next” area. It is a set of linked canonical journeys, not an unverified generic checklist. Each continuation explains why it may apply, its source, and whether HAKI has verified guidance.

## Screen and responsive system

| Surface | Purpose | Wide behavior | Narrow behavior |
| --- | --- | --- | --- |
| Business entry | Orient and begin | Summary beside clear actions | Summary first, stacked actions |
| Structure chooser | Decide or compare | Assessment and comparison can coexist | Assessment first; comparison cards stack |
| Comparison detail | Make a confident route choice | Two-column implications/requirements | Single-column sections; persistent start action |
| Plan confirmation | Set expectations and save | Summary with preparatory checklist | One task group at a time; clear sign-in continuation |
| Active journey | Complete and recover | Progress/context column with node workspace | Current node first; compact phase progress; no horizontal overflow |
| Official handoff | Make boundary clear | Inline card beside action context | Full-width card before external action |
| Outcome/continuation | Track and move forward | Status plus related journeys | Status first; related journeys as vertical cards |

## Component and design-system integration

| Decision | Element | Rationale |
| --- | --- | --- |
| Reuse | `Button`, `Card`, `Badge`, `Progress`, `Dialog`, `Skeleton`, `EmptyStateCard` | Existing interaction and visual contracts |
| Reuse | `ProvenanceChip`, `OfficialFormCard`, `OfficialServiceHandoffCard`, `JourneyStateChip`, `JourneyFrictionAlert` | Existing trust, form, handoff and recovery semantics |
| Extend | `DecisionQuestionFlow` | Add accessible error/retry state, rule explanation, “not sure,” and data-driven questions |
| Extend | Journey node composition | Add phase, prerequisite, external-outcome and unavailable states without duplicating the journey engine |
| Proposed | `RouteRationalePanel` composition | Shows non-authoritative recommendation explanation, alternatives and source; no new visual token required |
| Proposed | `ReadinessChecklist` composition | Groups existing journey-node requirements with status and recovery affordances |

Use existing semantic tokens and Lucide icon system. No new brand colors, typefaces, or decorative illustration system is proposed.

## State model

| State | Required response |
| --- | --- |
| Loading | Skeleton preserves hierarchy; never display made-up facts or counts |
| No verified route | Explain that a detailed verified guide is not connected; offer authoritative organization discovery where available |
| Partial route | Show verified steps and identify the unavailable portion; do not imply completeness |
| Decision data unavailable | Disable guided recommendation with a specific reason; preserve direct comparison |
| Network/API error | State that information could not load, offer retry, preserve saved inputs/progress |
| Anonymous user | Allow exploration; explain sign-in value before plan persistence |
| Permission/session loss | Preserve local form inputs where safe; route to sign-in with the return path |
| External handoff | Explain destination and return expectation before leaving HAKI |
| Pending authority outcome | Show “awaiting outcome,” not success; give only sourced follow-up guidance |
| Blocked | Capture reason, retain context, offer retry/alternate verified path or feedback |
| Stale/verification-expired | Warn specifically and remove actionability if the governing data policy requires it |
| Offline/weak network | Keep already-loaded plan readable; queue only explicitly supported non-sensitive progress updates |

## Accessibility, privacy and trust requirements

- Use semantic headings, fieldsets/legends for grouped questions, labelled controls, visible focus, keyboard-operable choices, and live announcements for recommendation/status changes.
- Do not use colour alone for status; pair text and iconography.
- Use touch targets appropriate for small screens and support 200% zoom with no hidden primary action.
- Support long names, translated content, low literacy assistance, and plain-language explanations without changing official source wording.
- Do not ask for passwords, identity numbers, payment credentials, or document uploads in this journey.
- Display source name, source link where public, verification tier, and last verified date for every regulatory action or requirement.
- Keep recommendation wording explicitly non-determinative and distinguish user-reported completion from authority-confirmed outcome.

## Universal HAKI workflow contract

Every future workflow—civil registration, tax, employment, land, health, consumer rights, public participation, emergency navigation, and organization services—uses the same lifecycle:

```text
Intent → eligibility/context → verified options → decision explanation → readiness
→ authoritative action/handoff → user-reported or integrated status → recovery
→ next applicable journey
```

The domain changes the information and risk controls, not the core trust model. High-stakes flows (emergency, legal, health) add domain-specific escalation and safety gates; participation adds consent, receipt and lifecycle tracking; organization-owned workflows add verified access control.

## Implementation sequence

1. **Data gate:** inventory every business-formation fact and rule currently in TypeScript; map it to an approved canonical source and provenance record. Do not migrate or seed until the data contract is explicitly approved.
2. **Data path:** replace runtime reads of `BUSINESS_ENTITY_TYPES` and `BUSINESS_FORMATION_QUESTIONS` with canonical backend procedures. Replace the journey router’s seed fallback for production data with honest unavailable/error behavior.
3. **Decision engine:** express approved questions and outcomes in the established UDRE/canonical rule architecture; retain explanation metadata for every recommendation.
4. **Experience:** extend the existing chooser, entity-detail route and `JourneyView` with route rationale, readiness phases, external-outcome states, and continuation links.
5. **Persistence and safety:** reuse `active_journeys`/`action_completions`; add no sensitive document storage or authority-submission behaviour.
6. **Verification:** test authoritative-source changes reflected after reload; test loading, unavailable, error, anonymous, authenticated, blocked, external-handoff, pending-outcome and narrow-screen paths.

## Acceptance criteria

1. **Given** an anonymous visitor with verified business-structure data, **when** they start the business journey, **then** they can compare routes without signing in and can see provenance and the navigator boundary.
2. **Given** approved decision data and completed answers, **when** the visitor requests guidance, **then** the interface presents a non-determinative result, explains the inputs/rules involved, and offers a comparison route.
3. **Given** no approved decision data, **when** the visitor opens the chooser, **then** guided recommendation is unavailable with an explanation and no hardcoded substitute appears.
4. **Given** an authenticated founder starting a verified route, **when** they save the plan, **then** they can return to the same incomplete action after reload and retain only approved journey data.
5. **Given** an external registration action, **when** the founder opens the official service, **then** HAKI clearly identifies the authority, states that HAKI is not submitting the registration, and provides a truthful return-status path.
6. **Given** a data/API failure or zero verified records, **when** the journey renders, **then** it shows loading, unavailable, or error recovery—not fabricated documents, fees, entities, progress, or success.
7. **Given** keyboard navigation, 200% zoom, or a narrow viewport, **when** the founder completes the flow, **then** all choices, status, source information and primary actions remain operable and readable.

## Quality review

| Category | Status | Evidence / constraint |
| --- | --- | --- |
| Human outcome | Pass | Clear route from intent to official action and continuation |
| Architecture | Pass for available routes | Entity comparison reads canonical CKM workflow records; a UDRE recommendation model remains unpopulated |
| Database-first compliance | Pass for available routes | Migration 0091 supplies the canonical workflow records and no runtime business-formation fact source remains in TypeScript |
| Reuse | Pass | Existing journey, form, handoff, provenance and progress assets retained |
| States | Pass | Ideal and non-ideal states specified |
| Accessibility/responsiveness | Pass | Requirements and surface behaviour specified; not yet rendered-tested |
| Trust/privacy | Pass | Explicit official boundary and no-sensitive-data rule |
| Validation | Pass | Type check and focused database-backed business-formation regression test run locally |
