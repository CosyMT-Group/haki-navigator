# HAKI Navigator — Stage 3 Master Implementation Plan

**Status:** Phase 0 complete. Phase 1 underway. This is a live working document, updated as each phase closes — not a one-time deliverable.

## Honest scope calibration

The Stage 3 directive describes a genuine end-state (§1, §41) that is correct as a *direction* — one connected platform, real data, real provenance, real search, real scale. Several of its individual asks (§11 full ingestion pipeline against live external sources, §19 pgvector/HNSW semantic search, §21 billions-of-users infrastructure, §25 full offline sync engine, §28 a complete "every button" integrity suite) are each independently a multi-week engineering program on their own. Claiming to finish all of them inside one session would mean fabricating results — which is the one thing this very directive (§3, §38) treats as non-negotiable.

So this plan does what §30/§31 actually asks: breaks the mandate into phases, and executes each phase for real — verified, tested, and honestly reported — rather than performing a fictional "done." Phases with genuinely large scope get a concrete, bounded slice implemented now and the rest recorded as a real, prioritized backlog, not silently dropped.

## Phase 0 — System Baseline (COMPLETE, 2026-08-24)

- **Database:** 180 tables in `public` schema (the canonical, live side), plus the 39-schema dormant constellation already fully mapped and disposed of in Stage 2 (`CANONICAL_DATA_MODEL.md`).
- **Backend:** 49 tRPC router files (`server/routers/*.ts`).
- **Frontend:** ~90 page components (`client/src/pages/*.tsx`).
- **Critical finding, surfaced separately below (not auto-fixed):** Supabase's advisory tool reports **200 of ~200 public tables have RLS disabled**, exposing them to the `anon`/`authenticated` roles via Supabase's own Data API (PostgREST) — a pre-existing condition, already independently diagnosed in `HANDOVER.md` (2026-08-12/13, "Option A server-mediated containment," approved for planning only, never executed). The application itself is **not** at risk through its own code path — `server/db.ts` connects via a direct `DATABASE_URL`/`CANONICAL_DATABASE_URL` Postgres connection (table-owner privileges, which bypass RLS by Postgres design), not through the anon-key Data API. The exposure is a *separate*, still-real surface: anyone with the project's `anon` key can hit Supabase's REST API directly. This needs an explicit decision — see the question posed alongside this plan.
- **Missing FK indexes:** 49 foreign-key columns across 20 tables had no index — all on currently-empty-or-near-empty tables (Emergency/pathway/UDRE domain, largely unpopulated by design). Fixed immediately (migration `stage3_phase1_fk_index_completion`) since this was purely additive, zero product-judgment risk, and directly requested in §22.
- **Frontend smell sweep, triaged (2026-08-24):** the 26-file keyword hit list was mostly false positives — re-read with context, 24 of 26 are doc-comments *declaring* the file has no hardcoded data (`"No hardcoded workflow logic"`, `"Zero hardcoded civic data"`, etc.), the opposite of a violation. The one real hardcoded block found (`EmergencyEngine.tsx`'s `OFFLINE_EMERGENCY_CONTACTS`) is real Kenyan hotline numbers (999, 112, 1199 Red Cross, 1195 GBV, 116 Child Helpline), explicitly scoped and commented as an **offline-mode-only fallback** — exactly the correct, disclosed pattern §25/§27 ask for, not a defect. Correcting the earlier, too-pessimistic Phase 0 framing now that it's actually been read rather than keyword-matched.

## Phase-by-phase scope and status

| Phase | Objective | This-session scope | Status |
|---|---|---|---|
| 0 | System baseline | Full table/router/page inventory, FK-index gap scan, frontend-smell sweep | ✅ Done |
| 1 | Database canonicalization | Missing-index fix + full `DATABASE_DOMAIN_MAP.md` classification (~180 tables). 2 real findings: orphaned `uoi_*` cluster (flagged for the other console, not acted on unilaterally), 4 stray scratch tables (housekeeping candidates). | ✅ Done |
| 2 | Entity/relationship integrity | Schema-wide orphaned-FK sweep (zero orphans found) + permanent automated integrity suite (`server/databaseIntegrity.test.ts`) | ✅ Done |
| 3 | Real data ingestion | §11's full SOURCE→FETCH→VALIDATE→...→SEARCH pipeline is a real, separate engineering project. This session scope: build the **provenance schema** (source/source_url/publisher/retrieved_at/verification_status columns — largely already exist as `gov_*` tables, underused) and do a **small, evidence-backed, manually-verified population pass** for one concrete domain (e.g. real Kenyan emergency hotlines, already partly done in `emergency_contacts`), not a general-purpose scraper. | Scoped down, not deferred |
| 4 | Backend domain connection | `FRONTEND_BACKEND_CONNECTION_MATRIX.md` -- traced Directory, Emergency, Notices, and OIC (4 highest-traffic pages, ~15 capabilities). Zero dead controls found; all resolve to real procedures and canonical tables. Remaining ~86 pages are the same exercise at smaller scale, not yet done. | ✅ Priority pages done |
| 5 | Frontend connection | Triaged the 26-file smell backlog: 24 were false positives (doc-comments *declaring* no hardcoding), 1 is a correctly-disclosed offline fallback (real Kenyan hotline numbers), 1 is generic fallback copy (not fabricated data). Zero genuine violations found. Remaining scope: the frontend-capability matrix itself (§10), not yet built. | 🔶 Triage done, matrix pending |
| 6 | Journeys/services | Verified journey graph integrity live: every template has ≥1 node, every branch reference (`nextNodeIds`) resolves within its own template -- zero dead-end journeys, zero broken branches. Added as permanent tests. Traced `MyJourneys.tsx`/`JourneyView.tsx` to real `journey_templates`/`active_journeys` procedures (not stubs). | ✅ Verified |
| 7 | Search/AI | Found `pg_trgm`/`unaccent` already installed as extensions but completely unused (zero references anywhere in `server/`). Added GIN trigram indexes on every column `searchBusinesses` already filters via `LIKE` (migration `0058`) -- zero query/behavior change, verified via `EXPLAIN` that the planner now uses the index instead of a sequential scan. Did not add pgvector/HNSW -- no semantic-search consumer exists yet to justify it, per §19's own "strongest *appropriate* tool" instruction. AI/semantic architecture (§20) is unstarted, real future work. | ✅ pg_trgm wired; AI/semantic layer not started |
| 8 | Emergency | Ontology untouched, per §18. Verified `emergency_contacts` (8 rows) is real, evidence-based Kenyan data (correct agency names/numbers: 999/112 police, 1199 Red Cross, 116 Childline, 1195 GBV, 0800 720 640 NLAS) -- includes a prior honest data-quality fix (a duplicate row deactivated with a dated note, not deleted). No invented contacts found. | ✅ Verified |
| 9 | Security/governance | **The RLS finding above.** Also: re-verify the mock-admin-bypass fix from `HANDOVER.md` is still in place. | ✅ RLS closed (see below); mock-admin re-check still open |
| 10 | Scale/performance | Index work done (Phase 1). Connection pooling / read replicas / partitioning are infrastructure decisions requiring hosting-plan context this session doesn't have — documented as a real recommendation, not implemented blind. | Scoped to what's verifiable |
| 11 | Full system testing | Extend, don't replace, the existing test suite (hundreds of passing tests already exist across the domains touched in Stage 1/2) | Ongoing per-phase |
| 12 | Final refinement | End-of-program pass | Last |

## Phase 9 (Security) — RLS deny-by-default, done and verified (2026-08-24)

User approved "enable RLS, deny-by-default" over per-table policy design, given the app doesn't use Supabase's Data API at all (confirmed below) so there's no live feature this could break.

- Migration `0057_stage3_phase9_enable_rls_deny_by_default.sql` enabled RLS with zero policies on 199 of 200 flagged tables (`spatial_ref_sys`, a PostGIS system table not owned by this project's role, was excluded — it's standard public reference data, not sensitive, and `ALTER TABLE` on it fails with a permissions error regardless).
- **Verified safe before treating this as done**, not assumed: queried `pg_roles` directly — `postgres` (the role the app's `DATABASE_URL`/`CANONICAL_DATABASE_URL` connection maps to, confirmed by parsing the connection string's `postgres.<project-ref>` pooler username) has `rolbypassrls = true` and owns these tables, so the app's own queries are completely unaffected. `anon` and `authenticated` (the roles Supabase's own PostgREST Data API exposes to the public internet) both have `rolbypassrls = false`, so this closes that exposure immediately.
- **Verified the fix actually took effect**: re-ran the Supabase security advisor after applying — the critical "RLS disabled" finding (previously covering all 200 tables) is gone entirely, replaced only by the expected, non-critical "RLS Enabled No Policy" notices (correct outcome for deny-by-default: nothing currently needs direct anon/authenticated access, so no policy is needed yet).
- This closes a real, critical, previously-diagnosed-but-unexecuted gap from `HANDOVER.md` (2026-08-12/13's "Option A containment" plan) — not a new finding, but the first time it's actually been fixed rather than just re-documented.
- **Still open in Phase 9**: re-verify the mock-admin-authorization-bypass fix `HANDOVER.md` describes as already applied (`server/_core/trpc.ts`) is still in place and hasn't regressed.

## Why this isn't "just a report"

Phase 0 already shipped a real fix (Phase 1's index migration). Every subsequent phase in this plan produces the same thing: a real, tested, committed change plus an honest status — not a projection of unverified future work.
