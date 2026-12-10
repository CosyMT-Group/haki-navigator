# HAKI Navigator — Phase 3 column-level schema reconciliation

**Date:** 2026-12-10  
**Production database:** Supabase project `lgrcqxsclmxgytifyrew`  
**Method:** Compare 251 `pgTable(...)` declarations in `drizzle/schema.ts` with live `public` column names, then trace the observed differences into relevant router code. This is a column-name reconciliation; full SQL type/default/generated-expression equivalence is a separate remaining check.

## 1. Confirmed missing active column

### `public.taxonomy_user_pins.createdAt`

- Drizzle declares `createdAt timestamp DEFAULT now() NOT NULL`.
- Live table has only `id`, `userId`, `categorySlug`, and `pinnedAt`.
- Live row count at audit time: 0.
- `server/routers/taxonomy.ts` `getPins` uses `select().from(taxonomyUserPins)`, so Drizzle generates a select that includes the missing `createdAt` column. The procedure will fail with an undefined-column error even though the table is empty.
- The `pin` and `unpin` procedures do not explicitly use `createdAt`; `getPins` is the confirmed broken path.

The proposed, unapplied SQL in `docs/database/proposed/0104_runtime_intelligence_tables.sql` now includes:
`ALTER TABLE public.taxonomy_user_pins ADD COLUMN "createdAt" timestamp DEFAULT now() NOT NULL;`

Do not apply it until the migration ledger, backup/PITR and isolated test gates are complete.

## 2. Other column differences found

The automated name-level comparison found seven tables with column differences between Drizzle and live PostgreSQL. Six have live-only columns; one has a Drizzle-declared column missing in live.

| Table | Difference | Initial assessment |
|---|---|---|
| `taxonomy_user_pins` | Live missing `createdAt` | Confirmed runtime defect in `getPins` |
| `civic_polls` | Live-only `questionOrder` | No use found in inspected CIPE router; provenance/use needs confirmation |
| `consultations` | Seven live-only lowercase columns | Duplicate/legacy columns alongside camelCase Drizzle fields; see below |
| `organization_names` | Live-only `searchVector` | Generated `tsvector`; actively used by raw SQL search in `server/routers/organizations.ts`; schema representation should be documented/managed |
| `service_quality_scores` | Live-only `lastAssessedAt`, `updatedAt` | No active use confirmed in inspected modules |
| `national_relationship_graph` | Nine live-only columns | Relationship model drift; active code/migration provenance still to be traced |
| `knowledge_governance_logs` | Eleven live-only columns | Governance/audit model drift; active code/migration provenance still to be traced |

## 3. Consultations duplicate-column finding

Live `public.consultations` has nine rows. The live table contains both camelCase fields declared in Drizzle and seven extra lowercase field variants:
- `officialmandateurl`
- `officialdeadlinetimezone`
- `accessibilityplan`
- `offlineentryallowed`
- `governanceapprovalref`
- `datagovernanceapprovedat`
- `datagovernanceapprovedby`

The lowercase `offlineentryallowed` has the same nine values as the declared `offlineEntryAllowed` field. The other six lowercase variants were all NULL in the nine inspected rows, while their camelCase counterparts contain the non-NULL values where present. This suggests an earlier unquoted-identifier migration created duplicate lowercase columns. It is not safe to drop them until migration provenance and all consumers are checked. Do not merge or delete any values automatically.

## 4. Generated organization search vector

`public.organization_names.searchVector` is a generated-always `tsvector` with expression:
`to_tsvector('english'::regconfig, immutable_unaccent(("nameText")::text))`

The organizations router uses it in raw SQL with `@@ plainto_tsquery` and `ts_rank`. This is a real live dependency. The Drizzle declaration should either represent the generated column correctly or explicitly document that it is a database-managed generated column and ensure migrations preserve it. Do not replace it with a normal application-written column.

## 5. Runtime table gaps remain

The four confirmed missing runtime tables remain:
- `report_snapshots` — used by analytics snapshot list/create procedures.
- `phase5_analytics_events` — used by Phase 5 event writes.
- `phase5_semantic_metrics` — used by Phase 5 metric reads.
- `phase5_provenance_records` — used by Phase 5 provenance reads.

The Phase 5 event-write path was hardened in PR #6 to stop returning false success on missing-table/permission/connection failures. The proposed SQL for these four tables remains documentation only.

## 6. Scope and release decision

No production schema changes were made during this phase. The proposed SQL is not in `drizzle/migrations/` and is not intended for automatic execution.

**Render sign-off remains blocked** until the migration ledger is reconciled, missing runtime tables/column are tested and repaired through a controlled migration, the UOI model is reconciled with canonical organizations, and CI plus critical end-to-end journeys pass.

## 7. Primitive SQL type differences

A second automated comparison mapped 3,080 declared Drizzle columns across 251 table declarations to live PostgreSQL UDT names. It found **21 primitive type mismatches** across seven columns/tables groups:

| Table | Column(s) | Drizzle declaration | Live PostgreSQL type |
|---|---|---|---|
| `human_intents` | `searchTerms`, `metadata` | `json` | `jsonb` |
| `human_intent_mappings` | `selector` | `json` | `jsonb` |
| `ckm_entity_performance_rankings` | `specializations` | `json` | `jsonb` |
| `business_announcements` | `attachments` | `json` | `jsonb` |
| `national_relationship_graph` | `citizenId`, `intentSlug`, `lifeEventSlug`, `serviceSlug`, `journeySlug`, `institutionKey`, `officeKey`, `documentSlug`, `lawSlug`, `analyticsEvent`, `offlineBundleKey`, `graphVersion` | `varchar` | `text` |
| `knowledge_governance_logs` | `articleSlug`, `effectiveDate`, `supersededVersion`, `reviewStatus` | `varchar` | `text` |

These mismatches do not all imply immediate query failures: PostgreSQL text/varchar values are largely compatible, and both JSON and JSONB are supported by PostgreSQL. They do mean the declared application schema is not an exact representation of the live schema. The JSON/JSONB differences can affect operator/index behavior and should be aligned deliberately. The text/varchar differences should be reconciled with actual data lengths and intended validation constraints, not fixed by blind casts.

This type check covered primitive Drizzle builder calls; it is not yet a complete comparison of nullability, defaults, check constraints, generated expressions, index definitions or composite foreign keys.
