# HAKI Navigator — Phase 4 foreign-key reconciliation

**Date:** 2026-12-10  
**Scope:** Compare simple inline Drizzle `.references(() => target.column)` declarations in `drizzle/schema.ts` against live public-schema PostgreSQL foreign-key column mappings. Read-only.

## Results

- 251 Drizzle table declarations were parsed.
- 189 simple inline foreign-key references were extracted.
- **All 189/189 extracted inline references have a matching live PostgreSQL foreign key.**
- Live public schema has 207 validated FK constraints/column mappings.
- 18 live FK mappings were not represented by the extracted simple inline references.

The 18 unmatched live FK mappings are:

| Child table | Column | Parent table | Parent column |
|---|---|---|---|
| `advertisement_payments` | `advertisementId` | `advertisements` | `id` |
| `advertisement_payments` | `couponId` | `advertisement_coupons` | `id` |
| `advertisement_payments` | `planId` | `advertisement_plans` | `id` |
| `business_announcements` | `businessProfileId` | `business_profiles` | `id` |
| `business_profile_staging_records` | `batch_id` | `business_profile_staging_batches` | `batch_id` |
| `cipe_memoranda` | `consultationId` | `consultations` | `id` |
| `civic_polls` | `researchProjectId` | `civic_research_projects` | `id` |
| `communications` | `fallbackForId` | `communications` | `id` |
| `found_person_cases` | `mergedIntoId` | `found_person_cases` | `id` |
| `jurisdiction_administrative_levels` | `parentId` | `jurisdiction_administrative_levels` | `id` |
| `missing_person_cases` | `mergedIntoId` | `missing_person_cases` | `id` |
| `organization_jurisdictional_presences` | `parentPresenceId` | `organization_jurisdictional_presences` | `id` |
| `organizations` | `globalParentOrganizationId` | `organizations` | `id` |
| `participation_responses` | `consultationId` | `consultations` | `id` |
| `response_answers` | `questionId` | `consultation_questions` | `id` |
| `response_answers` | `responseId` | `participation_responses` | `id` |
| `response_receipts` | `responseId` | `participation_responses` | `id` |
| `udre_condition_groups` | `parentGroupId` | `udre_condition_groups` | `id` |

These are **live, validated relationships**, not broken foreign keys. The extraction covers direct column-level `.references()` declarations; it does not fully parse Drizzle table-level `foreignKey(...)` callback definitions. Some unmatched links may be declared in table-level callbacks, while others may be migration-added or belong to live tables outside the current Drizzle model. The 18 therefore require source-level classification before changing schema code.

## Important separate gap

The 20-table `uoi_*` family has **zero foreign keys** and is not represented in Drizzle. It has live draft organization subjects, evidence, source authorities and governance events. These logical links were checked for current orphans and none were found in the inspected subset, but PostgreSQL does not enforce those relationships. Treat UOI as a separate canonical-model reconciliation project; do not delete or merge its records automatically.

## Conclusion

The FK check is positive for all simple inline Drizzle references: every one is represented in live PostgreSQL. The remaining task is to account for the 18 extra live relationships and model/validate the UOI relationships. All 207 live public foreign keys were validated by PostgreSQL; this does not prove all business-level relationships are complete.

No production schema or data was modified during this phase.
