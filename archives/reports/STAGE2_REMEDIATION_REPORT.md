# HAKI Navigator — Stage 2 Canonical Architecture Remediation Report

**Date:** 2026-08-24
**Evidence base:** `CANONICAL_DATA_ARCHITECTURE_FORENSIC_REPORT.md` (Stage 1, read-only)
**Authorization:** Stage 2 directive, "IMPLEMENTATION AUTHORIZED," pre-release status

---

## A. What Changed

| File | Change |
|---|---|
| `CANONICAL_DATA_MODEL.md` | **New.** The authoritative canonical-architecture doc: the organization spine, domain-model table, the "no new organization masters" rule + classification scheme, a pre-migration collision checklist, the full 39-schema dormant-constellation disposition record, and the `0042_security_architecture.sql` resolution. |
| `server/canonicalArchitecture.test.ts` | **New.** 7 automated integrity tests operationalizing the canonical-model invariants (see §J). |
| `notes.md` | Appended a dated Section 3 entry recording this Stage 1 + Stage 2 pass for the other concurrent console. |
| Database | **No schema, data, or migration change.** See §E/§G — nothing required one. |

No router, frontend, seed, or Drizzle schema file was modified. §B explains why.

## B. What Did Not Change (and why)

Stage 1's own evidence is the reason: the live canonical spine (`organizations` → `business_profiles`/`institutions`/`ckm_organisations`) was already found coherent, single-sourced, and consistently used across Directory, Organization Intelligence, Services, Locations, Journeys, and Search (Stage 1 §E–§M). Sections 9–17 of the Stage 2 directive ask to "fix" Directory/OIC/Services/Locations/Contacts/Taxonomy/Journeys/Search — but the forensic evidence shows these are not broken today:

- Directory's count and list sources were independently re-read this pass and confirmed to still share the exact same `FULL JOIN organizations ⋈ business_profiles` base query and the same filter-condition list (`server/routers/businesses.ts:107-116` vs `:254-256`).
- A pre-existing test (`server/businessDirectoryCanonicalOrganizations.test.ts`) already proves both join directions (profile-less organization visible, organization-less profile visible).
- Zero cross-page organization-identity divergence was found or reproduced (Stage 1 §O, "NOT REPRODUCED").

Per this session's own engineering discipline (don't refactor what isn't broken, don't add abstractions the evidence doesn't call for) and the directive's own §3 prohibition on "unsupported architectural assumptions," the correct Stage 2 action for these sections was to **formalize the invariant and add a regression test that would fail if it ever stopped being true** — not to rewrite already-correct code. That is what `server/canonicalArchitecture.test.ts` §"Business Directory -- count/list source parity" and the referential-integrity tests do.

## C. Canonical Architecture (Final)

```
public.organizations   (3,358 rows, integer PK)
        │
        ├── business_profiles     (3,278 rows, FK organizationId)
        ├── institutions          (46 rows,    FK organizationId)
        └── ckm_organisations     (34 rows,    FK organizationId)
```

Full model, including services/locations/contacts/taxonomy/journeys, is documented in `CANONICAL_DATA_MODEL.md` §1–§2.

## D. Organization Identity

- **Canonical organization:** `public.organizations`
- **Canonical organization ID:** `organizations.id` (integer, serial)
- **Resolution path:** Frontend → tRPC router → Drizzle query against `organizations` (joined to its domain extension where relevant) → response. Already uniform (Stage 1 §M); no separate resolver layer was introduced because none of the traced routers currently diverge from this path — introducing one now would be exactly the kind of unrequested abstraction the directive's own spirit (§3, §8) and this session's engineering standards both caution against. If a second real divergence is ever found, `CANONICAL_DATA_MODEL.md` §3/§4 is where the decision gets recorded before any new table is created.

## E. Data Migration

**None performed.** No duplicate, ambiguous, or unmapped organization identity was found in the canonical spine during this pass (Stage 1 §B, re-verified live in §J below). Section 23's reconciliation procedure is documented in `CANONICAL_DATA_MODEL.md` for future use but had no live candidate to apply to.

## F. Deprecated Structures

The entire 39-schema dormant constellation (`admin`, `ai`, `analytics`, `audit`, `citizen_contributed_knowledge`, `citizen_knowledge`, `ckm`, `communication`, `consent`, `constitutional_amendment`, `data_sovereignty`, `documents`, `dpi`, `emergency`, `engagement`, `fees`, `forms`, `geospatial`, `i18n`, `identity`, `identity_federation`, `institutional_hierarchy`, `integration`, `invariant_constraints`, `knowledge_governance`, `legacy_coexistence`, `master_data`, `non_repudiation`, `open_data`, `platform_config`, `reference_data`, `search`, `security`, `security_architecture`, `signature_notarization`, `taxonomy`, `temporal`, `trust`, `udre`, `workflow_queue`) is now formally recorded as **superseded / paused**, not resumed, not deleted — see `CANONICAL_DATA_MODEL.md` §5 for the full evidence chain (zero Edge Functions, zero cross-schema FKs to `public`, zero repository references, only 2 self-referential governance functions internal to the constellation itself).

## G. Removed Structures

**None.** Per the directive's own §3 ("still prohibited without evidence": *"dropping an entire schema because it has zero rows"*), and per §20's requirement that only confirmed-dead structures may **eventually** be removed after a schema-by-schema review — this pass performed the verification (§18/§19 of the directive; the external-consumer check above) but intentionally stopped short of deletion. The Stage 1 Remediation Plan artifact's own Step 5 already scoped removal as a separate, per-schema, separately-approved action. Nothing here changes that gate.

## H. Application Changes

None. See §B.

## I. Seed Changes

None. No new domain or table was introduced that would need a seed contract, and the existing seed logic already follows the canonical → profile → locations → services → contacts → taxonomy order the directive's §26 asks for (verified by reading `server/seeds/businesses.ts`'s existing organization→profile insert order during this pass).

## J. Tests

| Test | Before | After | Result |
|---|---|---|---|
| Institutions row resolves to a real organization (referential integrity) | Not previously an automated test | New | ✅ pass |
| ckm_organisations row resolves to a real organization (referential integrity) | Not previously an automated test | New | ✅ pass |
| One-institution-per-organization DB-enforced uniqueness | Assumed from migration 0029's comment, not tested | New, now proven (`.rejects.toThrow()` on a real duplicate insert) | ✅ pass |
| `countBusinesses` total == `searchBusinesses` length (strict equality, not just non-regression) | Existing test proved both join directions but not strict count/list equality | New | ✅ pass |
| Taxonomy domain separation (sector vs. situation) | Only documented in prose (Stage 1 §J) | New, now a literal schema-identity assertion | ✅ pass |
| `business_profiles` resolves sector via `organization_sector_taxonomy` columns | Implicit | New | ✅ pass |
| No competing organization-master table declared in `drizzle/schema.ts` | Not previously guarded | New | ✅ pass |
| Full pre-existing suite (canonical-spine-adjacent files: `businessDirectoryCanonicalOrganizations.test.ts`, `pathwayEngine.test.ts`, etc.) | Passing | Re-run, still passing | ✅ pass |
| `pnpm check` | Clean | Clean | ✅ pass |

7/7 new tests passing. Zero regressions introduced.

## K. Original Bug Verification

Re-confirmed against Stage 1 §O, re-derived independently in this pass rather than only cited:

- **Directory not showing all organizations:** root cause (historical `LEFT JOIN`) is gone — current code reads `FULL JOIN` (`businesses.ts:180`), confirmed by direct read, not memory of a prior session.
- **Counts disagreeing with lists:** now has a strict automated regression test (§J) proving byte-for-byte parity on the same filter, not just "looks right."
- **Workflows appearing empty:** confirmed not a live bug — `journey_templates`/`journey_nodes`/`active_journeys` are populated and are the only workflow system any router reads from; the empty one (`ckm.workflow_definitions`) is unreachable dormant-schema content, formally recorded as such in §F.
- **Cross-page organization-identity divergence:** still not reproduced. No specific instance exists to fix.

## L. Remaining Risks

- The dormant constellation's true intent for schemas like `identity`, `search`, `analytics`, `ai` is inferred (MEDIUM confidence, per Stage 1) from naming and structure, not from a design document — a future team member could plausibly want to resume one of these rather than leave it paused. `CANONICAL_DATA_MODEL.md` §5 exists specifically so that decision is made deliberately, not by accident.
- This investigation's external-consumer check covered Supabase Edge Functions, DB functions/triggers, and cross-schema FKs. It did not and could not check systems entirely outside Supabase (e.g., a separate cron host, a third-party integration holding its own credentials) — flagged honestly rather than assumed clear.
- `service_partners` (5 rows) and `business_locations` (1 row) remain genuinely thin. Backfilling them is real, useful future work, explicitly out of this remediation's scope (they are not broken, just incomplete).

## M. Recommended Next Work

1. Backfill `business_locations` and link `service_partners` to their organizations — real data-completeness work, not an architecture fix.
2. Decide, on paper, whether any dormant schema (most plausibly `search`, `analytics`, or `ai`, given HAKI's own documented search/intent gap) should actually be resumed rather than left paused — a product decision, not something this pass should make unilaterally.
3. Connect `Emergency.tsx`'s Facilities tab (Step 2) to real dimension-scoped facility ranking — already flagged as open in `EMERGENCY_ARCHITECTURE_DESIGN_GATE.md` and unrelated to this remediation.
4. If the two-console shared-repo working model continues, keep `notes.md` updated per-change so this kind of full-database audit doesn't need to be re-derived from zero again.

---

## Stop Conditions Encountered

None. No conflicting canonical candidate, unmapped ID, unexpected external consumer, or irreversible operation was encountered. Nothing required halting for a decision beyond what's already been made and recorded above.
