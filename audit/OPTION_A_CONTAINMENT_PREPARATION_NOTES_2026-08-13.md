# Option A Containment and Migration-Governance Preparation — Evidence Notes

**Scope:** Read-only preparation for the server-mediated Data API model. No policy, grant, RLS state, migration, schema, data, application code, secret, runtime setting, or deployment setting has changed.

## Refreshed managed baseline

The managed Supabase security advisor was refreshed on 2026-08-13. It continues to report externally facing `rls_disabled_in_public` errors for the application’s `public` tables and function-search-path warnings. This confirms that no containment or RLS hardening has occurred since the prior review.

The managed migration history currently contains nine recorded entries: duplicate-named `0000_extensions`, `0003_knowledge_governance_foundation`, and `0004_shared_functions` entries, followed by `volume_i_human_intent_model` and `0002_volume_i_user_archetypes`. It still does not contain `0003_open_vance_astro`. A future security migration must therefore use an approved authoritative migration path and must not attempt to normalize, delete, reorder, or backfill managed history as part of containment.

| Baseline condition | Preparation implication |
|---|---|
| Security advisor remains open for RLS-disabled public tables. | The preparation plan must retain fail-closed containment and least-privilege hardening as separate approval gates. |
| Current managed history has duplicate names but distinct versions. | Do not create or run a migration until a governance authority and naming/ordering contract are separately approved. |
| Duplicate `0003_open_vance_astro` remains absent. | Preserve the established no-apply decision for that duplicate artifact. |

## Data API setting check

A read-only `current_setting` check returned `NULL` for both `pgrst.db_schemas` and `pgrst.db_extra_search_path`. This does not override the security-advisor evidence that the affected `public` objects are externally facing; it only means those runtime settings are not exposed through the current database session. The containment implementation must therefore validate the Dashboard-level Data API state and named consumers in a staging-equivalent environment before changing live behavior.

## Governing migration constraint

The existing historical trace confirms that `0003_open_vance_astro.sql` is a duplicate generated baseline rather than an executable continuation of the authoritative additive Volume I contract. Managed Supabase history confirms it is not applied. The future Option A hardening migration must be a new, forward-only, separately approved managed migration with a unique identifier under an approved governance process; it must neither repurpose `0003` nor regenerate the legacy Drizzle journal as a containment shortcut.
