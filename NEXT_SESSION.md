# NEXT SESSION — Haki Navigator

**Branch:** `feature/nav-search-ux-overhaul`
**Last commit:** `feat(founder-roadmap): Phase 1 — DB schema, tRPC router, Home panel, FounderRoadmap page`
**Date:** 2026-07-18

---

## What was completed in this session

### UX/Navigation Overhaul (all phases done)
- Phase A: Unified AppLayout shell with NAV_CONFIG, BrowseMenu, GlobalSearchTrigger
- Phase B: All pages wrapped in AppLayout; duplicate navs removed from Home.tsx
- Phase C: UniversalSearch upgraded with URL query params, facet filters, entity routing
- Phase D: ContextualBackButton component; back navigation in detail pages
- Phase F: Skip-to-content link, overflow-x-hidden on body, mobile touch targets

### Founder Roadmap — Phase 1 (completed this session)
- **DB:** `drizzle/0011_founder_roadmap.sql` — 6 new tables: `founder_workspaces`, `workspace_members`, `roadmap_stages`, `roadmap_tasks`, `task_evidence`, `stage_gates`, `workspace_audit_events`
- **Schema:** All 6 tables defined in `drizzle/schema.ts` with Drizzle ORM + inferred types
- **tRPC router:** `server/routers/founder.ts` — `founderRouter` registered at `trpc.founder.*`
  - `getOrCreateMyWorkspace` — auto-seeds 8 stages + tasks on first call
  - `getHomeSummary` — lightweight progress for Home page panel
  - `getNextAction` — returns next incomplete task across unlocked stages
  - `updateTaskStatus` — updates task, recalculates stage status, unlocks next stage via gate
  - `addEvidence`, `getTaskEvidence`, `getAuditTrail`
- **Home.tsx:** BUILDING HAKI NAVIGATOR entry panel (LIVE ROADMAP eyebrow, progress bar, stats, Start/Continue CTA)
- **FounderRoadmap.tsx:** `/roadmap/building-haki-navigator` — full page with 8 stage cards, task expansion, next-action button, evidence prompts, stage gate notices, ContextualBackButton
- **App.tsx:** Routes `/roadmap/building-haki-navigator` and `/roadmap/:slug` added

---

## Phase 2 — What to implement next

> **Instruction:** Read the full spec in `pasted_content_15.txt` (or the attached instructions) before starting Phase 2. Implement one phase at a time, commit + push after each, then stop and ask the user before proceeding.

### Phase 2: Evidence & Notes System (per the spec)

**Goal:** Allow founders to attach evidence to tasks directly from the FounderRoadmap page, view attached evidence per task, and mark tasks as "awaiting evidence" or "evidence attached".

**Sub-tasks:**
1. **EvidencePanel component** (`client/src/components/EvidencePanel.tsx`)
   - Inline expandable panel within each task card
   - Shows existing evidence items (title, type badge, date, content preview)
   - "Add note" form: title + textarea, type selector (note/link/decision_log)
   - Calls `trpc.founder.addEvidence.mutate(...)` on submit
   - Calls `trpc.founder.getTaskEvidence.useQuery(...)` to list items
   - Confidentiality toggle (default: true)

2. **Wire EvidencePanel into StageCard** in `FounderRoadmap.tsx`
   - Show "Add evidence" button on tasks that are `in_progress` or `completed`
   - Toggle EvidencePanel open/closed per task

3. **Task status: `awaiting_evidence`** — add to the task status cycle:
   - `not_started` → `in_progress` → `awaiting_evidence` → `completed`
   - Update `updateTaskStatus` mutation input enum in router (already supports it via stage status)
   - Update `taskStatusIcon` in FounderRoadmap to show a document icon for `awaiting_evidence`

4. **TypeScript check** — zero new errors
5. **Commit + push** with message `feat(founder-roadmap): Phase 2 — Evidence & Notes System`

---

## Phase 3 — Collaborators & Sharing (planned, not started)

- `InviteCollaborator` component: invite by email, assign role (collaborator/advisor/reviewer)
- `workspace_members` table already exists — just needs the invite flow + email notification
- `WorkspaceAuditTrail` component: show audit events in a timeline

---

## Phase 4 — Roadmap Admin View (planned, not started)

- Admin-only view at `/admin/founder-roadmap` showing all workspaces + aggregate progress
- Uses `adminProcedure` — only accessible to `role: 'admin'` users

---

## Key files to know

| File | Purpose |
|------|---------|
| `drizzle/schema.ts` | All DB table definitions (append new tables at the end) |
| `drizzle/0011_founder_roadmap.sql` | Migration for Phase 1 tables |
| `server/routers/founder.ts` | All founder roadmap tRPC procedures |
| `server/routers.ts` | Router registry — add new sub-routers here |
| `client/src/pages/FounderRoadmap.tsx` | Main roadmap page |
| `client/src/pages/Home.tsx` | Home page — BUILDING HAKI NAVIGATOR panel is at line ~287 |
| `client/src/App.tsx` | Route registry |
| `client/src/components/ContextualBackButton.tsx` | Reusable back button |
| `client/src/components/AppLayout.tsx` | Unified shell — all pages must use this |

---

## Important constraints (always follow)

1. **Private by default** — all founder data is scoped to `ownerId`. Never expose one user's data to another.
2. **No legal advice** — the platform must never claim to provide legal, IP, or professional advice. Use disclaimers.
3. **Costs are estimates** — always label financial figures as "planning estimates only, to verify".
4. **Zero new TS errors** — run `pnpm check` before every commit. Only pre-existing errors in `KnowledgeBase.tsx` and `OfflinePacks.tsx` are acceptable.
5. **Commit after each phase** — commit + push, then stop and ask the user before Phase N+1.
6. **Token safety** — the user is managing token budget carefully. Keep commits atomic and stop after each phase.
