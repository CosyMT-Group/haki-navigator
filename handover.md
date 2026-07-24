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

Your next task is **Feature Implementation 08 (FI-08)**: Trust Score Governance Dashboard. Check `references/NEXT_SESSION.md` for the exact instructions.

*Note: FI-06 (County-Level InstitutionCard filter) and FI-07 (Emergency Fast-Path) are complete and merged into main.*

Good luck. You are building the future of civic technology.

---

## 13. Freeze Point & Preview Account Protocol

### Current Freeze Point

| Field | Value |
|---|---|
| **Freeze commit** | `4d2a744ddee322eb50895d330a95d442d2c400ef` |
| **Date frozen** | 2026-07-18 |
| **Last confirmed working page** | `/journey/60001` — Register a Birth in Kenya |
| **Next planned feature** | FI-08: Trust Score Governance Dashboard |

**This is the stable baseline.** Any new commit from the implementation account must be explicitly approved before the preview account advances past this point.

### Preview Account Rules (Permanent)

This repository is operated by two accounts:

1. **Implementation Account** — The single source of truth. All development, coding, feature implementation, and commits happen here.
2. **Preview Account** — Read-only mirror. Its sole job is to display the latest approved commit. It must never become a development account.

**Preview account must:**
- Always pull the latest approved commit from the remote repository.
- Keep the local project synchronized with the newest approved version.
- Preview and verify the latest state of the application.
- **NOT** create new features, modify code, refactor files, or make independent implementation decisions.
- **NOT** create commits or push changes unless fixing a preview-breaking issue (broken deps, env config, build failure, runtime error preventing preview).

**If a preview-breaking fix is made:**
1. Make the smallest possible change.
2. Document exactly what was changed in a comment or message.
3. Notify the implementation account so it can decide whether to incorporate the fix permanently.
4. Do not introduce new features or unrelated improvements.

### Database Migration Protocol (CRITICAL — Read Before Every Clone)

The migration SQL files in `drizzle/` are the schema source of truth. When cloning or setting up a new environment, **all migration files must be applied in order**.

**Known issue:** Migration files `0009_udre.sql` and `0010_platform_control_plane.sql` were written in SQLite syntax and will fail on MySQL/TiDB. Apply the MySQL-compatible versions below instead.

#### Step-by-step setup after clone

```bash
# 1. Install dependencies
pnpm install

# 2. Apply migrations 0000–0008 (these are valid MySQL)
# Run via the Manus Database panel or pnpm drizzle-kit migrate

# 3. For migrations 0009 and 0010, use the MySQL-compatible SQL
# stored in references/migrations-mysql-compat/
# (see section below)

# 4. Start the development server
pnpm dev
```

#### Tables that must exist for the app to function

All tables below must be present. If any are missing, the corresponding page will throw a tRPC query error.

| Migration | Tables |
|---|---|
| 0000–0003 | `users`, `journey_templates`, `journey_nodes`, `active_journeys`, `action_completions`, `conversation_messages`, `opportunities`, `household_members`, `delegations`, `emergency_contacts`, `feedback`, `verification_requests` |
| 0004 | `taxonomy_categories`, `taxonomy_user_recents`, `taxonomy_user_pins` |
| 0005 | `ckm_jurisdictions`, `ckm_organisations`, `ckm_workflows`, `ckm_workflow_steps`, `ckm_workflow_organisations`, `ckm_workflow_laws`, `ckm_workflow_locations` |
| 0006 | `ckm_laws`, `ckm_life_events`, `ckm_services`, `ckm_contacts`, `ckm_locations`, `ckm_administrative_areas`, `ckm_cases`, `ckm_appeals`, `ckm_complaints`, `ckm_knowledge_articles`, `ckm_analytics_records`, `ckm_notifications`, `ckm_verification_records`, `ckm_offline_packs` |
| 0007 | `gov_sources`, `gov_evidence`, `gov_verification_metadata`, `gov_verification_history`, `gov_quality_scores`, `gov_change_flags`, `gov_editorial_tasks`, `gov_import_jobs`, `gov_knowledge_edges`, `gov_audit_trail` |
| 0008 | `ops_entity_status`, `ops_status_events`, `ops_status_history`, `ops_service_performance`, `ops_quality_scores`, `ops_analytics_snapshots`, `ops_recommendations`, `ops_ai_model_performance`, `ops_ai_learning_events`, `ops_change_intelligence`, `ops_intelligence_summary`, `institution_county_offices` |
| 0009 (MySQL compat) | `udre_decisions`, `udre_rules`, `udre_conditions`, `udre_actions`, `udre_executions`, `udre_emergency_rules`, `udre_execution_cache` |
| 0010 (MySQL compat) | `pcp_feature_flags`, `pcp_config`, `pcp_announcements`, `pcp_experiments`, `pcp_kill_switches` |

#### MySQL-compatible SQL for migrations 0009 and 0010

See `references/migrations-mysql-compat/0009_udre_mysql.sql` and `references/migrations-mysql-compat/0010_pcp_mysql.sql`. These files contain the corrected MySQL syntax and must be used instead of the originals when setting up a new environment.

**Implementation account action required:** Rewrite `drizzle/0009_udre.sql` and `drizzle/0010_platform_control_plane.sql` in proper MySQL syntax so future `pnpm drizzle-kit migrate` runs work cleanly.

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

---

## 14. Founder Roadmap — Phase 1 (2026-07-18)

> **Note:** The Founder Roadmap is a private planning tool for the founder of Haki Navigator. It is NOT a civic service for citizens. It operates outside the CKM/UDRE/Governance pillars and has its own dedicated tables and router. It is private by default and scoped to the authenticated owner.

### What was built

| Artifact | Location | Purpose |
|----------|---------|---------|
| DB migration | `drizzle/0011_founder_roadmap.sql` | 6 new tables for the roadmap |
| Schema | `drizzle/schema.ts` (lines 724+) | Drizzle ORM definitions + inferred types |
| tRPC router | `server/routers/founder.ts` | All roadmap procedures |
| Router registry | `server/routers.ts` | `founder: founderRouter` registered |
| Home panel | `client/src/pages/Home.tsx` | BUILDING HAKI NAVIGATOR entry panel |
| Roadmap page | `client/src/pages/FounderRoadmap.tsx` | Full 8-stage roadmap page |
| Routes | `client/src/App.tsx` | `/roadmap/building-haki-navigator`, `/roadmap/:slug` |

### DB tables

- `founder_workspaces` — one workspace per owner, with slug and template ID
- `workspace_members` — role-based access (owner/collaborator/advisor/reviewer)
- `roadmap_stages` — 8 stages per workspace, with status (`not_started`/`in_progress`/`awaiting_evidence`/`review_needed`/`completed`) and `unlockedAt`
- `roadmap_tasks` — tasks within each stage, with status and completion tracking
- `task_evidence` — evidence items (notes, links, documents, decision logs); confidential by default
- `stage_gates` — auto-satisfied when all required tasks in a stage are complete; unlocks next stage
- `workspace_audit_events` — immutable audit trail

### tRPC procedures (`trpc.founder.*`)

| Procedure | Type | Description |
|-----------|------|-------------|
| `getOrCreateMyWorkspace` | query | Auto-seeds 8 stages + 48 tasks on first call |
| `getHomeSummary` | query | Lightweight progress for Home panel |
| `getNextAction` | query | Next incomplete task across unlocked stages |
| `updateTaskStatus` | mutation | Updates task, recalculates stage, unlocks next stage |
| `addEvidence` | mutation | Attach evidence to a task |
| `getTaskEvidence` | query | List evidence for a task |
| `getAuditTrail` | query | Owner-only audit trail |

### Constraints (always enforce)

1. **Private by default** — all queries are scoped to `ownerId`. Never expose one user's data to another.
2. **No legal advice** — always use disclaimers. The platform must never claim to provide legal, IP, or professional advice.
3. **Costs are estimates** — label all financial figures as "planning estimates only, to verify".
4. **Zero new TS errors** — run `pnpm check` before every commit.

### Next: Phase 2 — Evidence & Notes System

See `NEXT_SESSION.md` for the full Phase 2 brief. In summary:
- `EvidencePanel` component inline in task cards
- `addEvidence` / `getTaskEvidence` wired up in the UI
- `awaiting_evidence` task status added to the status cycle
- TypeScript check, commit + push, then stop and ask the user

---

## 15. Volume I — All Chapters Complete (2026-07-24)

All ten Volume I chapters are fully implemented, evidenced, and pushed on `feature/nav-search-ux-overhaul`. The canonical evidence register and gap register have been updated to reflect this.

| Chapter | Shared catalog | Router | Page/Route | Tests |
|---|---|---|---|---|
| 1. Application Philosophy | `shared/humanNavigation.ts` | `humanNavigation` | `GuidanceDisclosure`, `NavigationUtilityBar` | 3 pass |
| 2. Navigation Principles | `shared/navigationUtility.ts`, `shared/voiceNavigation.ts` | — | `NavigationUtilityBar` | 2 pass |
| 3. Human Intent Model | `shared/humanIntent.ts` (24 intents, 168 mappings) | `humanIntent` | `/intents`, `/intents/:slug` | 3 pass |
| 4. User Archetypes | `shared/userArchetypes.ts` (30 archetypes) | `userArchetypes` | `/archetypes`, `/archetypes/:slug` | 24 pass |
| 5. Universal Interaction Model | `shared/interactionCapabilities.ts` (23 capabilities) | `interactionCapabilities` | `/interaction-capabilities` | 37 pass |
| 6. Journey Architecture | `shared/journeyArchitecture.ts` (15 components) | `journeyArchitecture` | `/journey-architecture` | 37 pass |
| 7. Navigation Engine | `shared/navigationEngine.ts` (18 capabilities) | `navigationEngine` | `/navigation-engine` | 38 pass |
| 8. Search Experience | `shared/searchExperience.ts` (16 capabilities) | `searchExperience` | `/search-experience` | 38 pass |
| 9. Personal Workspace | `shared/personalWorkspace.ts` (11 data categories) | `personalWorkspace` | `/personal-workspace` | 34 pass |
| 10. Guidance Model | `shared/guidanceModel.ts` (10 guidance modes) | `guidanceModel` | `/guidance-model` | 34 pass |

**Final verification state:** `pnpm check` — 0 new errors. `pnpm exec vitest run` — 244 tests pass, 8 pre-existing DB-dependent failures in `haki.test.ts` (require live Supabase connection, unchanged from baseline). `pnpm build` — clean, 2,350 modules transformed.

---

## 16. Canonical Database Boundary — Critical Note

> **This is a permanent architectural boundary. Every session must read and respect it.**

The canonical Haki Navigator platform uses **PostgreSQL via Supabase** (`lgrcqxsclmxgytifyrew`). The live MCRM managed project uses **MySQL/TiDB**. These are two completely separate databases and must never be mixed.

| Environment | Database engine | Connection | Migration tool |
|---|---|---|---|
| Canonical (`haki-navigator` repo) | PostgreSQL (Supabase) | `CANONICAL_DATABASE_URL` env var | `drizzle/migrations/` — numbered `.sql` files + `_journal.json` |
| Live MCRM (`haki-navigator-live` managed project) | MySQL / TiDB | `DATABASE_URL` env var (injected by platform) | Drizzle push (`pnpm db:push`) |

### Why this matters

During Volume I implementation, the sandbox's `DATABASE_URL` environment variable pointed to the **live MCRM MySQL/TiDB** connection, not the canonical PostgreSQL database. This caused the `server/humanIntent.test.ts` database integration suite to be intentionally gated — it type-checked cleanly but could not be executed from this sandbox against the approved canonical database.

**The rule:** Before running any database integration test or migration, confirm which `DATABASE_URL` is active. If it points to MySQL/TiDB, it is the MCRM database. If it points to PostgreSQL/Supabase, it is the canonical database. Never run canonical PostgreSQL migrations against the MCRM MySQL database or vice versa.

**The remaining validation:** To complete the canonical database integration suite, supply the canonical PostgreSQL connection string via `CANONICAL_DATABASE_URL` and run `pnpm test:human-intent-db`. No connection string is stored in source control.

---

## 17. Live MCRM Hook-Order Remediation — Open Track

The live MCRM managed project at `/home/ubuntu/haki-navigator-live` has a runtime hook-order error in `client/src/pages/MCRMDashboard.tsx`. This was introduced after a 17-domain CRM roadmap audit was applied to the dashboard.

### What the error is

React's Rules of Hooks require that every hook call is unconditional and in the same order on every render. The 17-domain audit likely introduced one or more of these violations:

| Violation | Symptom |
|---|---|
| Hook called inside a conditional | `if (domainEnabled) { const data = useQuery(...) }` |
| Hook called after an early return | `if (!user) return <Loading/>; const x = useState(...)` |
| Hook called inside `.map()` | `domains.map(d => { const q = useQuery(d.id) })` |
| Dynamic hook count | Different number of `useQuery` calls depending on active domains |

### Remediation steps

1. Read `/home/ubuntu/haki-navigator-live/todo.md` before touching any file — mark the task in-progress
2. Run `pnpm check` and `pnpm dev` to reproduce the exact error message
3. Audit all hook calls in `MCRMDashboard.tsx` — list every hook in order and flag any that are conditional, post-return, or inside callbacks
4. Apply the canonical fix: move all hooks unconditionally to the top of the component; use `enabled: domainFlag` options on queries; extract per-domain rendering into child components (`DomainCard`) if needed
5. Verify all 17 domain panels still render their data, loading states, error states, and empty states
6. Run `pnpm check` (0 new TS errors), `pnpm exec vitest run` (all tests pass), `pnpm build` (clean), `pnpm dev` (manual dashboard flow verification), desktop and mobile screenshots
7. Update `todo.md` — mark complete, record fix pattern and verification results
8. Create a managed project checkpoint — **not** raw `git commit`
9. Instruct the user to use the platform Publish control — **do not publish automatically**

### Constraints

- Do not copy canonical PostgreSQL migrations or source files into the live MCRM project
- Do not use `git reset`, `git rebase`, or any destructive Git operation on the live project
- Keep the canonical repository and the live MCRM project completely separate
- Zero new TypeScript errors

---

## 18. Branch-Awareness and Commit Discipline — Permanent Rule

> **This rule was added after a session failed to find committed files because it was looking on the wrong branch. It is now a permanent engineering rule.**

### The problem that occurred

During Volume I implementation, files committed on `main` (e.g., `shared/humanIntent.ts`, `references/VOLUME-I-CHAPTER-03-HUMAN-INTENT-MODEL.md`) were not visible in the working directory because the working branch was `feature/nav-search-ux-overhaul`. The session spent time searching for files that existed — just on a different branch. This is a waste of tokens and time.

### The permanent rule: Branch-Awareness Protocol

Every session must follow this protocol before searching for any file:

**Step 1 — Always run this at session start:**
```bash
git fetch --all
git branch -a
git log --all --oneline -10
```

**Step 2 — Before concluding a file "does not exist", check all branches:**
```bash
git show origin/main:path/to/file.ts
git show origin/feature/nav-search-ux-overhaul:path/to/file.ts
```

**Step 3 — If work from another branch is needed in the current branch, merge it explicitly:**
```bash
git merge origin/main --no-ff -m "merge: bring main into feature branch"
```
Never assume a file is missing just because it is not in the current working tree.

### Commit message discipline

Every commit must follow this format precisely. Vague messages like "fix" or "update" are forbidden.

```
<type>(<scope>): <imperative summary — what this commit does, max 72 chars>

[optional body: why this was needed, what was changed, what was NOT changed]

[optional footer: BREAKING CHANGE, closes #issue, verified-by: pnpm check + vitest]
```

**Allowed types:**

| Type | When to use |
|---|---|
| `feat` | New feature or capability |
| `fix` | Bug fix or error correction |
| `docs` | Documentation only |
| `test` | Test additions or corrections |
| `refactor` | Code restructuring with no behaviour change |
| `chore` | Build, config, dependency changes |
| `perf` | Performance improvement |

**Scope** must be the affected module, e.g., `volume-i`, `founder-roadmap`, `mcrm`, `ux`, `search`, `auth`.

**Examples of correct commit messages:**
```
feat(volume-i): implement chapter four — user archetype register
fix(mcrm): correct hook-order violation in MCRMDashboard after 17-domain audit
docs(handover): add canonical database boundary note and branch-awareness rule
test(volume-i): add 37-test suite for chapters 5 and 6 interaction and journey models
```

**Examples of forbidden commit messages:**
```
fix stuff
update files
wip
changes
```

### Pre-commit checklist (mandatory for every commit)

Before running `git commit`, confirm all of the following:

- [ ] `git status` — working tree is clean, no unintended files staged
- [ ] `git diff --staged` — review every line being committed
- [ ] `pnpm check` — zero new TypeScript errors
- [ ] `pnpm exec vitest run` — no new test failures (pre-existing failures in `haki.test.ts` are acceptable)
- [ ] Commit message follows the `<type>(<scope>): <summary>` format
- [ ] The commit is atomic — one logical change per commit, not a batch of unrelated changes
- [ ] Evidence documents (`VOLUME-I-EVIDENCE-INVENTORY.md`, `VOLUME-I-GAP-REGISTER.md`) are updated if the commit closes a gap
