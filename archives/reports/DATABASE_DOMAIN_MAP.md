# HAKI Navigator — Database Domain Map

**Stage 3, Phase 1 (Database Canonicalization) deliverable.** Classifies every major `public`-schema table per §6's categories (CANONICAL / EXTENSION / RELATIONSHIP / REFERENCE / DERIVED / EVENT / AUDIT / CACHE / SEARCH INDEX / INGESTION / LEGACY / DEPRECATED), grouped by §8's domain list. Row counts as of 2026-08-24, live query. Extends `CANONICAL_DATA_MODEL.md` (which covers only the organization-identity domain) to the other 41 domains.

## Organizations / Businesses / Institutions / Government

Fully covered by `CANONICAL_DATA_MODEL.md`. Summary: `organizations` (3,358, CANONICAL) → `business_profiles` (3,278), `institutions` (46), `ckm_organisations` (34) — all EXTENSION. `organization_sector_taxonomy` (415, REFERENCE). `business_service_offerings`, `organization_capabilities` (RELATIONSHIP). `business_claims`, `business_moderation_events`, `organization_announcement_events`, `business_inquiries`, `business_profile_saves` (EVENT). `business_content_provenance` (2,661 rows — REFERENCE/provenance, real and populated). `business_profile_staging_batches`/`records` (INGESTION, real — used by the population-batch workflow `notes.md` §1 documents).

## ⚠️ New finding: `uoi_*` — 20 tables, real DDL, effectively orphaned

`uoi_organization_subjects`, `uoi_external_identifiers`, `uoi_source_links`, `uoi_jurisdiction_scopes`, `uoi_evidence_items`, `uoi_assertions`, `uoi_governance_events`, `uoi_classification_assignments`, `uoi_contact_points`, `uoi_extension_assignments`, `uoi_extension_definitions`, `uoi_legal_entities`, `uoi_locations`, `uoi_operating_units`, `uoi_organization_relationships`, `uoi_service_offerings`, `uoi_identity_mappings`, `uoi_evidence_reviews`, `uoi_source_authorities`, `uoi_source_authority_events`.

- **Zero references anywhere in `server/`** (checked directly, not inferred).
- **Zero representation in `drizzle/schema.ts`** — real, live Postgres tables the ORM doesn't know exist. This is a genuine schema/ORM drift, the exact condition §27 asks to close.
- **No local migration file** created them — applied directly to Supabase at some point, never committed to the repo (a process gap in itself).
- **Not claimed by either console's `notes.md` section.** Section 1 (organization identity/governance owner) documents `organizations`/`governance.ts`/UDRE work in detail and never mentions `uoi_*`.
- Almost entirely empty: only 5 of 20 tables have any rows (`uoi_organization_subjects`=2, `uoi_evidence_items`=4, `uoi_governance_events`=6, `uoi_source_authorities`=4, `uoi_source_authority_events`=4).
- The name ("Universal Organization Identity") and shape (subjects/evidence/assertions/source-authorities/governance-events) strongly suggest this was an earlier or parallel attempt at the same identity-evidence problem Stage 1/2 already resolved with the simpler, now-canonical `organizations` spine — i.e. a small-scale instance of the exact same "stalled parallel architecture" pattern Stage 1 found at the ~39-schema scale, just this time inside `public`.

**Not classified as LEGACY unilaterally here** — per the directive's own rule (never assume empty means obsolete, never guess at another stream's WIP) and this session's own shared-repo discipline, this is flagged in `notes.md` for both consoles rather than acted on. If confirmed genuinely orphaned, the correct fix is documentation + a formal "superseded, not connected" record (same disposition as the Stage 1 dormant constellation), not deletion.

## Services / Service Providers

`business_service_offerings` (39, RELATIONSHIP), `business_offering_requirements` (0, RELATIONSHIP, unpopulated), `service_partners` (5, RELATIONSHIP, 0% linked — known gap, `notes.md` §1), `service_catalogue` (31, REFERENCE), `service_metric_definitions` (15, REFERENCE), `service_quality_scores` (10, DERIVED), `capabilities` (17, REFERENCE, Emergency-specific), `ckm_services` (17, CANONICAL within CKM knowledge domain).

## Locations / Facilities

`business_locations` (1, EXTENSION — thin, not broken, `CANONICAL_DATA_MODEL.md` §7), `partner_locations` (7, EXTENSION), `institution_county_offices` (16, EXTENSION), `ckm_locations` (24, REFERENCE), `ckm_administrative_areas` (47, REFERENCE), `uoi_locations` (0, see orphaned-`uoi_*` finding above).

## Contacts

`emergency_contacts` (8, REFERENCE — real Kenyan hotlines), `ckm_contacts` (92, REFERENCE), `uoi_contact_points` (0, see `uoi_*` finding). No separate general-purpose organization-contacts table — contact fields live directly on `organizations`/`business_profiles` (`CANONICAL_DATA_MODEL.md` §2).

## Partners

`partner_locations` (7), `partner_services` (11), `partner_reviews` (0) — all RELATIONSHIP/EXTENSION off `service_partners`.

## Taxonomy

`taxonomy_categories` (199, REFERENCE — citizen-situation taxonomy), `organization_sector_taxonomy` (415, REFERENCE — organization-sector taxonomy, deliberately separate per `CANONICAL_DATA_MODEL.md` §2), `taxonomy_user_pins` (0, EVENT), `taxonomy_user_recents` (17, EVENT/CACHE).

## Human Intents / Journeys / Workflow

`human_intents` (46, CANONICAL), `human_intent_mappings` (250, RELATIONSHIP), `user_archetypes` (57, REFERENCE), `user_archetype_journey_mappings` (78, RELATIONSHIP), `journey_templates` (18, CANONICAL), `journey_nodes` (110, CANONICAL — real branching graph), `active_journeys` (7, EVENT — live user progress), `ckm_workflows` (15, CANONICAL), `ckm_workflow_steps` (165, CANONICAL — the most populated single table in the entire non-organization domain set).

## Requirements / Documents / Forms / Fees

`business_offering_requirements` (0), `official_documents` (13, REFERENCE). No dedicated `forms`/`fees` tables were found as first-class entities — these currently live as fields/JSON within `ckm_workflow_steps` and `ckm_services` rather than normalized tables. Flagged as a real Phase 6 (Journeys/Services) candidate, not fixed in this pass — normalizing them prematurely without a concrete consumer would be exactly the "abstraction beyond what's needed" this project's own engineering standard warns against.

## Knowledge

`ckm_knowledge_articles` (28), `ckm_laws` (57), `ckm_life_events` (15), `ckm_jurisdictions` (1) — all CANONICAL, real, populated. `ckm_cases`, `ckm_complaints`, `ckm_appeals`, `ckm_verification_records`, `ckm_analytics_records`, `ckm_notifications`, `ckm_entity_performance_rankings` — all 0 rows, real schema, EVENT-type tables correctly empty until a citizen interaction occurs (§5 category E), not broken.

## Notices / Announcements

`notices` (20, CANONICAL — fixed this session, Stage 1-era), `notice_sources` (17, REFERENCE), `notice_tags` (15, REFERENCE), `notice_reads`/`notice_saves`/`notice_subscriptions` (EVENT, low counts — correct, these accumulate with usage), `notice_versions`/`notice_review_events` (0, AUDIT — correctly empty, no notice has been revised yet), `business_announcements` (2, CANONICAL — built this session).

## Emergency

Frozen ontology per Stage 3 §18 — not redesigned. `emergency_dimension_types` (18), `emergency_scenarios` (32), `capabilities` (17) — REFERENCE/CANONICAL vocabulary. `incidents`, `incident_subjects`, `incident_dimensions`, `response_actions`, `escalations`, `public_alerts`, `communications`, `missing_person_cases`, `found_person_cases`, `reunifications`, `institutional_reports` — all EVENT-type, correctly 0 rows (no real incidents have occurred; seeded vocabulary only, exactly as each table's own migration-time comment documents). Pathway/protocol/checklist layer (`pathways`, `protocols`, `checklists`, `pathway_stages`, `pathway_bindings` — config, populated; `pathway_instances`, `stage_instances`, `checklist_executions`, `question_answers` — EVENT, correctly empty).

## Trust / Evidence / Governance

`national_relationship_graph` (22), `knowledge_governance_logs` (2), `oic_decisions` (0) — real, wired per `notes.md` §1's governance.ts remediation. `uoi_evidence_items`/`uoi_assertions`/`uoi_evidence_reviews` — see the `uoi_*` finding above; this is where a *second*, unconnected evidence/trust model exists.

## Search

No dedicated search-index table exists in `public` (confirmed, matches Stage 1 §L's finding that Business Directory search is a live query, not an index). `search_schema` (public, 0 rows, 2 columns `id`/`query`) is a stray artifact — see "Housekeeping" below.

## AI / Analytics / Ops

`ops_citizen_experiences` (13, real) plus 10 more `ops_*` tables (`ops_entity_status`, `ops_status_history`, `ops_signals`, `ops_service_performance`, `ops_change_intelligence`, `ops_recommendations`, `ops_analytics_snapshots`, `ops_ai_model_performance`, `ops_quality_scores`, `ops_ai_learning_events`) — all 0 rows but real, wired (`server/routers/ops.ts`, covered by `opsPcpCanonicalTables.test.ts`). Correctly classified as EVENT/DERIVED tables that populate as the platform operates, not broken.

## Notifications / Communication

`platform_notifications` (0, EVENT — correctly empty until a notification fires; this session's own notification-architecture repair work confirmed the producer/consumer wiring is real). `conversation_messages` (52, EVENT, real usage).

## Users / Identity / Permissions

`users` (6, CANONICAL), `household_members` (3), `delegations` (0), `inclusion_profiles` (2), `inclusive_content_variants` (0), `accessibility_reports` (0) — all EXTENSION/EVENT off `users`.

## Governance / Feature Control

`pcp_config` (20), `pcp_announcements` (5), `pcp_feature_flags` (2) — REFERENCE/CANONICAL, real config, populated. `pcp_kill_switches`, `pcp_flag_history`, `pcp_experiments`, `pcp_experiment_variants`, `pcp_experiment_events`, `pcp_config_history` — 0 rows, EVENT-type, correctly empty (no flag has been toggled or experiment run yet).

## Audit

`workspace_audit_events` (52, real), `emergency_audit_events` (0, correctly empty — no pathway activity yet), `gov_audit_trail` (0, real per `governance.ts`, correctly empty), `consultation_audit_events` (0).

## Offline

No dedicated offline-sync table found in `public` beyond `ckm_offline_packs` (5, REFERENCE — pack definitions exist; sync-state/versioning machinery does not, matching Stage 3 §25's own observation that offline-first is UI-only today). Real gap, scoped to Phase 10, not fixed in this pass.

## Civic Participation (not in §8's list by name, but a real, populated domain)

`civic_polls` (2), `consultations` (3), `consultation_questions` (2) — CANONICAL, real. Response/receipt/aggregate tables (0 rows) — correctly empty until citizens respond.

## Housekeeping — 4 likely-stray artifacts (flagged, not removed)

`public.search_schema` (`id`, `query` — 0 rows), `public.test_table` (`id` only — 0 rows), `public.dummy_invariant_constraints` (`id`, `name` — 0 rows), `public.security_architecture` (`id`, `name` — 0 rows, **and this exact name collides with the real, populated `security_architecture` *schema*** from the Stage 1/2 dormant-constellation investigation — a different object at a different namespace level, a second instance of the same naming-collision risk `CANONICAL_DATA_MODEL.md` §4 already exists to prevent). All four look like scratch/test artifacts from an earlier exploratory pass — minimal schemas, generic names, zero code references, zero rows. Not removed here per the explicit prohibition on deleting based on inference; recorded as LEGACY candidates for a dedicated, separately-approved cleanup pass.

## Summary

Of the ~180 `public` tables, the large majority classify cleanly as CANONICAL/EXTENSION/REFERENCE (populated, real, wired) or EVENT (correctly empty pending real usage — not broken, per §5's own framework). Two genuine findings from this pass: the orphaned `uoi_*` cluster (20 tables, real but disconnected, flagged for the owning console rather than acted on unilaterally) and 4 likely-stray scratch tables (housekeeping candidates, not removed).
