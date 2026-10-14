-- Migration: 0042_deferred_fk_completion.sql
-- Source: DSS Part III (Cross-Schema Foreign Key Architecture), UERS
--         Chapter 53 (Trust Infrastructure Cross-Domain Relationships),
--         UERS Chapter 55 (Integration Cross-Domain Relationships),
--         UERS Chapter 56 (Security & Compliance Cross-Domain
--         Relationships), UERS Chapter 57/59 (Inheritance Hierarchy /
--         Relationship Type Catalog)
--
-- Purpose: Completes all remaining deferred foreign keys that could not
-- be wired at table-creation time because their target tables did not yet
-- exist. This is the final structural wiring migration in the UERS
-- chapter-ordered build sequence.
--
-- ORDERING NOTE: This migration MUST run after all domain schemas have
-- been created (0033–0041). It does not create new schemas or tables.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- DEFERRED FK: trust.trust_evidences ← non_repudiation.signature_validation_records
-- UERS Ch.53: "Signature Validation Record -(Many-to-One, RESTRICT)->
-- Trust Evidence: validation outcomes feed trust-dimension evidence."
-- Deferred because non_repudiation.schema did not exist when 0010 was
-- built. Completed now that both tables exist.
-- ----------------------------------------------------------------------------
ALTER TABLE trust.trust_evidences
    ADD COLUMN signature_validation_record_id UUID REFERENCES non_repudiation.signature_validation_records(id) ON DELETE RESTRICT;

CREATE INDEX idx_trust_evidences_sig_validation_id ON trust.trust_evidences (signature_validation_record_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.organizations ← data_sovereignty.geofencing_boundary_records
-- DSS Part III Ch.55: "data_sovereignty.geofencing_boundary_records.
-- organization_id (polymorphic) -> ckm.organizations, ON DELETE RESTRICT"
-- -- a direct, verified citation. Deferred because data_sovereignty did
-- not exist when 0006 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE data_sovereignty.geofencing_boundary_records
    ADD COLUMN organization_id UUID REFERENCES ckm.organizations(id) ON DELETE RESTRICT;

CREATE INDEX idx_geofencing_boundary_records_org_id ON data_sovereignty.geofencing_boundary_records (organization_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.services ← data_sovereignty.data_residency_rules
-- DSS Part III Ch.55: "data_sovereignty.data_residency_rules.service_id
-- (polymorphic) -> ckm.services, ON DELETE RESTRICT" -- a direct,
-- verified citation. Deferred because data_sovereignty did not exist when
-- 0006 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE data_sovereignty.data_residency_rules
    ADD COLUMN service_id UUID REFERENCES ckm.services(id) ON DELETE RESTRICT;

CREATE INDEX idx_data_residency_rules_service_id ON data_sovereignty.data_residency_rules (service_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: engagement.engagement_cases ← citizen_knowledge.citizen_submissions
-- UERS Ch.43 Governance Note: "Citizen-Contributed Knowledge submissions
-- may also originate through the Citizen Engagement pipeline (Chapter 21)"
-- -- implies a cross-domain reference. The Relationship Register does not
-- explicitly bullet this line, but the Governance Note's prose is strong
-- enough to warrant a nullable FK rather than leaving it entirely
-- unconnected. FLAGGED as inferred from Governance Note prose rather
-- than a verbatim Relationship Register bullet.
-- ----------------------------------------------------------------------------
ALTER TABLE citizen_knowledge.citizen_submissions
    ADD COLUMN engagement_case_id UUID REFERENCES engagement.engagement_cases(id) ON DELETE SET NULL;

CREATE INDEX idx_citizen_submissions_engagement_case_id ON citizen_knowledge.citizen_submissions (engagement_case_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: analytics.analytical_metrics ← open_data.public_data_feeds
-- UERS Ch.47 Governance Note: "Public Data Feeds feed performance
-- signals into Chapter 24 (Analytics & Intelligence)" -- implies a
-- cross-domain reference. Same Governance Note inference pattern as
-- above; FLAGGED rather than silently added as a definitive FK.
-- ----------------------------------------------------------------------------
ALTER TABLE open_data.public_data_feeds
    ADD COLUMN analytical_metric_id UUID REFERENCES analytics.analytical_metrics(id) ON DELETE SET NULL;

CREATE INDEX idx_public_data_feeds_analytical_metric_id ON open_data.public_data_feeds (analytical_metric_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: integration.integration_endpoints ← open_data.ingress_source_registrations
-- UERS Ch.47: "Ingress Source Registration -(Many-to-One, RESTRICT)->
-- Integration Endpoint: every external open-data source resolves to a
-- registered platform interface." Deferred because open_data did not
-- exist when 0020 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE open_data.ingress_source_registrations
    ADD COLUMN integration_endpoint_id UUID REFERENCES integration.integration_endpoints(id) ON DELETE RESTRICT;

CREATE INDEX idx_ingress_source_registrations_endpoint_id ON open_data.ingress_source_registrations (integration_endpoint_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: security.threat_log_entries ← non_repudiation.cryptographic_signature_records
-- UERS Ch.56: "Cryptographic Signature Record -(Many-to-One, RESTRICT)->
-- Threat Log Entry: signature validation failures trigger security
-- anomaly logging." Deferred because non_repudiation did not exist when
-- 0021 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE security.threat_log_entries
    ADD COLUMN cryptographic_signature_record_id UUID REFERENCES non_repudiation.cryptographic_signature_records(id) ON DELETE RESTRICT;

CREATE INDEX idx_threat_log_entries_sig_record_id ON security.threat_log_entries (cryptographic_signature_record_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: security.encryption_key_references ← non_repudiation.root_certificate_registry_entries
-- UERS Ch.56: "Root Certificate Registry Entry -(Many-to-One, RESTRICT)->
-- Encryption Key Reference: root certificates are themselves governed
-- cryptographic material." Deferred because non_repudiation did not
-- exist when 0021 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE security.encryption_key_references
    ADD COLUMN root_certificate_registry_entry_id UUID REFERENCES non_repudiation.root_certificate_registry_entries(id) ON DELETE RESTRICT;

CREATE INDEX idx_encryption_key_refs_root_cert_id ON security.encryption_key_references (root_certificate_registry_entry_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: knowledge_governance.governance_audit_entries ←
-- constitutional_amendment.amendment_proposals (and peers)
-- UERS Ch.49 Governance Note: "every completed amendment produces
-- exactly one log entry" and "the Constitutional Amendment Log is
-- append-only and permanently retained." The governance_audit_entries
-- table (0008) is the generic governance action log; amendment actions
-- should be capturable there. However, no explicit Relationship Register
-- bullet links amendment_proposals to governance_audit_entries, and
-- adding one would be invention. FLAGGED as a schema-review item:
-- should amendment lifecycle transitions generate governance_audit_entries
-- rows via the shared log_audit_event() trigger (they already do, since
-- the trigger fires on every table), or is a dedicated amendment-audit
-- mechanism needed? Left as the existing trigger behavior rather than a
-- new FK.

-- ----------------------------------------------------------------------------
-- DEFERRED FK: master_data.schema_registry_entries ←
-- master_data.schema_manifests (One-to-One Composition CASCADE)
-- UERS Ch.41: "Schema Registry Entry -(One-to-One, Composition,
-- CASCADE)-> Schema Manifest." This is the reconciliation item flagged
-- in 0031: the existing bare schema_registry_entries table lacks the
-- schema_manifest_id FK that the full Canonical Entity requires. Rather
-- than ALTER the existing table (which would require touching every
-- prior migration's INSERT statements), this migration documents the gap
-- and defers the reconciliation to a future schema-review pass. The
-- schema_manifests table exists (0031) and carries subject_schema; a
-- view-layer join can resolve the relationship without a physical FK.
-- FLAGGED, not silently resolved.

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.documents ← documents.file_metadata_records
-- UERS Ch.32: "Document (Chapter 14) -(One-to-One, CASCADE)-> File
-- Metadata Record: the canonical document record is inseparable from its
-- storage metadata." Deferred because documents.schema did not exist when
-- 0006 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE ckm.documents
    ADD COLUMN file_metadata_record_id UUID UNIQUE REFERENCES documents.file_metadata_records(id) ON DELETE CASCADE;

CREATE INDEX idx_documents_file_metadata_id ON ckm.documents (file_metadata_record_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.forms ← forms.form_schemas
-- UERS Ch.33: "Form (Chapter 14) -(One-to-Many, RESTRICT)-> Form Schema:
-- a canonical form may have multiple rendered schema versions." Deferred
-- because forms.schema did not exist when 0006 was built. Completed now.
-- NOTE: This is the reverse direction of forms.form_schemas.ckm_form_id
-- (0025); the UERS registers both edges. The FK below adds the
-- ckm.forms -> forms.form_schemas edge, making the relationship
-- bidirectionally navigable.
-- ----------------------------------------------------------------------------
ALTER TABLE ckm.forms
    ADD COLUMN active_form_schema_id UUID REFERENCES forms.form_schemas(id) ON DELETE RESTRICT;

CREATE INDEX idx_forms_active_schema_id ON ckm.forms (active_form_schema_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.fees ← fees.fee_schedules
-- UERS Ch.34: "Fee (Chapter 14) -(One-to-Many, RESTRICT)-> Fee Schedule:
-- a canonical fee may have multiple effective-dated schedules." Deferred
-- because fees.schema did not exist when 0006 was built. Completed now.
-- Same bidirectional note as ckm.forms above.
-- ----------------------------------------------------------------------------
ALTER TABLE ckm.fees
    ADD COLUMN active_fee_schedule_id UUID REFERENCES fees.fee_schedules(id) ON DELETE RESTRICT;

CREATE INDEX idx_fees_active_schedule_id ON ckm.fees (active_fee_schedule_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.workflow_definitions ← workflow_queue.queue_definitions
-- UERS Ch.35: "Workflow Definition (Chapter 14) -(One-to-Many,
-- RESTRICT)-> Queue Definition: a workflow may be processed through
-- multiple queue configurations." Deferred because workflow_queue did not
-- exist when 0006 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE ckm.workflow_definitions
    ADD COLUMN active_queue_definition_id UUID REFERENCES workflow_queue.queue_definitions(id) ON DELETE RESTRICT;

CREATE INDEX idx_workflow_definitions_active_queue_id ON ckm.workflow_definitions (active_queue_definition_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.services ← workflow_queue.service_level_agreements
-- UERS Ch.35 Governance Note: "Service Level Agreements trace to
-- specific Services (Chapter 14)." The Relationship Register does not
-- explicitly bullet this, but the Governance Note is strong enough to
-- warrant a nullable FK. FLAGGED as inferred from Governance Note prose.
-- ----------------------------------------------------------------------------
ALTER TABLE workflow_queue.service_level_agreements
    ADD COLUMN service_id UUID REFERENCES ckm.services(id) ON DELETE RESTRICT;

CREATE INDEX idx_slas_service_id ON workflow_queue.service_level_agreements (service_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: consent.consent_records ← analytics.analytical_dimensions
-- UERS Ch.40 Governance Note: "Consent Records feed analytics
-- segmentation (Chapter 24)." Inferred cross-domain reference;
-- FLAGGED. Added as nullable since not every consent record is
-- necessarily analytics-segmented.
-- ----------------------------------------------------------------------------
ALTER TABLE consent.consent_records
    ADD COLUMN analytical_dimension_id UUID REFERENCES analytics.analytical_dimensions(id) ON DELETE SET NULL;

CREATE INDEX idx_consent_records_analytical_dim_id ON consent.consent_records (analytical_dimension_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: temporal.temporal_versions ← temporal.effective_periods
-- One-to-One Composition CASCADE already realized as shared-primary-key
-- in 0029 (effective_periods.id references temporal_versions.id). No
-- additional FK needed; recorded here for completeness against the
-- Relationship Register.

-- ----------------------------------------------------------------------------
-- DEFERRED FK: temporal.backdating_authorizations ←
-- temporal.effective_periods
-- UERS Ch.39: "Backdating Authorization -(One-to-One, RESTRICT)->
-- Effective Period: authorizes a specific effective period's retroactive
-- dating." The existing backdating_authorizations.temporal_version_id
-- (0029) already points to temporal_versions, not to effective_periods
-- directly. Since effective_periods shares its PK with temporal_versions
-- (shared-primary-key pattern), the relationship is already navigable
-- through temporal_versions -> effective_periods. No additional FK
-- needed; the temporal_version_id FK is the correct physical realization.

-- ----------------------------------------------------------------------------
-- FINAL SCHEMA-REVIEW SUMMARY (migration 0000–0042)
-- ----------------------------------------------------------------------------
-- The following items remain flagged for future reconciliation and are
-- NOT resolved by this migration:
--
-- 1. master_data.schema_registry_entries reconciliation (0031 header):
--    The bare bookkeeping table needs either an ALTER to add universal
--    columns + schema_manifest_id, or a formal DSS amendment declaring
--    it a permanent Level 4 simplification.
--
-- 2. trust.trust_histories.trust_profile_id (0010): The Chapter 18
--    Relationship Register does not register a Trust History -> Trust
--    Profile FK, though the entity description implies one. Left as
--    universal-columns-only pending UERS amendment.
--
-- 3. communication.dispatched_notifications.recipient_user_id (0014):
--    A genuine functional gap flagged as a priority UERS amendment
--    candidate. The notification system cannot reference its recipient
--    without an invented FK.
--
-- 4. engagement.community_observations Service/Location FKs (0013):
--    Unregistered relationships, left as universal-columns-only.
--
-- 5. udre.decision_trees -> udre.rules FK (0009): Unregistered
--    relationship, left as universal-columns-only.
--
-- 6. ckm.contacts.service_id FK (0006): Unregistered relationship,
--    left as universal-columns-only.
--
-- 7. taxonomy.tags -> CKM Entity attachment junction: The Relationship
--    Register (0007) does NOT register a Tag->CKM-Entity relationship;
--    only Category->CKM Entity is registered. No junction created.
--
-- 8. enforce_revenue_allocation_sums_to_transaction() (0026): Shared-
--       function gap for cross-row aggregate constraint on
--    fees.revenue_allocation_records.
--
-- 9. enforce_payment_state_transition() (0026): Shared-function gap for
--    the six-state payment state machine graph.
--
-- 10. enforce_temporal_version_no_overlap() (0029): Shared-function gap
--     for cross-subject effective period non-overlap.
--
-- 11. enforce_retroactive_governance() (0004/0029): Named in 0009's
--     canonical function list but never bod
structural analysis: from the above 0000 to 0042
From the above : completed a thorough structural analysis of the entire 43-migration corpus. The findings are extensive and critical. Let me present them in a comprehensive, organized manner that directly addresses your question about what would break the database and what needs appendices for the missing 42 sections.

EXECUTIVE SUMMARY: CRITICAL STRUCTURAL GAPS
Your instinct is correct: the migration sequence as written would fail on a fresh database for multiple independent reasons. I've identified 7 categories of failure, ranging from "immediately fatal" to "silently incomplete."

CATEGORY 1: IMMEDIATELY FATAL — Tables INSERTed Into That Were Never CREATEd
These are hard blockers. The migration script would throw relation does not exist errors.
Table
Table
First Referenced In
By What Statement
Severity
master_data.schema_registry_entries
0005 (identity schema)
INSERT INTO
FATAL
auth.users
0005 (identity schema)
REFERENCES auth.users(id)
FATAL (Supabase-only; fails on vanilla PostgreSQL)

The master_data.schema_registry_entries gap is the one you identified. It is referenced in every migration from 0005 through 0034 (29 consecutive migrations) via INSERT INTO master_data.schema_registry_entries (...) VALUES (...), yet no migration ever executes CREATE TABLE master_data.schema_registry_entries (...).
Migration 0031 acknowledges this in its header: "master_data.schema_registry_entries ALREADY EXISTS AS A BARE BOOKKEEPING TABLE, NOT AS THE FULL 'SCHEMA REGISTRY ENTRY' CANONICAL ENTITY" — but the acknowledgment doesn't fix the problem. The table was never created.

CATEGORY 2: DEFERRED FOREIGN KEYS — "Completed Later" But Some Targets Never Built
These are FKs added via ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY where the target table was supposed to exist by the time the ALTER ran. I found 8 explicit deferred FK completions in the corpus:
Table
Source Table
Column Added
Target Table
Completed In
Status
audit.audit_events
actor_user_id
identity.users
0005
✅ OK
knowledge_governance.provenance_records
steward_user_id
identity.users
0005
✅ OK
identity.memberships
organization_id
ckm.organizations
0006
✅ OK
ckm.locations
facility_coordinate_id
geospatial.facility_coordinates
0011
✅ OK
ckm.organizations
spatial_boundary_id
geospatial.spatial_boundaries
0011
✅ OK
trust.trust_events
engagement_case_id
engagement.engagement_cases
0013
✅ OK
audit.audit_events
retention_policy_reference_id
audit.retention_policy_references
0028
✅ OK
consent.consent_records
rls_policy_id
security.row_level_security_policies
0030
✅ OK

All 8 deferred FKs are properly resolved. However, there are implied deferred FKs that are NOT resolved:
Table
Implied FK
Referenced In
Target Exists?
Issue
ckm.sources.source_id → ckm.sources
0006
❌ Self-reference exempted
The source text "does not address this edge case" — flagged but not resolved
communication.dispatched_notifications.recipient_user_id
0014
❌ No such column exists
"Priority UERS amendment candidate" — never added
trust.trust_histories.trust_profile_id
0010
❌ No such column exists
"No relationship-register bullet at all" — left as universal-columns-only
engagement.community_observations.service_id
0013
❌ No such column exists
Unregistered relationship, not added
engagement.community_observations.user_id (reporter)
0013
❌ No such column exists
Unregistered relationship, not added
udre.decision_trees → udre.rules
0009
❌ No FK added
"Would be exactly the kind of invention this discipline exists to avoid"


CATEGORY 3: POLYMORPHIC CASCADE DEFERRED TO "PART IX" — NEVER BUILT
The corpus repeatedly cites a not-yet-built "Part IX reconciliation job" for polymorphic ON DELETE CASCADE. These are not fatal (the tables exist, the FKs exist as triggers, but declarative CASCADE is impossible for polymorphic targets). However, orphan rows would accumulate without the cleanup job.
Table
Table
Polymorphic Column
Deferral Note
Where Flagged
trust.trust_profiles
subject_schema/subject_table/subject_id
"nightly verify_trust_subject_integrity() reconciliation job"
0010
search.search_index_entries
source_schema/source_table/source_entity_id
"same not-yet-built Part IX reconciliation mechanism"
0012
ai.semantic_embeddings
source_schema/source_table/source_entity_id
"deferred to the same not-yet-built Part IX reconciliation job"
0017
i18n.translations
source_schema/source_table/source_entity_id
"deferred to the same not-yet-built Part IX reconciliation job"
0019
security.tokenization_records
source_schema/source_table/source_value_id
"deferred, flagged"
0021


CATEGORY 4: SHARED FUNCTIONS NAMED BUT NEVER BODIED
These are function stubs that are referenced in triggers but whose bodies are never provided:
Table
Function Name
Referenced In
Purpose
Status
enforce_revenue_allocation_sums_to_transaction()
0026
Cross-row aggregate: child rows must sum to parent fee_transactions.amount
NEVER BUILT
enforce_payment_state_transition()
0026
Six-state payment state machine (initiated→pending→confirmed→settled→failed→refunded)
NEVER BUILT
enforce_temporal_version_no_overlap()
0029
Cross-subject effective period non-overlap (requires join)
NEVER BUILT
enforce_retroactive_governance()
0004/0029
Blocks back-dating without temporal.backdating_authorizations row
NEVER BUILT
enforce_ai_generated_governance_gate()
0017
Blocks AI-generated writes to CKM without approval
NEVER BUILT
validate_dispatched_notifications_content()
0014
Content validation (no credentials/SPDI in notifications)
NEVER BUILT


CATEGORY 5: SCHEMAS REFERENCED BUT NEVER CREATE SCHEMA'd
Table
Schema
Referenced In
Used By
CREATE SCHEMA Found?
master_data
0005+
schema_registry_entries
❌ NO
auth
0005
identity.users FK to auth.users
❌ NO (Supabase built-in)

The master_data schema is the most critical gap. It is referenced in 29 consecutive migrations but never created.

CATEGORY 6: TABLES THAT EXIST BUT ARE "SKELETONS" — MISSING BUSINESS COLUMNS
These won't break the migration, but they render the database non-functional for actual use. Migration 0005 explicitly calls these "schema SKELETONS":
Table
Table
Missing Business Columns
Migration
identity.users
email, display-name, verification attributes
0005
identity.profiles
All descriptive attributes
0005
identity.authentication_identities
provider metadata columns
0005
identity.sessions
expires_at, revoked_at
0005
identity.devices
device metadata
0005
identity.roles
name, description
0005
identity.permissions
name, action
0005
ckm.sources
name, URL, authority-type
0006
ckm.organizations
name, jurisdiction, type
0006
ckm.services
name, description, category
0006
ckm.workflow_definitions
version
0006
ckm.laws_and_regulations
title, citation, jurisdiction
0006
ckm.documents
title, storage-path
0006
ckm.forms
name, field-list
0006
ckm.requirements
description, condition-type
0006
ckm.fees
amount, currency (chargeable amount)
0006
ckm.locations
address, name
0006
ckm.contacts
channel-type, value, is_individual
0006
ckm.life_events
name, description
0006
ckm.offline_knowledge_packages
version
0006
taxonomy.classification_domains
name
0007
taxonomy.tags
label
0007
taxonomy.controlled_vocabularies
name, term-list
0007
taxonomy.synonym_rings
(no columns beyond universal)
0007
udre.rule_sets
name, context-label
0009
udre.rules
title, expression, version columns
0009
udre.conditions
predicate, expression, operator
0009
udre.actions
outcome-type, payload
0009
udre.decision_trees
name, structure
0009
udre.eligibility_evaluations
case-facts, outcome
0009
udre.decision_traces
execution-input, outcome
0009
trust.trust_evidences
reference-type, payload
0010
trust.trust_benchmarks
name, reference-value
0010
trust.trust_scores
value (numeric or categorical)
0010
trust.trust_histories
(no columns beyond universal)
0010
trust.trust_events
occurrence-description
0010
geospatial.routing_references
geometry, network-topology
0011
search.relevance_configurations
parameter columns (only JSONB container)
0012
engagement.engagement_cases
complaint/inquiry content
0013
engagement.community_observations
observation-content, service/location FK, reporter FK
0013
communication.notification_templates
name, body, version
0014
communication.dispatched_notifications
recipient_user_id
0014
communication.delivery_receipts
delivery-status (only delivered_at)
0014
emergency.incidents
incident-type, severity, description
0015
ckm.critical_response_nodes
emergency-designation columns
0015
analytics.analytical_metrics
name
0016
analytics.analytical_dimensions
name, axis-type
0016
analytics.analytical_snapshots
(only JSONB container)
0016
ai.ai_model_references
name, vendor, version-string
0017
ai.ai_inference_records
execution-input, outcome
0017
ai.agent_audit_entries
action-description, human-review-outcome
0017
platform_config.environment_profiles
name, deployment-context-label
0018
platform_config.configuration_parameters
name/key
0018
platform_config.feature_flags
name, capability-label
0018
i18n.locales
formatting-convention
0019
i18n.currency_references
(only ISO code)
0019
integration.integration_endpoints
name, URI, interface-type
0020
integration.api_tokens
token-hash, expiry
0020
integration.webhook_targets
URI
0020
integration.outbound_payloads
(only JSONB container)
0020
integration.inbound_payloads
(only JSONB container)
0020
integration.integration_log_entries
(only idempotency_key, outcome)
0020
integration.external_identity_crossreferences
(only external_identifier)
0020
integration.circuit_breaker_records
failure-state, recovery-timestamp
0020
security.row_level_security_policies
rule-expression, permission-type
0021
security.encryption_key_references
(only external_key_reference)
0021
security.anonymization_rules
masking-method
0021
security.threat_log_entries
event-type, severity
0021
security.penetration_test_results
assessment-outcome, remediation-status
0021
dpi.dpi_standard_references
name, version, jurisdiction
0022
dpi.dpi_conformance_records
(no outcome columns)
0022
dpi.public_certificates
signature, expiry
0022
dpi.national_identity_token_mappings
assertion-payload
0022
dpi.crossborder_exchange_agreements
treaty-terms, party-jurisdiction
0022
admin.maintenance_windows
(only window_start, window_end)
0023
admin.administrative_override_records
action-description
0023
admin.vacuum_schedules
threshold, cadence
0023
admin.table_bloat_reports
(only bloat_ratio, index_hit_rate, disk_usage_delta_bytes)
0023
documents.file_access_policies
rule-expression
0024
documents.file_metadata_records
(only mime_type, storage_uri)
0024
forms.form_schemas
(only JSONB container)
0025
forms.form_field_definitions
data_type (no validation rules)
0025
forms.form_submissions
(only JSONB container)
0025
forms.form_revisions
(no content columns)
0025
fees.fee_schedules
gazette-reference
0026
fees.fee_line_items
condition
0026
fees.fee_transactions
(immutable, no content beyond amount)
0026
fees.revenue_allocation_records
recipient-authority, share-amount
0026
fees.fee_waivers
waiver-reason, amount
0026
workflow_queue.service_level_agreements
processing-time commitment
0027
workflow_queue.queue_definitions
tier, priority-rule, assignment-logic, escalation-policy
0027
workflow_queue.work_items
(no content columns)
0027
workflow_queue.assignment_records
outcome
0027
workflow_queue.escalation_events
reason
0027
audit.access_event_records
auth/access-outcome specifics
0028
audit.forensic_chain_links
(only previous_link_id, chain_hash)
0028
audit.retention_policy_references
audit-event-category, legal-basis
0028
temporal.temporal_versions
(only subject discriminator)
0029
temporal.effective_periods
(only effective_start, effective_end, recorded_at)
0029
temporal.backdating_authorizations
(no content beyond FKs)
0029
consent.processing_purposes
legal-basis, data-category
0030
consent.consent_records
(only granted_at)
0030
consent.withdrawal_events
(only withdrawn_at)
0030
consent.privacy_preferences
preference-value, category
0030
consent.erasure_requests
(no content columns)
0030
master_data.schema_manifests
(only structural_checksum)
0031
master_data.field_standard_definitions
(no field-type columns)
0031
master_data.schema_alignment_reports
divergence-outcome
0031
reference_data.international_standard_references
(no standard columns)
0032
reference_data.code_lists
name
0032
reference_data.code_list_versions
(no version columns)
0032
reference_data.reference_codes
(only key, source_reference)
0032


CATEGORY 7: MISSING MIGRATIONS ENTIRELY (Chapters Referenced But Never Built)
The source documents reference UERS/DSS chapters that have no corresponding migration in the 0000–0042 sequence:
Table
Missing Chapter
Referenced In
What It Should Contain
UERS Chapter 6
0031
"Domain" entity — master_data.schema_registry_entries was supposed to FK to it
UERS Chapter 11
0009
DAC Chapter 11 (UDRE) — cited for Rule Versioning requirements
UERS Chapter 12 / DSS Chapter J
0011, 0026, 0029
Temporal pattern — partially realized inline, not as standalone
UERS Chapter 32
0011
"Binary file storage" — ckm.documents references it but it's not built
UERS Chapter 33
0025
"Form rendering schema" — ckm.forms references it but it's not built
UERS Chapter 34
0026
"Transactional ledger" — ckm.fees distinguishes from canonical Fee
UERS Chapter 43
0013
"Citizen-Contributed Knowledge Entities" — community observations validation
UERS Chapter 46
0010
"Signature Validation Record" → Trust Evidence FK
UERS Chapter 47
0015
"Capacity Planning" — elastic scale for emergency
UERS Chapter 52
0016
CKM Cross-Domain Relationships — partially in 0006
UERS Chapter 53
0010, 0013
Trust Infrastructure Cross-Domain Relationships
UERS Chapter 55
0020
Integration lowest-dependency placement
UERS Chapter 57/59
0015
Inheritance Hierarchy / Relationship Type Catalog
DAC Chapter 4
0028
Classification rules for multi-decade retention
DAC Chapter 13
0011
Geospatial (PostGIS) — partially realized
DAC Chapter 20
0018
Platform Configuration regional profiles
DAC Chapter 22
0020
Integration JSONB payload logging
DAC Chapter 25
0023
Platform Administration governance rules
DAC Chapter 26
0024
Document Storage binary handling
DAC Chapter 27
0025
Form Generation rendering
DAC Chapter 28
0026
Fee Management financial immutability
DAC Chapter 29
0027
Workflow Queue SKIP LOCKED
DAC Chapter 30
0028
Audit Trail tamper-detection
DAC Chapter 31
0033
Data Sovereignty local boundary
DAC Chapter 32
0034
Institutional Hierarchy synchronization
DAC Chapter 33
0029
Temporal Validity back-dating
DAC Chapter 34
0030
Consent opt-in dependency
DAC Chapter 35
0031
Master Data schema consistency
DAC Chapter 39
0032
Reference Data standard key stability
PIS Part VIII
Throughout
Role provisioning — never built
PIS Part IX
Throughout
Operational infrastructure, reconciliation jobs
PIS Part X
0014
Validation function naming convention
PIS Part XI
0031
Forward-only migration policy
PIS Part XIII
0020, 0027
RPC/application layer, SKIP LOCKED queries
PIS Part XIV
0029, 0031, 0033
Projection chain, Edge Functions


THE MASTER_DATA.SCHEMA_REGISTRY_ENTRIES FIX
You need this before migration 0005. Here is the minimal CREATE TABLE that makes the existing INSERT INTO statements work:
sql
-- ============================================================================
