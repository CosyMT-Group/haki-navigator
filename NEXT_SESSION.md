# NEXT SESSION — Haki Navigator

**Branch:** `feature/nav-search-ux-overhaul`
**Last commit:** `feat(founder-roadmap): Phase 1 — DB schema, tRPC router, Home panel, FounderRoadmap page`
**Date:** 2026-07-18

---

## What was completed (Phase 1 + Phase 2)

### UX/Navigation Overhaul (all phases done)
- Phase A: Unified AppLayout shell with NAV_CONFIG, BrowseMenu, GlobalSearchTrigger
- Phase B: All pages wrapped in AppLayout; duplicate navs removed from Home.tsx
- Phase C: UniversalSearch upgraded with URL query params, facet filters, entity routing
- Phase D: ContextualBackButton component; back navigation in detail pages
- Phase F: Skip-to-content link, overflow-x-hidden on body, mobile touch targets

### Founder Roadmap — Phase 1 (completed 2026-07-18)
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

### Founder Roadmap — Phase 2 (completed 2026-07-18)

- **EvidencePanel** (`client/src/components/EvidencePanel.tsx`): inline evidence viewer + add-form; 5 types (note, link, decision_log, document, external_ref); confidentiality toggle; error handling; loading skeletons
- **FounderRoadmap.tsx**: EvidencePanel wired into task cards; `awaiting_evidence` added to status cycle (not_started → in_progress → awaiting_evidence → completed); amber Paperclip icon + badge; per-task panel open/close state
- **server/routers/founder.ts**: `updateTaskStatus` enum updated to include `awaiting_evidence`
- **drizzle/schema.ts**: `roadmapTasks.status` enum updated to include `awaiting_evidence`

---

### Founder Roadmap — Phase 3 (completed 2026-07-18)
- **founderRouter**: `getWorkspaceMembers`, `inviteCollaborator`, `removeCollaborator` added
- **InviteCollaborator** (`client/src/components/InviteCollaborator.tsx`): members list with role badges + remove button; invite-by-email form with role dropdown; owner-only gating
- **WorkspaceAuditTrail** (`client/src/components/WorkspaceAuditTrail.tsx`): vertical timeline of audit events; 8 event types with colour-coded icons; relative timestamps; load-more pagination; owner-only
- **FounderRoadmap.tsx**: Team & Activity section wired in below stage cards

---

### Founder Roadmap — Phase 4 (completed 2026-07-18)
- **founderRouter**: `adminGetAllWorkspaces` and `adminGetWorkspace` added (adminProcedure)
- **AdminFounderRoadmap** (`client/src/pages/AdminFounderRoadmap.tsx`): dashboard at `/admin/founder-roadmap` for administrators
- **Workspace Table**: List of all workspaces with owner info, progress bars, and creation dates
- **Drill-down View**: Expandable rows showing stage-by-stage progress and task status visualization
- **App.tsx**: Route `/admin/founder-roadmap` registered

---

### Founder Roadmap — Phase 5 (completed 2026-07-18)
- **founderRouter**: `getExportData` added (protectedProcedure) to fetch all workspace data including stages, tasks, and evidence
- **ExportRoadmap** (`client/src/components/ExportRoadmap.tsx`): new component providing CSV and JSON export functionality
- **CSV Report**: Flattened report including stage numbers, titles, task statuses, notes, and evidence summary
- **JSON Data**: Full data dump for backup or external processing
- **FounderRoadmap.tsx**: ExportRoadmap integrated into the overview panel next to the title

---

## Phase 6 — What to implement next

> **Instruction:** Implement one phase at a time, commit + push after each, then stop and ask the user before proceeding.

### Phase 6: Public Shareable Roadmap (Optional/Draft)
**Goal:** Allow founders to generate a public, read-only link to their roadmap for sharing with investors or partners.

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
