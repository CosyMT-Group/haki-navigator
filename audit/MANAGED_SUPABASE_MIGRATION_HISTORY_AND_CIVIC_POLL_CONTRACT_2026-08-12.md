# Managed Supabase Migration History and Civic-Poll Contract Investigation

**Investigation date:** 2026-08-12  
**Scope:** Read-only managed Supabase migration-history and schema inspection, together with repository and retained-Git-history comparison.  
**Protected-state statement:** No migration, seed, database row, schema, Supabase migration-history entry, secret, runtime configuration, deployment configuration, or application behavior was modified.

## Executive conclusion

The previously unresolved **specific** Phase 2 migration-governance gate is now evidenced: the managed Supabase migration history records the additive human-intent and archetype migrations, but does **not** record `0003_open_vance_astro.sql`. The managed database contains the richer authoritative contract, including `jsonb` fields and the `(intentId, targetType)` uniqueness constraint. The duplicate `0003` file must therefore remain outside every executable managed sequence; no attempt was made to retire, alter, reorder, or mark it.

The civic-poll build blocker has a separate, recoverable contract. `drizzle/0023_civic_polls_and_surveys.sql` is the retained canonical PostgreSQL migration, and the historical Drizzle declarations from commit `a1a63df` match it. The current Drizzle schema no longer exports its five civic-poll table declarations, the migration journal does not track that PostgreSQL artifact, and the managed Supabase database contains none of its tables. The current seed file consequently imports nonexistent symbols, while the current router falls back to in-memory, illustrative poll state. No replacement table or schema patch was created during this investigation.

| Topic | Verified state | Decision under this scope |
|---|---|---|
| Duplicate human-intent migration | Managed history records the two additive Volume I steps and no `0003_open_vance_astro` entry. | Preserve the additive contract; do not execute or repair the duplicate without a separate governance change approval. |
| Human-intent physical contract | `human_intent_mappings.selector` is `jsonb`; the managed unique constraint covers `intentId, targetType`. | Treat the managed schema as confirmation of the richer Volume I contract. |
| Civic-poll migration | `0023_civic_polls_and_surveys.sql` defines five PostgreSQL tables and four indexes. | Treat it as the authoritative civic-poll persistence contract pending separately approved deployment/governance work. |
| Civic-poll runtime/schema drift | Current Drizzle exports are missing and managed tables are absent. | Preserve the blocker; do not invent a substitute schema or seed data. |

## Managed Supabase migration-history verification

The enabled Supabase connector exposes the active project `lgrcqxsclmxgytifyrew` as **haki-navigator-application**. Its migration-history response lists `volume_i_human_intent_model` and `0002_volume_i_user_archetypes`, while it does not list `0003_open_vance_astro`. This resolves the narrow historical question left open by the earlier trace: there is no managed-history evidence that the duplicate baseline was applied. [1]

The managed table inventory independently confirms the relevant tables are present: `human_intents` has 46 rows, `human_intent_mappings` has 250 rows, `user_archetypes` has 57 rows, and `user_archetype_journey_mappings` has 78 rows. A read-only catalog query confirms that the authoritative `jsonb` fields are present for the human-intent contract, and that `human_intent_mappings_intent_target_unique` enforces the expected composite uniqueness constraint. [2] [3]

> **Governance finding:** The managed migration-history names are not a one-to-one mirror of the repository's `supabase/migrations/clean/` filenames. This investigation establishes the status of the duplicate `0003` gate, but it does not authorize a broad history rewrite, journal regeneration, or migration-file retirement.

## Civic-poll authoritative data contract

The canonical contract is preserved in `drizzle/0023_civic_polls_and_surveys.sql` and in the retained `a1a63df` schema revision. It is a five-table PostgreSQL persistence model, not a three-symbol seed-only model. [4] [5]

| Table | Responsibility | Core integrity and privacy-relevant fields |
|---|---|---|
| `civic_polls` | Canonical poll/survey record and authoritative public metadata. | Unique `slug`; issuer verification; source URL; `isDemo`; verification status; context/options JSON; status and closing date. |
| `civic_poll_responses` | Individual response record. | Poll reference; optional respondent/session reference; vote; reasons; consent; anonymity; optional verification/identity/IP hashes; submission time. |
| `civic_poll_receipts` | One durable receipt per response. | Unique response reference and unique receipt code. |
| `civic_poll_aggregates` | Publication-governed aggregate result. | Distribution, top-driver, and regional JSON; threshold; methodology; publication state and actor/time fields. |
| `civic_poll_notification_subscriptions` | User or session opt-in for updates. | Poll reference plus user/session reference and creation time. |

The migration adds indexes for response lookup by poll and county, publication-state aggregate lookup, and subscription lookup. Its leading instruction requires every demonstration row to set `isDemo = TRUE` and remain clearly labelled in the interface. The canonical router revision follows this model by using database availability to select durable records, emitting only a clearly described illustrative fallback where canonical persistence is unavailable, and withholding unpublished or below-threshold aggregate results. [4] [6]

## Confirmed current drift

The evidence establishes a three-layer mismatch rather than an ambiguous missing-table problem.

| Layer | Current observed state | Consequence |
|---|---|---|
| SQL artifact | `drizzle/0023_civic_polls_and_surveys.sql` remains in the repository and is unchanged from the retained canonical revision. | The intended PostgreSQL model can be reviewed without reconstructing fields from scratch. |
| Drizzle TypeScript schema | Current `drizzle/schema.ts` has no `civicPolls`, `civicPollResponses`, or `civicPollReceipts` export. | `server/seeds/polls.ts` cannot type-check. |
| Managed Supabase schema | A read-only `information_schema.tables` query returned no civic-poll table from the five-table contract. | Canonical durable poll operations cannot be enabled safely. |
| Migration metadata | `drizzle/meta/_journal.json` remains a MySQL dialect journal with only its older five entries; it does not track the PostgreSQL `0023` artifact. | A future repair must reconcile migration tooling/governance before applying any schema change. |
| Current runtime router | `server/routers/polls.ts` uses static poll data and an in-memory response store. | Results are not durable, and the current fallback must not be represented as authoritative civic data. |

The canonical `a1a63df` civic-poll revision is retained on `user_github/feature/master-reconstruction-dpi` and is not an ancestor of the current `main` baseline. This explains why the SQL artifact can still be present while its Drizzle exports and persistence-aware router behavior are absent from the current runtime path. [5] [6]

## Approval-gated remediation options — not executed

| Option | Scope | Preconditions | Risk and recommendation |
|---|---|---|---|
| A. Migration-governance manifest and duplicate retirement plan | Repository migration sequencing/metadata only. | Preserve a fresh managed migration-history export and independently reconcile each clean migration to the deployed record. | **Preferred first repair.** It must be separately approved and must not rewrite managed history. |
| B. Restore the civic-poll Drizzle declarations and persistence-aware router from the retained canonical revision | Application source only. | A reviewed migration-governance plan must establish how the authoritative SQL will be deployed and validated. | **Do not apply alone.** Source restoration before schema availability would create a different runtime failure. |
| C. Apply the existing `0023` contract through a forward-only, separately approved managed migration | Managed schema and tracked migration history. | Reconciled governance metadata, test plan, explicit data/retention policy, and RLS/policy design. | Required for durable polls; prohibited under the current read-only scope. |
| D. Create replacement poll tables or add ad hoc `IF NOT EXISTS` patches | Schema and migration artifacts. | None. | **Do not use.** It risks duplicate contracts, lost indexes/receipt semantics, and data-authority ambiguity. |

Any future change must validate a schema-first dependency order, TypeScript exports, seed behavior, canonical poll listing/submission/receipt flows, aggregate threshold behavior, and anonymous-versus-authenticated notification semantics. It must also treat illustrative records as non-authoritative and avoid seeding or presenting invented civic outcomes as official information.

## Out-of-scope security finding requiring separate review

The read-only managed table inventory returned a **critical Supabase advisory**: Row Level Security is disabled on 120 `public` tables, including user, journey, support, civic, and platform-control data. No remediation SQL was applied because enabling RLS without an approved policy model could interrupt legitimate application access. This is a separate security remediation candidate and must be scoped independently. [7]

## Preservation constraints

No action should change `0003_open_vance_astro.sql`, delete or reorder any migration, modify Supabase history, create civic-poll tables, re-enable seed execution, or alter database connection settings based on this investigation. The safe rollback position for any future remediation is the latest checkpoint before that separately approved change; rollback must preserve the established human-intent contract and must not restore a duplicate migration or substitute mock civic data.

## Evidence references

[1]: Managed Supabase `list_migrations` result, 2026-08-12 — project `lgrcqxsclmxgytifyrew` recorded `volume_i_human_intent_model` and `0002_volume_i_user_archetypes`, with no duplicate `0003` entry.

[2]: Managed Supabase `list_tables` result, 2026-08-12 — read-only public-schema inventory and row counts.

[3]: Managed Supabase read-only `information_schema` queries, 2026-08-12 — `jsonb` human-intent columns and `human_intent_mappings_intent_target_unique`.

[4]: `drizzle/0023_civic_polls_and_surveys.sql:1-90` — canonical five-table civic-poll persistence contract and indexes.

[5]: `a1a63df:drizzle/schema.ts:1035-1125` — retained Drizzle declarations for the canonical tables and exported types.

[6]: `a1a63df:server/routers/polls.ts` — retained canonical persistence-aware router boundaries and labelled fallback behavior; compared with current `server/routers/polls.ts:245-406` and `server/seeds/polls.ts:1-179`.

[7]: Managed Supabase `list_tables` advisory, 2026-08-12 — RLS disabled on 120 `public` tables. No remediation executed.
