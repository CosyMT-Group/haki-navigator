# Volume I, Chapter 3 — Human Intent Model

## Status

**Implemented and deployed as an additive canonical model.** The Chapter 3 model now gives the platform a stable human-intent vocabulary that can be reused across navigation, search, journey orchestration, capability mapping, and future user-archetype work without replacing the existing situation matcher, taxonomy, CKM, or UDRE models.

## Canonical model

| Artifact | Purpose |
|---|---|
| `shared/humanIntent.ts` | Defines the stable Volume I intent vocabulary, required target surfaces, resolver selector types, coverage helpers, and no-fabrication language. |
| `human_intents` | Stores the canonical intent identity, category, description, lifecycle state, taxonomy linkage, and jurisdiction. |
| `human_intent_mappings` | Stores additive intent-to-target rules for journeys, organisations, knowledge, documents, locations, services, and regulations. |
| `server/routers/humanIntent.ts` | Exposes list, detail, and resolution procedures that retrieve only canonical records and report coverage gaps explicitly. |
| `client/src/pages/HumanIntentExplorer.tsx` | Provides an accessible public directory and a detail view that separates verified results from recorded coverage gaps. |
| `client/src/pages/Navigate.tsx` | Adds a non-disruptive “Start with your goal” entry point before the existing free-text situation flow. |

## Intent vocabulary and mapping rule

The model stores the complete Chapter 3 vocabulary as distinct intents, including: legal support, fair treatment, secure housing, protection from eviction, food security, education access, healthcare access, financial inclusion, employment and livelihoods, employment protection, business establishment, business compliance, personal safety, family protection, dignified aging, disability inclusion, mobility and transport, access to justice, civic participation, information access, legal identity, documentation, privacy, data protection, community support, and emergency assistance.

Every intent has seven mapping rules: **journeys, organisations, knowledge, documents, locations, services, and regulations**. A rule stores a canonical selector rather than a made-up target record. Resolution returns only items found in the existing database. When no canonical item matches a configured selector, the API and interface return a clear **coverage gap** message instead of inventing an organisation, document, route, or recommendation.

> Configured mappings express the platform’s intended knowledge-graph coverage. They are not evidence that a particular target record already exists.

## Compatibility and user experience

The intent directory is additive. The existing `/navigate` free-text matcher remains the default natural-language flow; the directory supplies a more structured starting point for people who can identify their goal. Existing taxonomy categories, search, journey templates, CKM knowledge records, and UDRE workflows remain authoritative sources for resolved targets.

The detail page states whether each target surface has verified canonical results or a genuine coverage gap. This protects user agency and prevents overclaiming, especially for rights, safety, health, and public-service contexts.

## Migration and validation boundary

`drizzle/migrations/0001_volume_i_human_intent_model.sql` is an additive PostgreSQL migration registered in the canonical migration journal. It was applied successfully to the approved `haki-navigator-application` Supabase project (`lgrcqxsclmxgytifyrew`) on 2026-07-24. It has not been applied to the separate MCRM live-project database.

The approved database now contains **24 active seeded intents** and **168 configured intent-to-target mappings**. A direct database verification also confirmed that no seeded intent or mapping is marked with a non-configured coverage state. The `find-nearby-support` location selector has no active Kenyan canonical match at this point, providing a verified configured-gap case rather than a fabricated location result.

Focused validation passed:

| Command | Result |
|---|---|
| `pnpm exec vitest run server/humanIntent.test.ts` | Passed: vocabulary uniqueness, full seven-surface mapping coverage, and resolver target vocabulary checks |
| `pnpm check` | Passed with zero TypeScript errors |
| `server/humanIntent.db.integration.ts` | Added: direct database-router assertions for deployed list, detail, configured-gap, and unknown-intent behavior |
| `pnpm test:human-intent-db` | Added: requires the separately supplied `CANONICAL_DATABASE_URL` secret and deliberately refuses to run against an unrelated database |

The direct database-router suite is intentionally gated because this sandbox currently injects the live MCRM MySQL/TiDB `DATABASE_URL`, not the canonical PostgreSQL connection. It has type-checked but has not been executed from this sandbox against the approved canonical database. The deployed schema and seed state were independently verified through the approved database service. The remaining validation boundary is to supply the canonical database connection through a secure environment variable and run `pnpm test:human-intent-db`; no connection string is stored in source control.
