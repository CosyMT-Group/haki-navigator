# Phase 4 Database-First Remediation Record

**Status:** Completed on 15 August 2026

## Implemented scope

The approved remediation removes all production uses of `SAMPLE_BUSINESSES` and the legacy static Phase 4 catalogue records. `server/seeds/businesses.ts` remains a test and isolated-development fixture only; no production router imports or reads it. Unknown organization slugs now produce a `NOT_FOUND` response rather than resolving to an index-zero or Muthokinju record.

The Phase 4 profile router now obtains offerings, locations, documents, media, announcements, contacts, colors, and verification state only from the canonical PostgreSQL data layer. The profile UI passes those typed response arrays to the products/services, locations, documents, and communication panels. Each panel has a loading path through the profile query and an explicit unavailable state when no organization-scoped, eligible record exists. It never substitutes another organization’s information.

The legacy notification router was consolidated into database-only procedures. Announcement detail, engagement events, and analytics now require a persisted `business_announcements` row and write/read `organization_announcement_events` durably. Test coverage creates isolated canonical announcements instead of relying on static sample IDs.

## Additive migration contract

| Migration | Purpose | Data treatment |
|---|---|---|
| `0031_database_first_organization_catalogue.sql` | Adds missing offering metadata, `business_locations`, `business_documents`, `business_media`, `business_content_provenance`, and `business_inquiries`. | Additive only; no existing table, row, or column is deleted. |
| `0032_database_first_organization_catalogue_data.sql` | Copies existing KCB, Safaricom, and Muthokinju profile products, services, branch locations, and official-website provenance into normalized records. | Insert-only and guarded by `NOT EXISTS`; no new organization facts are fabricated. |

The live Supabase PostgreSQL migration was applied through the managed Supabase project. The platform-managed schema command remains connected to a legacy TiDB service and was not used for the PostgreSQL change. Automatic Drizzle generation remains blocked by an existing snapshot-parent collision in the legacy migration ledger; the reviewed, versioned migration files are therefore preserved as the authoritative additive change set and were applied with the managed PostgreSQL migration endpoint.

## Verification results

The canonical record check confirmed independently scoped normalized catalogue data for KCB, Safaricom, and Muthokinju. KCB has four offerings and one provenance record; Safaricom has nine offerings and one provenance record; Muthokinju has six offerings, one location, and one provenance record. A zero location or document count is rendered as unavailable rather than filled with a static fallback.

Focused fallback, unavailable-state, and cross-organization isolation regressions pass. The complete suite passes with **48 test files and 387 tests**. Desktop verification confirms that the three profiles keep their own identity, colors, offers, contacts, and organization-scoped communication state.

## Security follow-up outside this approval

The Supabase project reports that Row Level Security is disabled for 122 public tables, including organization tables. No RLS policy or grant was changed in this remediation because enabling RLS without a reviewed access-policy set would alter live behavior. This remains a separately approved security-governance action.
