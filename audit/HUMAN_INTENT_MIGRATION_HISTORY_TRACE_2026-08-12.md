# Read-Only Trace: `human_intent_mappings` Migration Contract

**Scope:** Repository history and migration artifacts only. No application source, migration, schema, seed, environment value, local database, or Supabase resource was changed during this trace.

## Finding

The authoritative first introduction of `human_intent_mappings` is the additive **`0001_volume_i_human_intent_model.sql`** migration, committed in `e319ad0` on 2026-07-24. The later **`0003_open_vance_astro.sql`** migration was introduced in `6ade806` on 2026-07-24 **after** `e319ad0` in the same ancestry line. It redeclares `human_intent_mappings`, `human_intents`, `user_archetypes`, and `user_archetype_journey_mappings` without `IF NOT EXISTS`; it contains **no unique table declarations** relative to migrations `0000` through `0002`.

| Ordered artifact | Historical evidence | Contract status |
|---|---|---|
| `0000_last_clea.sql` | Base platform tables. | Prior platform baseline. |
| `0001_volume_i_human_intent_model.sql` | Commit `e319ad0`; uses `CREATE TABLE IF NOT EXISTS`; adds the human-intent tables, index, uniqueness constraint, and canonical seed. | **Authoritative human-intent introduction.** |
| `0002_volume_i_user_archetypes.sql` | Commit `88663ef`; uses `CREATE TABLE IF NOT EXISTS`; adds the archetype tables, indexes, and 30-archetype seed. | **Authoritative archetype introduction.** |
| `0003_open_vance_astro.sql` | Introduced by descendant commit `6ade806`; emits the same four table names as bare `CREATE TABLE`; contains no table absent from `0000`–`0002`. | **Duplicate generated baseline; not executable after `0001` and `0002`.** |

> The local rollback test reproduced this contract failure at `0003_open_vance_astro.sql`: PostgreSQL rejected the already-present `human_intent_mappings` relation. The transaction rollback returned the disposable database to its original empty state. See `LOCAL_POSTGRES_DRY_RUN_EXECUTION_2026-08-12.md`.

## Compatibility differences

The duplicate is not harmless idempotent SQL. `0001` defines `searchTerms`, `metadata`, and `selector` as `jsonb`, adds an `intentId`/`targetType` uniqueness constraint, creates indexes, and seeds canonical data. `0003` uses bare `CREATE TABLE`, declares these columns as `json`, and omits the preceding index, uniqueness, and seed contract. Therefore, replacing the first migration with `0003` would not preserve the approved Volume I behavior.

## Evidence chain

The commit graph establishes that `e319ad0` is an ancestor of `6ade806`. The file introduction/history shows `0001` and `0002` appear before `0003`; the `0003` table-name comparison identifies all four of its declarations as duplicates and no new declarations. Drizzle’s migration journal remains an older MySQL-oriented journal whose tags do not correspond to the current PostgreSQL filenames, corroborating that the generated `0003` artifact was absorbed from a separate schema-generation path rather than serving as the ordered continuation of the hand-authored additive migrations.

## Safe remediation options — not executed

| Option | Scope | Risk | Recommendation |
|---|---|---|---|
| **A. Retire `0003_open_vance_astro.sql` from the executable PostgreSQL sequence and regenerate an aligned Drizzle journal/snapshot.** | Migration metadata and generated duplicate artifact only. | Requires deliberate migration-history governance, especially if any environment recorded `0003` as applied. | **Preferred, after checking canonical database migration history.** |
| **B. Replace `0003` with an empty documented compatibility migration.** | Preserves sequence numbering while avoiding duplicate DDL. | Must be approved only after confirming no production/canonical environment requires original DDL. | Suitable if migration identifiers must remain stable. |
| **C. Add idempotency clauses to `0003`.** | Alters generated duplicate DDL. | Unsafe: it would conceal conflicting JSON/JSONB, index, uniqueness, and seed contracts rather than establish one authoritative definition. | **Do not use.** |
| **D. Drop the earlier Volume I migrations and rely on `0003`.** | Rewrites the approved canonical contract. | Loses `jsonb`, constraints, indexes, and seeds. | **Do not use.** |

## Required approval gate

No remediation should be applied until the managed Supabase connection is available and its migration-history table (or equivalent deployment evidence) can establish whether `0003_open_vance_astro.sql` has ever been recorded as applied. The next change should be a narrowly scoped, separately approved migration-governance repair; it must be validated first with the disposable rollback test introduced in this session.

## Evidence references

[1]: `drizzle/migrations/0001_volume_i_human_intent_model.sql` — additive Volume I human-intent contract.

[2]: `drizzle/migrations/0002_volume_i_user_archetypes.sql` — additive Volume I archetype contract.

[3]: `drizzle/migrations/0003_open_vance_astro.sql` — duplicate generated table declarations.

[4]: Commit `e319ad0dbd3a665f8e257d53c7dbce4d8f24b4d5` — Volume I Chapters 1–3.

[5]: Commit `6ade806b7b64ad66b2ed03d3fa38f9f2f0136aa8` — Trusted Notice Board commit that introduced `0003`.
