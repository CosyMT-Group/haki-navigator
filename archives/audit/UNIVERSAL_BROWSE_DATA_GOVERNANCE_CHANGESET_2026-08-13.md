# Universal Browse Data-Governance Change Set

**Status:** Proposed only. **Do not execute, migrate, seed, backfill, or alter managed taxonomy data from this document without a separate approval.**

## Purpose

The code-only Browse restoration can navigate the published hierarchy and expose query guidance. It cannot safely create deterministic links to journeys, knowledge, services, directory ecosystems, profiles, organisations, or external sources because the current managed taxonomy contains no `navigationMetadata` records. This change set identifies the smallest durable contract needed to close that gap without fabricating mappings.

## Required decisions

| Decision | Current evidence | Approval required |
|---|---|---|
| Canonical hierarchy source | Managed `taxonomy_categories` has 187 active nodes; fallback differs materially. | Declare managed taxonomy primary. |
| `transport-travel` lifecycle | Three active children sit under inactive `transport-travel`. | Approve reactivation, reparenting to a named existing root, or child deactivation. |
| Destination mapping ownership | Every active row has null `navigationMetadata`. | Name the content/data owner and validation process for mappings. |
| Directory crosswalk | Business Directory has independent ecosystems and profiles. | Supply or approve a source-backed taxonomy-to-directory mapping. |
| Overlap reconciliation | Semantically similar taxonomy records exist. | Content-owner selection of retained / retired records; no automated merge. |

## Proposed metadata model

The existing `navigationMetadata` JSON field can support a typed mapping contract without adding a new table. A record must have exactly one of the following approved target forms:

```ts
type BrowseNavigationMetadata =
  | { kind: "journey_template"; templateSlug: string }
  | { kind: "knowledge"; section: string; slug?: string }
  | { kind: "service"; serviceId: string }
  | { kind: "directory_ecosystem"; ecosystemKey: string }
  | { kind: "organization_profile"; profileSlug: string }
  | { kind: "external"; url: string; sourceName: string }
  | { kind: "query_guidance"; query: string };
```

`journeyDomain` is not included as a target type because it is a broad label, not an authoritative template key. Existing `exampleQuery` remains a guidance fallback and should not be converted to a deterministic destination without review.

## Proposed forward-only migration sequence

1. **Preflight, read-only.** Export active taxonomy rows, parent chains, existing navigation metadata, and target candidates. Verify no active child has a missing or inactive ancestor.
2. **Constraint/validation migration.** Add only a JSON-shape validation function or check constraint after proving compatibility with existing null values. Do not make `navigationMetadata` mandatory in the same migration.
3. **Approved data mapping import.** Upsert only mappings sourced from an owner-approved file or authoritative system. Preserve an audit/provenance record for each mapping.
4. **Integrity correction.** Apply the separately approved `transport-travel` policy with before/after hierarchy validation.
5. **Application release.** Enable deterministic resolver branches only for validated metadata kinds. Keep query guidance for unmapped rows.
6. **Observation and rollback.** Monitor resolver errors, empty targets, and click failures. Roll back by disabling metadata-driven resolution in code before attempting any data rollback.

## Validation gates

| Gate | Must pass before the next stage |
|---|---|
| Hierarchy | Every published active node is reachable from an active root, with no cycle. |
| Metadata | Every non-null mapping conforms to exactly one approved target type. |
| Target existence | Journey, knowledge, service, ecosystem, profile, and external targets are verified before activation. |
| Route safety | All internal resolved targets are registered routes and preserve authorization semantics. |
| Directory preservation | Existing Business Directory profile, announcements, notification badge, filters, search, and routes continue to pass regression checks. |
| Rollback | The resolver can be disabled independently of data and falls back to hierarchy/query guidance safely. |

## Explicit exclusions

This proposal does not authorize a managed database connection change, schema migration, seed run, data update, RLS policy, grant, route deletion, external link creation, organization/profile creation, or automated taxonomy deduplication.
