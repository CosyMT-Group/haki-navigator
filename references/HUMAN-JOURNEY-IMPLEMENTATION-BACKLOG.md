# Human Journey Implementation Backlog

## Architecture principle

HAKI should expose one connected human-navigation graph rather than isolated procedure pages. Ask HAKI maps a person’s intent into a canonical journey; CKM supplies verified workflow, organization, office, contact, law, document, cost, and source entities; UDRE handles eligibility and branching; the journey router persists state; Citizen Intelligence records friction; Trust Intelligence supplies organization context; Notices and CIPE surface time-sensitive civic obligations; Offline Packs provide cached guidance; and Universal Search reconnects related journeys.

## Delivery sequence

| Gate | Capability | Reuse first | Acceptance outcome |
|---|---|---|---|
| HJ-01 | Guidance levels and readiness | JourneyView, CKM workflow fields, existing state machine | A person can choose Quick, Standard, Detailed, or Professional guidance and see a truthful pre-flight summary. |
| HJ-02 | Document checklist and templates | CKM required documents, ResourceHub, step completion | Required documents are visible before action and can be marked prepared without confusing preparation with completion. |
| HJ-03 | Exception and recovery cards | `reportBlocked`, `clearBlocked`, CKM failure fields, human handoff | Missing documents, rejection, payment failure, closure, and queue risks expose recovery paths. |
| HJ-04 | Alternative journeys | UDRE alternatives, Universal Search, related workflow IDs | Digital, in-person, assisted, emergency, appeal, and prerequisite paths are explicit cards. |
| HJ-05 | Source and freshness display | ProvenanceChip, admin freshness tracking, CKM verification fields | Every citizen-facing journey exposes source, tier, last verified date, and stale-data warning. |
| HJ-06 | Location and contact intelligence | InstitutionCard, CKM locations, county offices | Each location is actionable with address, hours, contacts, accessibility, and offline directions when available. |
| HJ-07 | Anonymous and offline state | ResumeJourney, OfflinePacks, local state, sync queue | A no-login user can continue safely and reconcile state after reconnecting without identity leakage. |
| HJ-08 | Completion and next actions | active journey state, notifications, opportunities, related workflows | Completion includes evidence retention, follow-up, appeals/renewals, and recommended next journeys. |
| HJ-09 | Journey analytics | consent-aware OPS events, anonymized aggregates | HAKI can measure starts, drops, blocks, completion, and recovery without exposing personal journey data. |
| HJ-10 | Journey library expansion | CKM seeds, official sources, directory organizations | Major Kenyan service journeys are added by source-verified batches with county, accessibility, and review coverage. |

## Initial journey library priorities

Start with identity and personal documents, SHA and healthcare, business registration and tax, education and HELB, employment and labour, land and housing, transport and travel, court and police services, social protection, utilities, public participation, NGO services, and emergencies. Research and publish by source-verified batch; do not represent the list as complete until coverage is measured.

## Quality gates

Every new or changed journey must pass repository and CKM audit, official-source review, data-contract validation, mobile and desktop checks, accessibility checks, exception-path review, provenance display, offline/readiness review, unit tests, route smoke tests, TypeScript, production build, and `git diff --check`.
