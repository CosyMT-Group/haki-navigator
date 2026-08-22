# HAKI Navigator — Cross-Console Status Notes

**Purpose:** two Claude Code consoles are working this codebase concurrently — one on organization identity / governance / UDRE remediation, one on the Emergency Architecture domain. This file exists so either side (or a human doing final review) can cross-check what's actually done versus what's assumed done, without re-deriving it from scratch. Update it incrementally as work lands — don't let it go stale like `HANDOVER.md` did (see its own stale-content warnings for what happens when a status doc isn't kept current).

**How to update this file:** add to your own section, don't rewrite the other console's section for it — if something there looks wrong, leave a note rather than editing it silently, since only that stream has full context on its own claims. Keep entries dated. Prefer "confirmed via X" over unqualified claims.

---

## Section 1 — Organization Identity, Governance & UDRE Remediation

*Owned by: this console. Last updated: 2026-08-23. Everything below was independently verified — either a live query against project `lgrcqxsclmxgytifyrew`, a passing test run, or both — not assumed.*

### Done

- **Canonical organization identity spine is live and stable.** `organizations` (702 rows) → `organization_jurisdictional_presences` → `organization_memberships`, with `business_profiles` (622), `ckm_organisations` (34), `institutions` (46) each 100% linked via `organizationId`. The old lateral-bridge architecture (`ckmOrganisationId`/`jurisdictionId` on `business_profiles`, `businessProfileId`/`ckmOrganisationId` on `service_partners`) is fully removed from `schema.ts`, not just deprecated.
- **`businesses.ts` / `partners.ts` migrated** to read/write exclusively through the canonical model. Three real bugs found and fixed along the way: `adminLinkCkmOrganisation` threw instead of lazily creating an identity for orgs that didn't have one yet; overlap-detection across four procedures treated two `null` organizationIds as "already the same identity," hiding real unlinked duplicates; `submitClaimRequest` was `publicProcedure` with a `ctx.user?.id || 1` fallback that could misattribute real ownership to whichever account holds id 1 — now requires real authentication.
- **Institutions-side overlap reconciliation tooling built** (`adminFindUnlinkedInstitutionOverlaps` / `adminAutoLinkUnambiguousInstitutionOverlaps`) — this didn't exist before; only business↔ckm and partner↔{business,ckm} had it.
- **`governance.ts` (Phase 1) — critical finding, fully remediated.** None of its 11 target tables existed in production; every procedure silently no-opped (SQLite-driver-shaped calls against a Postgres client) or, worse, was reachable via raw unparameterized SQL with **zero authorization on any mutation** (any authenticated citizen could call `upsertVerification` and mark anything "verified"). Provisioned all 11 tables (migration `0044`), rewrote the entire router on Drizzle's query builder, admin-gated every mutation. `/admin/governance` is functional for the first time. 7/7 tests (`governanceHardening.test.ts`), including an adversarial-input injection-safety proof.
- **`udre.ts` (Phase 2) — same class of finding, fully remediated.** All 11 tables it assumed also didn't exist; `execute`/`executeEmergency` (the platform's actual decision engine per `HANDOVER.md`'s own "Permanent Architectural Law") always fell through to "not found," and `createDecision`/`createRule`/etc. claimed `{success:true}` while writing nothing. Provisioned all 11 tables (migration `0046`), rewrote `executeDecision()` + every procedure on Drizzle (condition/action lookups now batched, not N+1), admin-gated rule authoring. `/admin/udre` (7 procedures) is functional for the first time. 6/6 tests (`udreHardening.test.ts`), including a real end-to-end proof that an authored rule is stored and correctly evaluated.
- **`ops.ts`'s last raw-SQL write** (`flagChange` → `gov_editorial_tasks`) converted onto the real Drizzle table now that it exists; dead escaping helper removed.
- **Organization-membership layer wired into real ownership flows (Phase 3).** `registerOrganization` now creates its canonical `organizations` row + an owner/active membership eagerly, not just lazily on first cross-source link. `adminApproveClaim` does the same for approved claims. `getMyOicAuthorization` resolves via `organization_memberships` first, falling back to the legacy `claimedByUserId` lookup (defensive — a live query found zero claimed `business_profiles` rows in production, so there was nothing to backfill).
- **Intra-table duplicate detection (Phase 5).** `adminFindDuplicateCkmOrganisations` / `...BusinessProfiles` (businesses.ts) and `adminFindDuplicateInstitutions` (institutions.ts) — read-only, finds rows duplicating *within* one table. Confirmed live: correctly surfaces the exact 2 known `ckm_organisations` groups (NTSA, KRA). Deliberately no bulk-merge action — same-table merges require migrating child-table references, judged too destructive for a one-click tool.

### Unfinished / not started

- **Phase 4 — run the existing reconciliation tools against production.** Zero code needed; needs an authenticated admin to click through `AdminBusinesses.tsx`'s "Duplicate Identities" tab. Outstanding candidates as of last live check: **17** business_profiles↔ckm_organisations pairs, **43** institutions↔business_profiles pairs, **1** partner↔ckm pair, **2** ckm-internal duplicate groups. None have been applied.
  - Worth a real look before bulk-linking the 43 institutions↔business pairs: many follow a `-bp` slug-suffix pattern (e.g. `watergen-kenya` / `watergen-kenya-bp`) suggesting a deliberate seed-time companion pattern, not organic duplication. Not confirmed either way.
- **`service_partners` is 0% linked in production** (5 rows, 0 with `organizationId` set) despite the bridge column and tooling both existing — same "needs a human to click the button" situation as the rest of Phase 4.
- **Phase 6 — OIC completion.** Needs a product decision, not just engineering:
  - *Trust, Risk & Health screen:* real TII trust infrastructure exists but is wired only to `ckm_organisations` (government/regulatory orgs) — never extended to `business_profiles`. Decide whether business orgs get the same trust-scoring treatment.
  - *Market & People screen:* genuine platform gap — HAKI captures no organization-level search/discovery/intent signal anywhere, for any org type. Needs product scoping (what to capture, where, retention) before any engineering.
  - *Executive* and *Decisions & Future* screens fall out automatically once the two above exist.
- **`requireOrgAccess`** (`server/_core/orgAccess.ts`) is built and tested (10/10) but still wired into nothing — nothing in the codebase yet needs role-differentiated (owner/admin/editor/verifier/...) organization access beyond the binary "authorized" concept `getMyOicAuthorization` provides. Ready when a real caller needs it; wiring it in speculatively would be scope creep.
- **Not systematically audited:** `ckm.ts`, `pcp.ts`, `cipe.ts`, `pel.ts`, `phase5Intelligence.ts`, `polls.ts`, and the rest of `ops.ts` have *not* had the same "does this actually execute against the real Postgres client, table by table" audit that caught governance.ts and udre.ts both being silently non-functional. `ckm.ts` was spot-checked and does enforce authorization (inline `ctx.user.role !== "admin"` checks rather than `adminProcedure`, inconsistent style but not missing) — the other files are genuinely unknown. Given two out of two routers checked so far turned out to be broken, this is a real, not theoretical, risk.
- **Full Row-Level Security** — `HANDOVER.md` names this a real, deliberately-gated item pending a governance decision (it needed a stable, reconciled schema first, which now exists). Not started here.
- **Known pre-existing test flakiness, not caused by this work:** `organizationIntelligence.test.ts`, `organizationPhase4.test.ts`, `phase5CivicDispatchAudit.test.ts` intermittently time out under concurrent full-suite load; confirmed via repeated isolated re-runs to be PGlite/system-load contention, not logic bugs. `canonicalDatabase.connection.test.ts` needs a real `DATABASE_URL` not present in this dev environment.

### Migrations landed this stream

`0044_governance_tables`, `0045_governance_knowledge_edges_unique`, `0046_udre_tables` — all applied live to `lgrcqxsclmxgytifyrew`, all additive.

### Reference

Two published artifacts from this stream (private, ask this console's owner for the link if needed): the closing reconciliation report ("Organization Identity Reconciliation") and the gap audit + remediation plan ("Deferred Work Audit") that Phases 1/2/3/5 above executed against.

---

## Section 2 — Emergency Architecture

*Owned by: the other console. The summary below is this console's best-effort read of the git log only — it has NOT been independently verified the way Section 1 has (no live-DB checks, no test runs performed by this console). Treat it as a pointer to check, not a confirmed status. The owning console should correct/expand this directly.*

Recent commit titles on `main`, newest first, as of 2026-08-23:

- Build honest serviceability/spatial-ranking structure with no fabricated geo or capacity data
- Build real per-dimension differential visibility for `getIncident`
- Make child status cross-cutting: guardian standing and a hard GBV public-alert block
- Add Emergency Missing Persons with human-only candidate matching and enforced guardian verification
- Add Emergency Communication with an honest, non-fabricating delivery state machine
- Populate organization-capability links, wire Emergency routers, and close the audit's remaining structural/security gaps
- Recover and complete Emergency Architecture Phases 2–5 (capability model through response action)

At the time this file was created, `server/routers/emergency.ts` had an **uncommitted, in-progress edit** referencing the canonical `organizations` table (from Section 1's work) without importing it — this console left it alone as WIP, not a defect to fix. If this note is still here and that edit is gone, it was presumably finished and committed since.

**Open question for the owning console to answer here:** is Emergency Architecture considered feature-complete, or are there known-remaining phases/gaps the way Section 1 has an explicit list? A one-paragraph status + a short unfinished-list here would make final review much faster.

---

## Section 3 — Cross-cutting

- Both consoles operate on the same physical working directory and the same Supabase project (`lgrcqxsclmxgytifyrew`). Concurrent edits to shared files (`drizzle/schema.ts` especially) are normal — each console should diff-check before staging to avoid sweeping the other's uncommitted work into its own commit (this has come up repeatedly and been handled by staging specific files, never `git add -A`).
- `HANDOVER.md`, `all_static_routes.txt`, `haki-transfer-package/`, `scripts/gate0-production-schema-verification.sql` are stray/legacy artifacts sitting in the working tree that neither console has claimed ownership of. Not touched by either stream so far.
