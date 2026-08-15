# Phase 5 Dependency and Risk Register

## Dependencies
1. **Drizzle ORM & Supabase:** Additive schema extensions and migration logs.
2. **tRPC 11 & Express:** Semantic metric procedures and event ingestion endpoints.
3. **React 19 & Tailwind CSS 4:** Dashboard and intelligence visualization shell.

## Risks & Mitigations
1. **Risk:** Hardcoded mock metrics polluting production analytics.
   * **Mitigation:** Strict enforcement of database-first metrics calculation; explicit unavailable/empty states when telemetry is sparse.
2. **Risk:** Destructive schema changes breaking frozen Phase 1–4 tables.
   * **Mitigation:** Additive-only schema design with backward-compatible defaults and strict Vitest regression checks.
3. **Risk:** Entry-point premature exposure.
   * **Mitigation:** Deferring navigation wiring until explicitly authorized by the user.
