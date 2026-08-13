# Universal Browse Governed Restoration Blueprint

**Author:** Manus AI  
**Date:** 13 August 2026  
**Basis:** `UNIVERSAL_BROWSE_FORENSIC_AUDIT_2026-08-13.md`  
**Operating rule:** Restore only verified behavior and existing destinations. Do not create categories, parent-child relationships, organizations, routes, profiles, services, journeys, or target mappings merely to complete a UI.

## Objective

The restoration program will make Universal Browse a stable navigation layer over the managed taxonomy hierarchy while preserving the independent Business Directory, existing organisation profiles, journeys, knowledge surfaces, notices, participation, account experiences, and their current routes. “Functional” is measured by navigability, provenance, determinism, accessibility, and regression safety—not by adding placeholder links or substituting data.

## Restoration layers

| Layer | Scope | Change class | Gate before completion |
|---|---|---|---|
| 1. Runtime source contract | Make the managed taxonomy the explicit runtime source when available; retain fallback only for database-unavailable operation with visible/observable degradation handling. | Code-only | Managed taxonomy is not silently replaced by the divergent fallback. |
| 2. Explore parity | Restore verified desktop and mobile exploration from the same taxonomy tree, including fast search, expansion, pinned and recent categories. | Code-only | Both layouts expose the same active hierarchy and retain accessible keyboard/touch behavior. |
| 3. Taxonomy context | Add taxonomy deep links and derived parent/sibling/back context for nodes that exist in the hierarchy. | Code-only | A hierarchy URL resolves its own node and ancestor chain without hard-coded duplicate breadcrumb data. |
| 4. Verified destinations | Resolve only targets proven by an existing route and authoritative mapping. Unmapped nodes remain browseable and are explicitly classified rather than redirected by guesswork. | Code plus reviewed mapping registry | Every published terminal target has an evidence-backed resolution type. |
| 5. Managed-data repair | Correct active-child/inactive-parent integrity and durable destination metadata only through a reviewed, forward-only managed-data or migration package. | Approval-gated database change | No active node is unreachable and no target metadata is fabricated. |
| 6. Directory integration | Connect only approved taxonomy nodes to existing directory and profile routes through a verified crosswalk. | Code plus approved mapping data | Existing announcements, badges, filters, search, routes, profiles, and organisation intelligence survive unchanged. |
| 7. Regression protection | Test source precedence, tree integrity, deep links, breadcrumbs, target resolution, keyboard navigation, mobile parity, and preserved directory features. | Code-only | Future changes cannot replace Browse with a parallel hard-coded navigation system. |

## Current implementation boundary

The first implementation increment is limited to Layers 1–3. It will not write managed taxonomy rows or modify migrations. It will use the existing `taxonomy.list`, `taxonomy.search`, `getBySlug`, pin, and recent-access API paths; add a single shared resolver/normalizer; and introduce category-focused routes only for existing taxonomy slugs. Category pages will show verified hierarchy context and current query guidance. They will not claim a journey, knowledge article, service, directory category, or organization target where the managed taxonomy does not provide an approved mapping.

## Destination-resolution policy

| Resolution status | Condition | User-facing behavior | Data policy |
|---|---|---|---|
| Verified internal route | Existing route and approved mapping exist | Link to the canonical internal destination | Store only approved mapping metadata. |
| Query-guidance only | Existing `exampleQuery` exists but no deterministic target | Offer the existing Navigate flow as guidance | Do not represent it as a deep-link destination. |
| Hierarchy-only | Node has children, or has no proven target | Show category context and children | Do not invent a child or route. |
| Source required | A relationship or target is absent/ambiguous | Mark as unavailable in audit/admin evidence, not in public UI unless approved | No data insertion. |
| Inactive-parent integrity gap | Active child’s parent is inactive | Keep it excluded from published tree until governance decision | Do not automatically reactivate/reparent. |

## Non-fabrication acceptance tests

The implementation must fail validation if any of the following occurs:

1. A code path introduces a category label, child relationship, directory ecosystem, organization, service, journey, or route not present in an authoritative source.
2. The shared in-memory fallback becomes the normal preferred source when the managed taxonomy query succeeds.
3. A taxonomy category is shown as linked to a journey, knowledge item, organization, profile, or service without an approved mapping.
4. Desktop and mobile use different hierarchy sources.
5. Global or directory breadcrumbs are replaced without preserving their existing route-specific behavior.
6. The Business Directory loses its notification badge, announcements, filters, search, profiles, routes, or existing organization-intelligence surfaces.

## Deferred managed-data change set

The following remain **separately approval-gated** even after code-only restoration begins:

| Required correction | Evidence | Why it needs governance approval |
|---|---|---|
| Decide the lifecycle of `transport-travel` and its three active children | The forensic audit measured three active children under inactive `transport-travel`. | Reactivating, reparenting, or deactivating changes published managed taxonomy state. |
| Define durable destination metadata | All active taxonomy rows have `navigationMetadata = NULL`. | A target schema and content ownership model must be agreed first. |
| Establish Directory/profile crosswalks | Directory ecosystems are separate from taxonomy and profile targets are not stored in taxonomy. | Any crosswalk must be based on an authoritative mapping source. |
| Consolidate overlapping taxonomy entries | The audit identified semantically overlapping labels. | A content owner must select the canonical record; automated deduplication is prohibited. |

## Test and validation sequence

The code-only increment will validate source precedence, tree construction, ancestry derivation, direct category URLs, browser back behavior, desktop and mobile parity, keyboard traversal, missing-node states, query-guidance semantics, and preserved Browse/directory entry points. The production build and type check will be run after each restoration layer. Screenshot review will cover desktop and mobile routes. Database-integrity tests will remain read-only until a managed-data remediation package is explicitly approved.
