# Universal Browse Forensic Audit

**Author:** Manus AI  
**Date:** 13 August 2026  
**Scope:** Read-only repository, managed-database, API, route, and history investigation.  
**Implementation status:** **No restoration, persistence, seed, migration, schema, route, or runtime change is authorized by this report.**

## Executive finding

Universal Browse exists and is presently rendered by `TaxonomyNav`, which reads the active `taxonomy_categories` hierarchy through the `taxonomy` tRPC router. It is not a missing page. It is, however, **structurally disconnected from destination-level navigation**: a selected terminal taxonomy node is converted to an example query and sent to `/navigate?q=…`, rather than being resolved from stored destination metadata. The managed taxonomy has a usable hierarchical model, but it is not yet sufficient by itself to define every downstream route because all active rows have `navigationMetadata = NULL` and 78 active rows with a `journeyDomain` do not match an active journey-template domain. [1] [2] [3]

The evidence shows several competing navigation contracts: the managed taxonomy, a divergent in-repository fallback array, a legacy seed fragment, a hard-coded top-level application registry, hard-coded global breadcrumbs, and a separate Business Directory ecosystem catalog. These contracts are not interchangeable. The loss of a richer desktop Browse presentation is traceable to the removal of the prior `BrowseMenu` in commit `6dbbc0c`; that removed menu had a two-column desktop hierarchy and a `/knowledge` “View all” handoff, while the surviving drawer routes selected leaves to `/navigate?q=…`. [4] [5]

> **Audit conclusion:** the managed `public.taxonomy_categories` table is the strongest candidate to become the canonical Universal Browse hierarchy because it already stores slugs, parent links, display metadata, ordering, query hints, and personalization references. It must not be declared the complete destination authority until its parent integrity, destination metadata, and downstream mapping gaps have been reviewed and explicitly approved.

| Verified managed taxonomy metric | Result | Meaning |
|---|---:|---|
| Rows in `taxonomy_categories` | 199 | Managed hierarchy exists. |
| Active rows | 187 | Rows eligible for current Browse runtime. |
| Reachable from active roots | 184 | Three active nodes are not renderable from the active root hierarchy. |
| Active roots | 17 | Current top-level Browse domains. |
| Active rows with destination metadata | 0 | There is no stored route/profile/service resolver contract. |
| Active rows with an example query | 149 | The current drawer has query-based guidance for most, but not all, active rows. |
| Active rows whose journey-domain lacks an active template domain | 78 | A domain label cannot be assumed to resolve to a journey. |

## Evidence and preservation rules

This audit did not execute any migration, seed, DML, DDL, route edit, RLS change, or deployment operation. All managed-database reads used bounded `SELECT` queries. The current audit baseline is repository commit `e7485b8`; the only working-tree change at baseline was the audit tracker entry. The immediately preceding correction had already removed the unrequested “All Categories explorer” callout and restored the existing drawer behavior.

| Evidence source | What it establishes | Status |
|---|---|---|
| Managed `taxonomy_categories` metadata and bounded reads | Current hierarchy, active state, child structure, reachability, metadata coverage | Verified |
| `drizzle/schema.ts` | Schema supports parent-child navigation, aliases, search terms, and future navigation metadata | Verified |
| `server/routers/taxonomy.ts` | Runtime database-first API and in-memory fallback behavior | Verified |
| `client/src/components/TaxonomyNav.tsx` | Current drawer rendering, personalization, recursive expansion, and destination handoff | Verified |
| `client/src/components/AppLayout.tsx` | Desktop and mobile mounts of the shared drawer plus a separate route registry | Verified |
| `NavigationUtilityBar.tsx` | Global breadcrumbs are currently route-table based, not taxonomy-derived | Verified |
| Repository history | Earlier BrowseMenu behavior and later removal | Verified |
| Business Directory ecosystem files | Separate directory taxonomy, search, filters, and breadcrumb contract | Verified |

## Navigation forensic map

| Element | Current location | Database source | API source | Frontend source | Status | Root cause / gap | Approval-gated restoration action |
|---|---|---|---|---|---|---|---|
| Universal Browse entry | Shared header and mobile sheet | None directly | None directly | `AppLayout.tsx` opens `TaxonomyNav` | Working | The entry surface is separate from the route registry and long-menu ribbon. | Preserve existing entry; bind future behavior to the approved canonical resolver only. |
| Browse hierarchy | `public.taxonomy_categories` | `slug`, `parentSlug`, ordering, labels, query/domain fields | `taxonomy.list` / `listTaxonomy` | `TaxonomyNav.tsx` builds a client tree | Partially working | Three active children have inactive parent `transport-travel`; active tree therefore reaches 184/187 rows. | Review whether to reactivate, relocate, or deactivate the three children; do not infer a new parent. |
| Drawer search | Browse drawer | `taxonomy_categories` labels/descriptions/example queries | `taxonomy.search` | `TaxonomyNav.tsx` | Working with limited semantics | Search returns taxonomy rows but sends selection through query navigation, not a canonical destination resolver. | Add only approved resolver behavior after target mapping is established. |
| Terminal-node destination | `/navigate?q=` | `exampleQuery` and `journeyDomain` | `taxonomy.recordAccess`; current routing is client-side | `TaxonomyNav.handleSelect` | Partially working | Destination is a query heuristic. 38 active rows lack `exampleQuery`; 78 journey-domain labels have no active journey-template match; all `navigationMetadata` is null. | Establish explicit typed destination metadata and validation rules through a separately approved migration/governance package. |
| Parent navigation | Expand/collapse only | `parentSlug` | Flat list returned to client | Recursive `CategoryItem` | Partially working | Parent rows expand but do not expose a stable parent page or taxonomy breadcrumb. | Define approved parent-category route semantics before changing parent clicks. |
| Browse breadcrumbs | Global utility bar and directory pages | None | None | `NavigationUtilityBar.tsx`; `CKMBreadcrumb`; directory breadcrumbs | Fragmented | Global breadcrumb table is hand-written; directory uses another ecosystem-specific builder; neither derives from `parentSlug`. | Add an adapter only after canonical hierarchy and target route rules are approved. |
| Desktop Browse presentation | Header drawer | Same as taxonomy row source | Same taxonomy API | `TaxonomyNav` full variant | Working, but differs from historical richer menu | Historical two-column BrowseMenu was deleted in `6dbbc0c`; current drawer retained recursion but changed destination semantics. | Design restoration should use the current managed tree, not blindly resurrect the deleted component. |
| Mobile Browse presentation | Mobile sheet | Same as desktop | Same taxonomy API | Mobile mounts `TaxonomyNav` in shared shell | Working, same data contract | Mobile and desktop share source, but not a confirmed identical information architecture. | Test the approved canonical tree in both layouts once restored. |
| User pins and recents | Browse drawer | `taxonomy_user_pins`, `taxonomy_user_recents` | Protected taxonomy procedures | `TaxonomyNav.tsx` | Working if authenticated | No foreign keys are defined in the examined TypeScript schema; stale slug handling is only indirect. | Preserve user personalization; add integrity policy only with separate schema approval. |
| Universal application menu | Header, Explore HAKI ribbon, mobile menu | None | None | `NAV_CONFIG` in `AppLayout.tsx` | Separate contract | Hard-coded platform destinations are not generated from Browse taxonomy. | Keep it distinct; map it to canonical Browse only where an approved relationship exists. |
| Global search | Header `/search?q=` and other local searches | Multiple stores | Universal search and intent APIs | `GlobalSearchTrigger`, `UniversalSearch`, desktop dock | Fragmented | Search endpoints and result types are not one Browse resolver. | Document a resolver boundary before any unification. |
| Business Directory explorer | `/directory/explore` | `business_profiles` and directory data | Directory-specific queries | `BusinessDirectoryExplore`, `BusinessDirectorySearch` | Separate, working ecosystem | `ECOSYSTEMS` is a hard-coded directory catalog; it is not a taxonomy child tree. | Preserve its routes, announcement/badge behavior, filters, and profiles; do not merge it into Browse without verified mappings. |
| Organization intelligence/profile | Existing business and organization routes | 621 business profiles; 34 CKM organisations | Directory/profile APIs | `BusinessProfile`, organization pages | Existing but unlinked | Taxonomy has no stored organization/profile mapping. | Treat any Browse → organization link as “destination mapping missing” until backed by authoritative data. |
| Knowledge and journey surfaces | `/knowledge`, `/navigate`, journey routes | Knowledge and journey tables | Feature-specific procedures | Dedicated page components | Existing but not taxonomy-owned | Old BrowseMenu’s `/knowledge?category=` handoff was removed; current taxonomy has no category-to-knowledge contract. | Do not recreate a knowledge/category association without an approved source relationship. |

## Verified current hierarchy

The following is the **managed active root hierarchy**, not a newly authored taxonomy. The roots are ordered from the managed table. Child counts are active rows grouped by `parentSlug`; they show directly linked children, not a claim that every child resolves to a destination.

| Root slug | Managed label | Direct active children | Notes |
|---|---|---:|---|
| `legal-disputes` | Legal Disputes & Justice | 20 | Contains verified second- and third-level court/tribunal branches. |
| `housing-land` | Housing, Land & Property | 14 | Has multiple similarly named land/tenancy entries; no consolidation was performed. |
| `business-registration` | Business Registration & Trade | 9 | Includes a nested company-registration branch. |
| `healthcare-access` | Healthcare Access & SHA | 10 | Includes a nested hospital-finding branch. |
| `education-training` | Education & Higher Learning | 14 | Includes a nested university-admission branch. |
| `employment-labor` | Employment & Labour Rights | 14 | Contains several employment and pension-related nodes. |
| `civil-registration` | Civil Registration & Passports | 11 | Contains identity and civil-record nodes. |
| `tax-compliance` | Tax & Revenue Compliance | 7 | Includes a nested tax-filing branch. |
| `family-matters` | Family Matters & Protection | 5 | Has no audited destination metadata. |
| `consumer-rights` | Consumer Protection & Standards | 3 | Has no audited destination metadata. |
| `emergencies` | Emergencies | 21 | Includes a nested emergency-contact branch. |
| `transport` | Transport & NTSA | 7 | Separate active root in current managed table. |
| `agriculture` | Agriculture & Environment | 2 | Has direct managed children. |
| `opportunities` | Opportunities | 2 | Has direct managed children. |
| `find-services` | Find Services Near Me | 3 | Has direct managed children. |
| `organisations` | Organisations & Contacts | 2 | No verified taxonomy-to-profile mapping. |
| `laws-guides` | Laws, Rights & Guides | 2 | Existing knowledge route is not a verified taxonomy-target relation. |

### Explicitly classified gaps

| Classification | Verified item | Evidence-based interpretation | Required source before repair |
|---|---|---|---|
| Active child; inactive parent | `transport-ntsa`, `transport-driving-lic`, `transport-immigration` | These three children reference existing but inactive `transport-travel`; they are absent from the active-root traversal. | Owner decision on parent lifecycle or authoritative replacement relationship. |
| Route exists; navigation connection missing | Existing Business Directory explorer and organization profiles | Routes and profile data exist, but taxonomy rows have no stored route/profile metadata. | Approved mapping source between taxonomy slugs and directory/profile targets. |
| Data node exists; destination mapping missing | All 187 active taxonomy rows | `navigationMetadata` is null for every active row. | An approved destination schema/contract. |
| Query route exists; deterministic target missing | 149 taxonomy rows with `exampleQuery` | Current query routing is guidance-oriented, not proof of a terminal target. | Resolver rules and validation criteria. |
| Potential duplicate / semantic overlap | Examples include similarly labeled education, health, land, and employment nodes | Similar labels were observed; this audit does not decide which is canonical. | Content-owner review or a governed deduplication source. |
| Separate hierarchy, not a missing Browse child | Business Directory `ECOSYSTEMS` | It is a distinct hard-coded organization ecosystem catalog with its own filters and breadcrumbs. | Explicit crosswalk if it is to appear under Universal Browse. |

## Root-cause analysis

The evidence supports a multi-cause explanation, rather than a single missing route.

First, **the hierarchy is stored in several independently maintained representations**. The managed table contains 187 active nodes and 17 roots. The runtime fallback array describes itself as a canonical seed/fallback, but its root taxonomy uses a different set of names and slugs such as `identity`, `law-rights`, `health`, `business`, and `land-housing`. The legacy SQL seed contains only ten top-level rows. Therefore, any database failure, empty result, seed action, or UI refactor can surface a different taxonomy without a migration being run. [2] [3] [6] [7]

Second, **current Browse is an exploration drawer, not a route resolver**. The runtime router returns a flat active list and the client rebuilds the tree. The client expands parents but sends selectable leaves to `/navigate?q=exampleQuery-or-label`. That deliberately avoids a direct category detail URL, a stored service target, or a stored organization target. It explains why hierarchy can be visible while users cannot retain a true category breadcrumb or deep link. [2] [3]

Third, **historical presentation and current routing diverged**. Commit `6dbbc0c` removed a database-backed `BrowseMenu` with desktop hover selection, a two-column layout, and a “View all” `/knowledge` handoff. The surviving `TaxonomyNav` did not restore that route contract; it uses query-based Navigate handoff. The historical component is evidence of user-facing behavior, not proof that `/knowledge?category=` is the canonical future route. [5]

Fourth, **downstream surfaces have separate taxonomies**. `NAV_CONFIG` controls platform navigation, `NavigationUtilityBar` defines global trails manually, and the Business Directory uses `ECOSYSTEMS` with its own filters and breadcrumbs. The latter must retain its profiles, announcements, notifications, search, filters, and existing routes, but it cannot safely be made a Universal Browse child without a verified crosswalk. [8] [9] [10]

## Managed-data and security observations

The managed taxonomy table supports hierarchy but does not enforce the active-parent invariant: active children can remain under inactive parents. The audit measured three such rows. The schema also carries no foreign-key relation between `parentSlug` and `slug` in the examined Drizzle declaration, so parent integrity is application/governance dependent. [1] [6]

Separately, the managed Supabase table inventory returned a **critical advisory** that Row Level Security is disabled on 120 public tables, including `taxonomy_categories`, personalization tables, directory data, journeys, and notices. This pre-existing security finding is **outside this Browse audit**. No remediation SQL was run; enabling RLS without reviewed policies could break live access.

## Approval-gated restoration options

No option below has been implemented. They are sequenced to avoid fabricated nodes or silent route rewrites.

| Stage | Proposed bounded action | Data / schema impact | Acceptance gate |
|---|---|---|---|
| A. Govern the source | Explicitly designate `taxonomy_categories` as the Universal Browse hierarchy source and define fallback precedence. | Code-only initially; no automatic row change. | Owner approval of source-of-truth policy. |
| B. Repair proven integrity gaps | Decide treatment for the three children under inactive `transport-travel`; retain evidence of the chosen policy. | Potential managed-data change; requires separate approval. | No active node is unreachable from active roots. |
| C. Add destination contract | Define typed, validated targets for journey, knowledge, service, directory, organization, external, and query-guidance destinations. | Likely schema/migration plus data-governance work; requires separate approval. | Every published terminal node has exactly one verified destination or an explicit “source required” status. |
| D. Build hierarchy routes | Add canonical category/deep-link routes and taxonomy-derived breadcrumbs. | Code-only after C, except any approved destination metadata. | Parent, sibling, back, and deep-link behavior uses the same hierarchy. |
| E. Integrate existing systems | Add only approved crosswalks to the Directory, organisation profiles, CKM, services, knowledge, and journeys. | Depends on a verified mapping source. | No duplicate profile system; existing directory routes and features remain intact. |
| F. Protect against regression | Add database, API, route, desktop, and mobile tree-contract tests. | Code-only. | Future navigation edits fail tests if they bypass the approved hierarchy. |

## Required decision before implementation

Please confirm the following before any implementation phase begins:

1. **Source policy:** Should `public.taxonomy_categories` be designated as the canonical Universal Browse hierarchy, with the shared fallback retained only for database-unavailable operation and not allowed to silently replace managed data?
2. **Transport gap:** For the three active children of inactive `transport-travel`, should the next scope be limited to producing a data-change proposal, or should they remain reported-only pending your source decision?
3. **Destination governance:** Do you approve a separate proposal for a typed destination mapping contract, or should Browse remain query-guidance-only until the target mappings are supplied?
4. **Directory integration:** Should the Business Directory remain a preserved separate system until a business-owned crosswalk is provided, or do you have an authoritative mapping source to evaluate?

## Fabrication check

**Confirmed:** This audit created no category, relationship, route, organization, profile, service, journey, seed, database row, schema, migration, or mapping. Missing or ambiguous relationships are classified as gaps rather than inferred.

## References

[1]: file:///home/ubuntu/.mcp/tool-results/2026-08-13_21-44-01.825756968_supabase_execute_sql_3f848819.json "Managed taxonomy reachability audit"
[2]: file:///home/ubuntu/haki-navigator/client/src/components/TaxonomyNav.tsx "Taxonomy drawer runtime"
[3]: file:///home/ubuntu/haki-navigator/server/routers/taxonomy.ts "Taxonomy tRPC router"
[4]: file:///home/ubuntu/terminal_full_output/2026-08-13_21-45-50_83291_6044.txt "Universal Browse repository history"
[5]: file:///home/ubuntu/terminal_full_output/2026-08-13_21-46-03_335423_6044.txt "Removed BrowseMenu diff"
[6]: file:///home/ubuntu/haki-navigator/drizzle/schema.ts "Drizzle taxonomy schema"
[7]: file:///home/ubuntu/haki-navigator/shared/taxonomyData.ts "Shared taxonomy fallback"
[8]: file:///home/ubuntu/haki-navigator/client/src/components/AppLayout.tsx "Application navigation shell"
[9]: file:///home/ubuntu/haki-navigator/client/src/components/NavigationUtilityBar.tsx "Global breadcrumb utility"
[10]: file:///home/ubuntu/haki-navigator/client/src/lib/ecosystemIntelligence.ts "Business Directory ecosystem catalog"
