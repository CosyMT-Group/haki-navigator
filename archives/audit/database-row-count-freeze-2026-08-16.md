# Database Row-Count Freeze Record

**Date:** August 16, 2026  
**Source:** User-provided audited database result (`pasted_content_17.txt`)  
**Purpose:** Preserve the reported exact current row counts as a read-only baseline for future database-first verification.

> This document records the user-provided audit result. It does not modify the database, schema, migrations, runtime configuration, seeds, or application code.

| Table | Exact current row count |
|---|---:|
| accessibility_reports | 0 |
| action_completions | 8 |
| active_journeys | 7 |
| aggregate_publications | 0 |
| business_announcements | 1 |
| business_claims | 0 |
| business_content_provenance | 3 |
| business_documents | 0 |
| business_feedback | 0 |
| business_inquiries | 0 |
| business_locations | 1 |
| business_media | 0 |
| business_moderation_events | 0 |
| business_profile_saves | 0 |
| business_profile_staging_batches | 1 |
| business_profile_staging_records | 9 |
| business_profiles | 622 |
| business_responses | 0 |
| business_service_offerings | 39 |
| civic_poll_aggregates | 0 |
| civic_poll_notification_subscriptions | 0 |
| civic_poll_receipts | 0 |
| civic_poll_responses | 0 |
| civic_polls | 0 |
| ckm_administrative_areas | 47 |
| ckm_analytics_records | 0 |
| ckm_appeals | 0 |
| ckm_cases | 0 |
| ckm_complaints | 0 |
| ckm_contacts | 92 |
| ckm_entity_performance_rankings | 0 |
| ckm_jurisdictions | 1 |
| ckm_knowledge_articles | 28 |
| ckm_laws | 57 |
| ckm_life_events | 15 |
| ckm_locations | 24 |
| ckm_notifications | 0 |
| ckm_offline_packs | 5 |
| ckm_organisations | 34 |
| ckm_services | 17 |
| ckm_verification_records | 0 |
| ckm_workflow_steps | 165 |
| ckm_workflows | 15 |
| consultation_audit_events | 0 |
| consultation_questions | 2 |
| consultations | 3 |
| conversation_messages | 52 |
| correction_requests | 0 |
| delegations | 0 |
| dummy_invariant_constraints | 0 |
| emergency_contacts | 8 |
| feedback | 15 |
| founder_workspaces | 1 |
| household_members | 3 |
| human_intent_mappings | 250 |
| human_intents | 46 |
| inclusion_profiles | 2 |
| inclusive_content_variants | 0 |
| institution_county_offices | 16 |
| institution_responses | 0 |
| institutions | 46 |
| journey_nodes | 110 |
| journey_templates | 18 |
| knowledge_governance_logs | 2 |
| metric_observations | 2 |
| moderation_reports | 0 |
| national_relationship_graph | 22 |
| notice_reads | 0 |
| notice_review_events | 0 |
| notice_saves | 0 |
| notice_sources | 17 |
| notice_tags | 15 |
| notice_versions | 0 |
| notices | 20 |
| official_documents | 13 |
| offline_response_records | 0 |
| opportunities | 10 |
| ops_ai_learning_events | 0 |
| ops_ai_model_performance | 0 |
| ops_analytics_snapshots | 0 |
| ops_change_intelligence | 0 |
| ops_citizen_experiences | 13 |
| ops_entity_status | 0 |
| ops_quality_scores | 0 |
| ops_recommendations | 0 |
| ops_service_performance | 0 |
| ops_signals | 0 |
| ops_status_history | 0 |
| organization_announcement_events | 0 |
| participation_responses | 0 |
| partner_locations | 7 |
| partner_reviews | 0 |
| partner_services | 11 |
| pcp_announcements | 5 |
| pcp_config | 20 |
| pcp_config_history | 0 |
| pcp_experiment_events | 0 |
| pcp_experiment_variants | 0 |
| pcp_experiments | 0 |
| pcp_feature_flags | 2 |
| pcp_flag_history | 0 |
| pcp_kill_switches | 0 |
| platform_feedback | 0 |
| platform_notifications | 0 |
| resource_categories | 5 |
| resource_tags | 0 |
| resources | 10 |
| resources_to_tags | 0 |
| response_answers | 0 |
| response_receipts | 0 |
| roadmap_stages | 8 |
| roadmap_tasks | 48 |
| search_schema | 0 |
| security_architecture | 0 |
| service_catalogue | 31 |
| service_metric_definitions | 15 |
| service_partners | 5 |
| service_quality_scores | 10 |
| spatial_ref_sys | 8500 |
| stage_gates | 7 |
| support_tickets | 0 |
| task_evidence | 8 |
| taxonomy_categories | 199 |
| taxonomy_user_pins | 0 |
| taxonomy_user_recents | 17 |
| test_table | 0 |
| ticket_messages | 0 |
| user_archetype_journey_mappings | 78 |
| user_archetypes | 57 |
| users | 2 |
| verification_requests | 0 |
| workspace_audit_events | 52 |
| workspace_members | 1 |

## Preservation Constraints

Future work must treat this record as a baseline only. It must not be interpreted as authorization to insert, delete, update, migrate, seed, or reconcile any database records. Any future database change requires a separate explicit scope and verification against the canonical managed database.

## Notable Baseline Facts

The audited result reports 622 `business_profiles`, 39 `business_service_offerings`, 20 `notices`, 17 `notice_sources`, 199 `taxonomy_categories`, 18 `journey_templates`, 110 `journey_nodes`, 34 `ckm_organisations`, 28 `ckm_knowledge_articles`, 15 `ckm_workflows`, and 0 published civic-poll records in the listed civic-poll tables.

This record is documentation only and is not a substitute for a fresh read-only query when validating future changes.

> **Freeze status:** The repository baseline is frozen with this audit record. No database state has been changed by this freeze operation.
