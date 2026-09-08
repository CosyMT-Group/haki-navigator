# Haki Navigator Database Reconstruction Notes

## Sources Reviewed

### 1. PIS-HakiNavigatorPhysicalImplementationSpecification.docx

#### Pages 1-5: Core constitutional and platform profile findings

| Source section | Key finding | Reconstruction implication |
|---|---|---|
| Cover page | PIS is the **Level 4 PostgreSQL & Supabase Implementation Blueprint**, derived fully from the DSS | Final implementation must target **PostgreSQL on Supabase**, not MySQL/TiDB |
| Preamble §1 | PIS is the **implementation authority** subordinate to UERS, DAC, and DSS | Engineering decisions must follow uploaded documents, not legacy repo SQL |
| Preamble §2 | Every standard must cite the DSS part/chapter it implements; silence in DSS must be recorded as an **Implementation Gap**, not invented | Missing details must be flagged and resolved explicitly; no silent assumptions |
| Preamble §3 | PIS exists because DSS/UERS define structure but not full physical PostgreSQL typing and operational mechanics | Reconstruction must supply deterministic PostgreSQL column types, indexes, constraints, triggers, RLS, and Supabase deployment mechanics |
| Preamble §4 | Parts I–III cover platform/schema/table profile; Part IV column standards; Parts V–IX keys, constraints, indexes, security; Parts X–XII functions/triggers/views; Parts XIII–XVII migration, seeding, testing, production readiness | Reconstruction deliverable must be broader than schema alone; it includes migrations, seeding, testing, security, and operational readiness |
| Part I: PostgreSQL & Supabase Platform Profile | DSS intentionally leaves platform version open; PIS binds implementation to Supabase-managed PostgreSQL profile | Final database must be **Supabase-native** and version-aware |
| Version Policy | Major version pinned for lifetime of environment, minor patches auto-applied by Supabase | Migration design must be stable across supported Supabase PostgreSQL minor releases |
| Approved Extensions | Explicitly approved baseline extensions: **pgcrypto, postgis, btree_gist, pg_trgm, citext**; enabled in dependency order; no table may be created without them | Extension migration must exist early in sequence and include these baseline extensions |
| Locale / Collation / Encoding | Database encoding must be **UTF-8**; cluster collation fixed to **C**; locale-aware sorting done at query layer using explicit ICU collation or `COLLATE` clause | Schema/index design must assume deterministic C collation; user-facing localized sorting belongs in query/view layer |
| Timezone Policy | Database server timezone is **UTC**; every `TIMESTAMPTZ` stores and compares UTC instants; no table/view converts to non-UTC before returning | Timestamp policy must be consistently UTC-based throughout schema, functions, and views |
| Connection Pooling | App and Edge Functions use Supabase transaction pool by default; session-mode reserved for migrations and advisory-lock functions | Migration/reconciliation tooling may require session-mode connections; app queries should remain transaction-pool compatible |

## Cross-document implications already evident

1. The production target is definitively **PostgreSQL/Supabase**.
2. The reconstruction must be **constitution-driven**: any unresolved silence becomes a logged implementation gap rather than improvised schema design.
3. The final system must include not just tables, but also:
   - extension bootstrap
   - deterministic typing
   - constraints and indexes
   - RLS and security architecture
   - triggers/functions/views
   - migration sequencing
   - seeding rules
   - testing and production-readiness criteria
4. Baseline extensions from PIS already exceed the currently installed set in Supabase; future audit must compare required vs installed extensions.

## Open questions to resolve from remaining pages/documents

- Exact schema/domain breakdown across business capabilities
- Universal column contract and mandatory per-table attributes
- RLS model and permissions model in full
- Trigger/function catalog required beyond shared utility functions
- Canonical naming, key, partitioning, and materialized-view rules
- Whether DAC/DSS require additional extensions beyond the page 1-5 baseline


### 2. DSS-HakiNavigatorDatabaseSchemaSpecification(Refined).docx

#### Pages 1-5: Constitutional schema rules and foundational architecture

| Source section | Key finding | Reconstruction implication |
|---|---|---|
| Cover page | DSS is the **Level 3 Constitutional Engineering Specification**, derived from UERS and superior to physical implementation | Schema design must conform to DSS before PIS-level implementation details are applied |
| Preamble §1 | DSS defines how the UERS semantic model is realized as relational structure in PostgreSQL/Supabase | Table design must be traceable back to canonical entities and constitutional relationships |
| Preamble §2 | Every table in DSS Part II descends from exactly one Canonical Entity; every foreign key descends from exactly one Constitutional Relationship | Final schema must support entity lineage and FK lineage, likely through registries/auditability |
| Preamble §3 | Part I defines universal rules; Part II derives **37 domain schemas**; Parts IV–VI translate constraints, inheritance, and relationship rules; Parts VII–XI cover performance/security/operations/population/migration | Architecture is intentionally **multi-schema**, not a flat `public`-only design |
| Preamble §4 | Missing exact column data types, lengths, and per-entity-specific completions are acknowledged Level 3/4 gaps to be resolved deterministically, not invented silently | We must log and resolve type/width gaps explicitly during reconstruction |
| Part I, Chapter A | **One schema per UERS domain chapter (13–49)**; schema names are fixed, lower_snake_case, never reused after retirement | Production database likely requires dozens of dedicated domain schemas rather than one monolithic schema |
| Part I, Chapter A | A schema's tables are owned exclusively by that schema's domain; other schemas may hold FKs into it but not redefine its entities | Domain ownership boundaries are a hard architecture rule |
| Part I, Chapter A | Cross-schema FK direction follows dependency order only (example: `identity -> canonical_knowledge -> knowledge_governance -> rules -> trust -> operations -> analytics -> ai -> integrations -> administration`) | FK graph and migration order must respect an explicit dependency chain |
| Part I, Chapter B | Every table derived from a Canonical Entity carries a single surrogate primary key `id UUID NOT NULL DEFAULT gen_random_uuid()` | UUID PKs are mandatory baseline for canonical entities |
| Part I, Chapter B | Alternate business keys use UNIQUE constraints; natural keys are attributes, not primary keys; external IDs are mapped via integration/external identifier cross-reference structures | Need separate business-key uniqueness and external-ID mapping patterns |
| Part I, Chapter B | Merge/split operations never reuse or reassign primary keys | Soft-retirement / lineage-preserving merge patterns are required |
| Part I, Chapter C | Every table carries an `owning_domain` value fixed at schema level; ownership is a schema property, not row-level | Domain ownership likely implemented through default/check/metadata patterns |
| Part I, Chapter D | Every column carries a declared classification tag from the constitutional classification set: `public`, `official`, `regulated`, `personal`, `sensitive_personal`, `trust`, `operational`, `intelligence`, `ai_generated`, `metadata`, `audit`, `archived` | Physical data dictionary must record **column-level classifications** systematically |
| Part I, Chapter D | If a table mixes classifications, row-level security enforces Highest Protection Prevails; derived structures may not expose columns at lower classification than source | RLS/view design must be classification-aware and conservative |

## Additional cross-document implications from DSS

1. The target architecture is a **multi-schema PostgreSQL database** organized by constitutional domains.
2. Universal identity standard is **UUID primary keys** with `gen_random_uuid()`.
3. Column-level classification is mandatory and drives security/RLS behavior.
4. Cross-schema dependencies must be migration-ordered and constrained by constitutional direction.
5. Final reconstruction likely requires physical registries such as:
   - master data schema registry
   - data column classification registry
   - foreign key / dependency registry
   - amendment or schema-review logging

## New questions raised by DSS pages 1-5

- Exact list and names of the 37 required schemas
- How `owning_domain` is physically represented/enforced
- Whether registries live in a dedicated `master_data` schema or equivalent
- How classification metadata is surfaced to Supabase/RLS/policies
- Whether all tables, or only canonical-entity tables, use UUID PKs

