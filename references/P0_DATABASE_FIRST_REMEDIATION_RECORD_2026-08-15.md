# P0 Database-First Remediation Record

**Status:** Implemented and verified on 15 August 2026.

## Delivered scope

The P0 remediation removes runtime static and seed fallback behavior from public notices, CKM, journeys, the Business Directory, and civic polls. The updated production paths either return records from the canonical PostgreSQL/Supabase data layer or present an explicit empty, not-found, or temporarily-unavailable state. They do not silently replace missing information with a demonstration, sample, static catalogue, or alternate organization record.

| Workstream | Canonical source | Implemented result |
|---|---|---|
| P0-B Notices | `notices`, `notice_sources`, reads, saves, versions, review events, and subscriptions | Database-only listing, detail, save/read, source, and administration procedures; removed embedded sources and notices. |
| P0-C CKM | `ckm_*` tables | Database-only list, detail, search, and administrator upsert procedures; removed all `server/seeds/ckm` response fallback imports. |
| P0-D Journeys | `journey_templates`, `journey_nodes`, and `fee_synchronization_logs` | Database-only template, variant, intent, and fee-status behavior; removed embedded journey templates and static fee schedule results. |
| P0-E Directory | `business_profiles` and canonical router query contract | Rebuilt landing and search surfaces from database responses; removed static organization catalogues, named defaults, fabricated ratings, and static county/category lists. |
| P0-A Civic polls | `civic_polls`, responses, receipts, aggregates, subscriptions, and identity verifications | Applied existing additive migration `0023_civic_polls_and_surveys.sql`, implemented database-backed procedures, and documented verified-source intake requirements. |

## Civic-poll migration and data state

The approved additive migration was applied to the managed HAKI Navigator Supabase PostgreSQL project. It provides `civic_polls`, `civic_poll_responses`, `civic_poll_receipts`, `civic_poll_aggregates`, and `civic_poll_notification_subscriptions`. Managed-database verification found all five tables and **zero civic-poll records**. No poll was invented, seeded, or otherwise introduced because no source-verified intake record was available.

The intake requirements for future records are preserved in `references/CIVIC_POLL_VERIFIED_SOURCE_INTAKE.md`. A future publisher must supply an official issuer, source URL, source capture, verification status, close time, jurisdiction, question, options, and release authorization before an administrator creates a poll record.

## Verification

The visual check confirmed database-derived categories and profiles in the directory, a truthful zero-poll state in `/polls`, and no sample poll selected in the participation hub. P0 source guards prevent reintroduction of the removed static fallbacks. `pnpm check` passes, and the complete regression suite passes with **49 test files and 390 tests**.

## Deferred work

The P0 scope does not change the separately audited P1 areas, including broader CIPE consultation content, emergency data, Phase 5 metric fallbacks, RLS policy implementation, or managed runtime configuration. RLS remains disabled on the already reported public-table set and requires a separately approved policy rollout.
