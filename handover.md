# Haki Navigator: Developer Handover Document

> **Mission Statement:** Haki Navigator is a universal Civic Operating System whose purpose is to help every person complete any civic, public, business, emergency, legal, health, education, financial, or government journey through trusted knowledge, deterministic rules, operational intelligence, and human-centered guidance.

Welcome to Haki Navigator. You are inheriting a **Universal Civic Operating System**, not a standard web application.

This document explains the architecture you are taking over, the rules you must follow, and how to operate the platform.

> The architectural phase sequence concludes with the Architecture Freeze. All subsequent work is implementation governed by the frozen architecture. Future work is categorized according to the Implementation Constitution (Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening) rather than architectural phases.

---

## 1. The Core Philosophy: "Zero Hardcoding"

Haki Navigator is a pure rendering engine. **There is no business logic in the React code.** There are no `if (user.age > 18)` statements. There are no hardcoded arrays of categories.

Everything — from the navigation menu to the eligibility rules for a passport — is driven by data stored in the database.

---

## 2. The Five Pillars of the Architecture

The platform is built on five foundational engines. You must understand them before writing any code.

### Pillar 1: The Canonical Knowledge Model (CKM)
The CKM is the master database of civic reality. It defines 42 entity types (Organisations, Workflows, Laws, Locations, Contacts, etc.).
- **Code Location**: `shared/ckm.ts`, `server/routers/ckm.ts`
- **Rule**: If you need to display information to a citizen, it must come from the CKM.

### Pillar 2: Universal Decision & Rules Engine (UDRE)
The UDRE handles all business logic, eligibility checks, fee calculations, and journey branching. It evaluates condition trees against citizen profiles and triggers deterministic actions.
- **Code Location**: `shared/udre.ts`, `server/routers/udre.ts`
- **Rule**: Never write `if/else` logic for civic rules in React. Write a UDRE rule in the Admin Dashboard instead.

### Pillar 3: Knowledge Governance
Every piece of knowledge in the CKM must pass through a strict governance lifecycle (Draft → In Review → Verified → Published) before citizens can see it. It tracks sources, evidence, and quality scores.
- **Code Location**: `shared/governance.ts`, `server/routers/governance.ts`

### Pillar 4: Operational Intelligence (OPS)
The OPS engine collects real-time signals (e.g., "The queue at Huduma Centre is 3 hours long") and aggregates them into privacy-safe insights without altering the official CKM data.
- **Code Location**: `shared/ops.ts`, `server/routers/ops.ts`

### Pillar 5: Platform Control Plane (PCP)
The PCP manages feature flags, remote configuration, A/B experiments, operational announcements, and kill switches.
- **Code Location**: `shared/pcp.ts`, `server/routers/pcp.ts`

---

## 3. The Foundational Capabilities

The platform provides two certified foundational capabilities built on top of the Five Pillars:

### 1. The Knowledge Directory
The original capability, providing a verified directory of civic truth (laws, workflows, organizations) to citizens.

### 2. The Trust Intelligence Infrastructure (TII)
A **permanently frozen**, fully certified mathematical engine that measures organizational reliability based on verified operational telemetry. EARB Final Certification granted 2026-06-28. Maturity Score: 4.4/5.0. Zero Critical or High severity gaps.

**CAPABILITY STATUS: COMPLETE, CERTIFIED, AND FROZEN**

The 15-document Completion Constitution is fully satisfied. The master certification document is `references/TII-COMPLETION-15-FINAL-DECLARATION.md`.

- **Rule:** Do not calculate trust scores on the fly in the UI. Always read from the UDRE materialized views.
- **Rule:** Do not accept trust signals without a cryptographic `provenanceHash`.
- **Rule:** Subjective text reviews are forbidden from influencing the mathematical trust score.

---

## 4. The Implementation Constitution

You are legally bound by five permanent governing documents (in addition to the project `README.md` and `references/NEXT_SESSION.md` handover package):
1. **The Implementation Constitution** (`references/IMPLEMENTATION-CONSTITUTION.md`) — Dictates what you can and cannot build.
2. **The Knowledge Operations Manual** (`references/KNOWLEDGE-OPERATIONS-MANUAL.md`) — Dictates how trusted data enters and flows through the system.
3. **The Platform Operations Manual** (`references/PLATFORM-OPERATIONS-MANUAL.md`) — Dictates how the platform is monitored, secured, and operated in production.
4. **The Engineering Standards** (`references/ENGINEERING-STANDARDS.md`) — Dictates how engineering is performed within the frozen architecture.
5. **The Trust Intelligence Completion Constitution** (`references/TII-COMPLETION-01-CONSTITUTION.md`) — Dictates the strict operational rules for the TII capability.

---

## 5. Engineering Standards

All implementation work must comply with `references/ENGINEERING-STANDARDS.md`.

This document defines the mandatory engineering, database, implementation, testing, documentation, and pull request standards for the platform. It is the authoritative implementation guide and must be consulted alongside:
- Architecture Constitution
- Implementation Constitution
- Knowledge Operations Manual
- `drizzle/schema.ts`

**Permanent Rule:** Developers must never use historical seed scripts as schema references. The canonical schema is always `drizzle/schema.ts`.

The architecture is **FROZEN**. You may not introduce new database tables, new tRPC routers, or new architectural layers without a formal architecture review.

All your future work will fall into one of four categories:

1. **Knowledge Population**: Writing seed scripts or using the Admin UI to add data.
2. **Feature Implementation**: Building new UI that consumes the existing APIs.
3. **UX Refinement**: Improving CSS, accessibility, or interaction design.
4. **Production Hardening**: CI/CD, logging, monitoring, and security.

---

## 6. How to Run the Platform

### Tech Stack
- **Frontend**: React, TailwindCSS, Vite, Lucide Icons
- **Backend**: Node.js, tRPC, Drizzle ORM
- **Database**: MySQL / TiDB

### Commands
```bash
# Install dependencies
npm install

# Push the database schema (Run this first!)
npm run db:push

# Start the development server
npm run dev
```

---

## 7. The Admin Dashboards

You have access to five powerful admin dashboards at `/admin/*`:

1. `/admin/ckm` — Populate and manage the knowledge graph.
2. `/admin/udre` — Build and simulate decision rules.
3. `/admin/governance` — Manage the editorial workflow and verify data.
4. `/admin/ops` — Monitor real-time civic intelligence and Trust Signals.
5. `/admin/pcp` — Toggle feature flags and broadcast announcements.

---

## 8. Your Next Task

**Feature Implementation 01 (FI-01), FI-02, FI-03, FI-04, and FI-05 are COMPLETE.**
You are now inheriting a system that has a fully functional UDRE Citizen Query Interface, a Citizen Context Intake wizard, a Citizen Journey Orchestrator, a Universal Location Finder, and an Offline Pack Generator.

Your next task is **Feature Implementation 06 (FI-06)**: Emergency Fast-Path. Check `references/NEXT_SESSION.md` for the exact instructions.

Good luck. You are building the future of civic technology.

---

## 9. Development Golden Rules

Before writing any code, ask these questions in order. Stop at the first YES.

**Question 1 — Can this be solved by adding data to CKM?**
If YES: Do not write code. Populate knowledge.

**Question 2 — Can this be solved by adding a UDRE rule?**
If YES: Do not write React logic. Create a rule in the Admin Dashboard.

**Question 3 — Can this be solved using PCP configuration?**
If YES: Do not hardcode configuration. Use Feature Flags or Remote Configuration.

**Question 4 — Can this be solved using existing reusable components?**
The following components are universal renderers. Reuse them. Never duplicate UI.

| Component | Purpose |
|---|---|
| `WorkflowRenderer` | Renders any multi-step civic workflow |
| `JourneyOrchestrator` | Drives a citizen through a UDRE-powered journey |
| `EntityCard` | Renders any CKM entity in card format |
| `KnowledgeBase` | Browse page for all entity types |
| `LocationFinder` | Discovers nearby offices for any service |
| `EmergencyEngine` | Routes any emergency scenario |
| `DecisionExplainer` | Explains any UDRE decision to a citizen |
| `OpsEntityPanel` | Shows real-time operational intelligence for any entity |

If YES: Reuse them.

**Question 5 — Does this require a brand-new architecture?**
The answer should almost always be NO. If you believe the answer is YES: **STOP.** Prepare an Architecture Review document before writing a single line of code.

---

## 10. The Order of Development

Every feature must follow exactly this sequence. Never reverse it. Never build UI first.

```
1. Taxonomy      → Add the category row
        ↓
2. CKM Entities  → Seed the organisations, workflows, laws, locations
        ↓
3. Governance    → Set source, evidence, and verification metadata
        ↓
4. UDRE Rules    → Define eligibility, branching, and action logic
        ↓
5. OPS Signals   → Define what operational signals to collect
        ↓
6. PCP Config    → Set the feature flag and remote config values
        ↓
7. API           → Verify the tRPC procedures return the correct data
        ↓
8. UI Rendering  → Build or reuse the React component
        ↓
9. Compliance    → Run the Pre-Implementation Compliance Audit checklist
        ↓
10. Testing      → Write unit and integration tests
        ↓
11. Commit       → Push to main with a descriptive commit message
```

---

## 11. Definition of Done

A feature is **NOT** complete because the screen works. A feature is complete only when **ALL** of the following are true.

| Criterion | Description |
|---|---|
| Taxonomy exists | The feature has a taxonomy category row |
| CKM populated | All entities are in the database |
| Governance metadata exists | Source, evidence, and lifecycle status are set |
| Sources verified | At least one authoritative source is linked |
| UDRE rules implemented | All eligibility and branching logic is in the rules engine |
| Feature Flag configured | A PCP flag controls the rollout |
| Search indexes updated | The entity is discoverable via UniversalSearch |
| Offline Pack updated | The entity is included in the relevant offline pack |
| AI explanation works | DecisionExplainer renders a citizen-readable explanation |
| Maps work | LocationFinder returns the correct offices |
| Tracking works | Journey progress is persisted |
| Notifications work | Relevant reminders are configured |
| Analytics events emitted | OPS telemetry is firing |
| OPS telemetry emitted | Signal collection is active |
| Accessibility verified | ARIA labels and keyboard navigation confirmed |
| Mobile verified | Layout is correct on 375px viewport |
| No hardcoded civic knowledge | Zero hardcoded strings for fees, laws, or contacts |
| No architecture violations | Passes the Phase 26 compliance audit |
| End-to-end tested | At least one integration test covers the happy path |

---

## 12. The Permanent Architectural Law

This law is permanent. Every future pull request must preserve it.

> **React renders.**
> **CKM stores knowledge.**
> **Governance protects truth.**
> **UDRE makes decisions.**
> **OPS observes reality.**
> **PCP controls behaviour.**
> **AI explains.**
>
> Nothing else may assume those responsibilities.
