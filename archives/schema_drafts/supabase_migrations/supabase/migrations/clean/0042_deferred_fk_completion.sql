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
    ADD COLUMN IF NOT EXISTS signature_validation_record_id UUID REFERENCES non_repudiation.signature_validation_records(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_trust_evidences_sig_validation_id ON trust.trust_evidences (signature_validation_record_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.organizations ← data_sovereignty.geofencing_boundary_records
-- DSS Part III Ch.55: "data_sovereignty.geofencing_boundary_records.
-- organization_id (polymorphic) -> ckm.organizations, ON DELETE RESTRICT"
-- -- a direct, verified citation. Deferred because data_sovereignty did
-- not exist when 0006 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE data_sovereignty.geofencing_boundary_records
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES ckm.organizations(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_geofencing_boundary_records_org_id ON data_sovereignty.geofencing_boundary_records (organization_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.services ← data_sovereignty.data_residency_rules
-- DSS Part III Ch.55: "data_sovereignty.data_residency_rules.service_id
-- (polymorphic) -> ckm.services, ON DELETE RESTRICT" -- a direct,
-- verified citation. Deferred because data_sovereignty did not exist when
-- 0006 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE data_sovereignty.data_residency_rules
    ADD COLUMN IF NOT EXISTS service_id UUID REFERENCES ckm.services(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_data_residency_rules_service_id ON data_sovereignty.data_residency_rules (service_id);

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
    ADD COLUMN IF NOT EXISTS engagement_case_id UUID REFERENCES engagement.engagement_cases(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_citizen_submissions_engagement_case_id ON citizen_knowledge.citizen_submissions (engagement_case_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: analytics.analytical_metrics ← open_data.public_data_feeds
-- UERS Ch.47 Governance Note: "Public Data Feeds feed performance
-- signals into Chapter 24 (Analytics & Intelligence)" -- implies a
-- cross-domain reference. Same Governance Note inference pattern as
-- above; FLAGGED rather than silently added as a definitive FK.
-- ----------------------------------------------------------------------------
ALTER TABLE open_data.public_data_feeds
    ADD COLUMN IF NOT EXISTS analytical_metric_id UUID REFERENCES analytics.analytical_metrics(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_public_data_feeds_analytical_metric_id ON open_data.public_data_feeds (analytical_metric_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: integration.integration_endpoints ← open_data.ingress_source_registrations
-- UERS Ch.47: "Ingress Source Registration -(Many-to-One, RESTRICT)->
-- Integration Endpoint: every external open-data source resolves to a
-- registered platform interface." Deferred because open_data did not
-- exist when 0020 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE open_data.ingress_source_registrations
    ADD COLUMN IF NOT EXISTS integration_endpoint_id UUID REFERENCES integration.integration_endpoints(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_ingress_source_registrations_endpoint_id ON open_data.ingress_source_registrations (integration_endpoint_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: security.threat_log_entries ← non_repudiation.cryptographic_signature_records
-- UERS Ch.56: "Cryptographic Signature Record -(Many-to-One, RESTRICT)->
-- Threat Log Entry: signature validation failures trigger security
-- anomaly logging." Deferred because non_repudiation did not exist when
-- 0021 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE security.threat_log_entries
    ADD COLUMN IF NOT EXISTS cryptographic_signature_record_id UUID REFERENCES non_repudiation.cryptographic_signature_records(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_threat_log_entries_sig_record_id ON security.threat_log_entries (cryptographic_signature_record_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: security.encryption_key_references ← non_repudiation.root_certificate_registry_entries
-- UERS Ch.56: "Root Certificate Registry Entry -(Many-to-One, RESTRICT)->
-- Encryption Key Reference: root certificates are themselves governed
-- cryptographic material." Deferred because non_repudiation did not
-- exist when 0021 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE security.encryption_key_references
    ADD COLUMN IF NOT EXISTS root_certificate_registry_entry_id UUID REFERENCES non_repudiation.root_certificate_registry_entries(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_encryption_key_refs_root_cert_id ON security.encryption_key_references (root_certificate_registry_entry_id);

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
    ADD COLUMN IF NOT EXISTS file_metadata_record_id UUID UNIQUE REFERENCES documents.file_metadata_records(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_documents_file_metadata_id ON ckm.documents (file_metadata_record_id);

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
    ADD COLUMN IF NOT EXISTS active_form_schema_id UUID REFERENCES forms.form_schemas(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_forms_active_schema_id ON ckm.forms (active_form_schema_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.fees ← fees.fee_schedules
-- UERS Ch.34: "Fee (Chapter 14) -(One-to-Many, RESTRICT)-> Fee Schedule:
-- a canonical fee may have multiple effective-dated schedules." Deferred
-- because fees.schema did not exist when 0006 was built. Completed now.
-- Same bidirectional note as ckm.forms above.
-- ----------------------------------------------------------------------------
ALTER TABLE ckm.fees
    ADD COLUMN IF NOT EXISTS active_fee_schedule_id UUID REFERENCES fees.fee_schedules(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_fees_active_schedule_id ON ckm.fees (active_fee_schedule_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.workflow_definitions ← workflow_queue.queue_definitions
-- UERS Ch.35: "Workflow Definition (Chapter 14) -(One-to-Many,
-- RESTRICT)-> Queue Definition: a workflow may be processed through
-- multiple queue configurations." Deferred because workflow_queue did not
-- exist when 0006 was built. Completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE ckm.workflow_definitions
    ADD COLUMN IF NOT EXISTS active_queue_definition_id UUID REFERENCES workflow_queue.queue_definitions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_workflow_definitions_active_queue_id ON ckm.workflow_definitions (active_queue_definition_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: ckm.services ← workflow_queue.service_level_agreements
-- UERS Ch.35 Governance Note: "Service Level Agreements trace to
-- specific Services (Chapter 14)." The Relationship Register does not
-- explicitly bullet this, but the Governance Note is strong enough to
-- warrant a nullable FK. FLAGGED as inferred from Governance Note prose.
-- ----------------------------------------------------------------------------
ALTER TABLE workflow_queue.service_level_agreements
    ADD COLUMN IF NOT EXISTS service_id UUID REFERENCES ckm.services(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_slas_service_id ON workflow_queue.service_level_agreements (service_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK: consent.consent_records ← analytics.analytical_dimensions
-- UERS Ch.40 Governance Note: "Consent Records feed analytics
-- segmentation (Chapter 24)." Inferred cross-domain reference;
-- FLAGGED. Added as nullable since not every consent record is
-- necessarily analytics-segmented.
-- ----------------------------------------------------------------------------
ALTER TABLE consent.consent_records
    ADD COLUMN IF NOT EXISTS analytical_dimension_id UUID REFERENCES analytics.analytical_dimensions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_consent_records_analytical_dim_id ON consent.consent_records (analytical_dimension_id);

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


-- [REMOVED PROSE]: INSERT INTO ... (broken prose block about identity.users -> auth.users FK)
-- [REMOVED PROSE]: 0005 (identity schema)
-- [REMOVED PROSE]: REFERENCES auth.users(id)
-- [REMOVED PROSE]: FATAL (Supabase-only; fails on vanilla PostgreSQL)

-- [REMOVED PROSE]: The master_data.schema_registry_entries gap is the one you identified. It is ref
-- [REMOVED PROSE]: Migration 0031 acknowledges this in its header: "master_data.schema_registry_ent

-- [REMOVED PROSE]: CATEGORY 2: DEFERRED FOREIGN KEYS — "Completed Later" But Some Targets Never Bui
-- [REMOVED PROSE]: These are FKs added via ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY where the
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Source Table
-- [REMOVED PROSE]: Column Added
-- [REMOVED PROSE]: Target Table
-- [REMOVED PROSE]: Completed In
-- [REMOVED PROSE]: Status
-- [REMOVED PROSE]: audit.audit_events
-- [REMOVED PROSE]: actor_user_id
-- [REMOVED PROSE]: identity.users
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: ✅ OK
-- [REMOVED PROSE]: knowledge_governance.provenance_records
-- [REMOVED PROSE]: steward_user_id
-- [REMOVED PROSE]: identity.users
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: ✅ OK
-- [REMOVED PROSE]: identity.memberships
-- [REMOVED PROSE]: organization_id
-- [REMOVED PROSE]: ckm.organizations
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ✅ OK
-- [REMOVED PROSE]: ckm.locations
-- [REMOVED PROSE]: facility_coordinate_id
-- [REMOVED PROSE]: geospatial.facility_coordinates
-- [REMOVED PROSE]: 0011
-- [REMOVED PROSE]: ✅ OK
-- [REMOVED PROSE]: ckm.organizations
-- [REMOVED PROSE]: spatial_boundary_id
-- [REMOVED PROSE]: geospatial.spatial_boundaries
-- [REMOVED PROSE]: 0011
-- [REMOVED PROSE]: ✅ OK
-- [REMOVED PROSE]: trust.trust_events
-- [REMOVED PROSE]: engagement_case_id
-- [REMOVED PROSE]: engagement.engagement_cases
-- [REMOVED PROSE]: 0013
-- [REMOVED PROSE]: ✅ OK
-- [REMOVED PROSE]: audit.audit_events
-- [REMOVED PROSE]: retention_policy_reference_id
-- [REMOVED PROSE]: audit.retention_policy_references
-- [REMOVED PROSE]: 0028
-- [REMOVED PROSE]: ✅ OK
-- [REMOVED PROSE]: consent.consent_records
-- [REMOVED PROSE]: rls_policy_id
-- [REMOVED PROSE]: security.row_level_security_policies
-- [REMOVED PROSE]: 0030
-- [REMOVED PROSE]: ✅ OK

-- [REMOVED PROSE]: All 8 deferred FKs are properly resolved. However, there are implied deferred FKs that are NOT resolved:
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Implied FK
-- [REMOVED PROSE]: Referenced In
-- [REMOVED PROSE]: Target Exists?
-- [REMOVED PROSE]: Issue
-- [REMOVED PROSE]: ckm.sources.source_id → ckm.sources
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ❌ Self-reference exempted
-- [REMOVED PROSE]: The source text "does not address this edge case" — flagged but not resolved
-- [REMOVED PROSE]: communication.dispatched_notifications.recipient_user_id
-- [REMOVED PROSE]: 0014
-- [REMOVED PROSE]: ❌ No such column exists
-- [REMOVED PROSE]: "Priority UERS amendment candidate" — never added
-- [REMOVED PROSE]: trust.trust_histories.trust_profile_id
-- [REMOVED PROSE]: 0010
-- [REMOVED PROSE]: ❌ No such column exists
-- [REMOVED PROSE]: "No relationship-register bullet at all" — left as universal-columns-only
-- [REMOVED PROSE]: engagement.community_observations.service_id
-- [REMOVED PROSE]: 0013
-- [REMOVED PROSE]: ❌ No such column exists
-- [REMOVED PROSE]: Unregistered relationship, not added
-- [REMOVED PROSE]: engagement.community_observations.user_id (reporter)
-- [REMOVED PROSE]: 0013
-- [REMOVED PROSE]: ❌ No such column exists
-- [REMOVED PROSE]: Unregistered relationship, not added
-- [REMOVED PROSE]: udre.decision_trees → udre.rules
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: ❌ No FK added
-- [REMOVED PROSE]: "Would be exactly the kind of invention this discipline exists to avoid"


-- [REMOVED PROSE]: CATEGORY 3: POLYMORPHIC CASCADE DEFERRED TO "PART IX" — NEVER BUILT
-- [REMOVED PROSE]: The corpus repeatedly cites a not-yet-built "Part IX reconciliation job" for pol
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Polymorphic Column
-- [REMOVED PROSE]: Deferral Note
-- [REMOVED PROSE]: Where Flagged
-- [REMOVED PROSE]: trust.trust_profiles
-- [REMOVED PROSE]: subject_schema/subject_table/subject_id
-- [REMOVED PROSE]: "nightly verify_trust_subject_integrity() reconciliation job"
-- [REMOVED PROSE]: 0010
-- [REMOVED PROSE]: search.search_index_entries
-- [REMOVED PROSE]: source_schema/source_table/source_entity_id
-- [REMOVED PROSE]: "same not-yet-built Part IX reconciliation mechanism"
-- [REMOVED PROSE]: 0012
-- [REMOVED PROSE]: ai.semantic_embeddings
-- [REMOVED PROSE]: source_schema/source_table/source_entity_id
-- [REMOVED PROSE]: "deferred to the same not-yet-built Part IX reconciliation job"
-- [REMOVED PROSE]: 0017
-- [REMOVED PROSE]: i18n.translations
-- [REMOVED PROSE]: source_schema/source_table/source_entity_id
-- [REMOVED PROSE]: "deferred to the same not-yet-built Part IX reconciliation job"
-- [REMOVED PROSE]: 0019
-- [REMOVED PROSE]: security.tokenization_records
-- [REMOVED PROSE]: source_schema/source_table/source_value_id
-- [REMOVED PROSE]: "deferred, flagged"
-- [REMOVED PROSE]: 0021


-- [REMOVED PROSE]: CATEGORY 4: SHARED FUNCTIONS NAMED BUT NEVER BODIED
-- [REMOVED PROSE]: These are function stubs that are referenced in triggers but whose bodies are ne
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Function Name
-- [REMOVED PROSE]: Referenced In
-- [REMOVED PROSE]: Purpose
-- [REMOVED PROSE]: Status
-- [REMOVED PROSE]: enforce_revenue_allocation_sums_to_transaction()
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: Cross-row aggregate: child rows must sum to parent fee_transactions.amount
-- [REMOVED PROSE]: NEVER BUILT
-- [REMOVED PROSE]: enforce_payment_state_transition()
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: Six-state payment state machine (initiated→pending→confirmed→settled→failed→refu
-- [REMOVED PROSE]: NEVER BUILT
-- [REMOVED PROSE]: enforce_temporal_version_no_overlap()
-- [REMOVED PROSE]: 0029
-- [REMOVED PROSE]: Cross-subject effective period non-overlap (requires join)
-- [REMOVED PROSE]: NEVER BUILT
-- [REMOVED PROSE]: enforce_retroactive_governance()
-- [REMOVED PROSE]: 0004/0029
-- [REMOVED PROSE]: Blocks back-dating without temporal.backdating_authorizations row
-- [REMOVED PROSE]: NEVER BUILT
-- [REMOVED PROSE]: enforce_ai_generated_governance_gate()
-- [REMOVED PROSE]: 0017
-- [REMOVED PROSE]: Blocks AI-generated writes to CKM without approval
-- [REMOVED PROSE]: NEVER BUILT
-- [REMOVED PROSE]: validate_dispatched_notifications_content()
-- [REMOVED PROSE]: 0014
-- [REMOVED PROSE]: Content validation (no credentials/SPDI in notifications)
-- [REMOVED PROSE]: NEVER BUILT


-- [REMOVED PROSE]: CATEGORY 5: SCHEMAS REFERENCED BUT NEVER CREATE SCHEMA'd
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Schema
-- [REMOVED PROSE]: Referenced In
-- [REMOVED PROSE]: Used By
-- [REMOVED PROSE]: CREATE SCHEMA Found?
-- [REMOVED PROSE]: master_data
-- [REMOVED PROSE]: 0005+
-- [REMOVED PROSE]: schema_registry_entries
-- [REMOVED PROSE]: ❌ NO
-- [REMOVED PROSE]: auth
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: identity.users FK to auth.users
-- [REMOVED PROSE]: ❌ NO (Supabase built-in)

-- [REMOVED PROSE]: The master_data schema is the most critical gap. It is referenced in 29 consecut

-- [REMOVED PROSE]: CATEGORY 6: TABLES THAT EXIST BUT ARE "SKELETONS" — MISSING BUSINESS COLUMNS
-- [REMOVED PROSE]: These won't break the migration, but they render the database non-functional for
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Missing Business Columns
-- [REMOVED PROSE]: Migration
-- [REMOVED PROSE]: identity.users
-- [REMOVED PROSE]: email, display-name, verification attributes
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: identity.profiles
-- [REMOVED PROSE]: All descriptive attributes
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: identity.authentication_identities
-- [REMOVED PROSE]: provider metadata columns
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: identity.sessions
-- [REMOVED PROSE]: expires_at, revoked_at
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: identity.devices
-- [REMOVED PROSE]: device metadata
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: identity.roles
-- [REMOVED PROSE]: name, description
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: identity.permissions
-- [REMOVED PROSE]: name, action
-- [REMOVED PROSE]: 0005
-- [REMOVED PROSE]: ckm.sources
-- [REMOVED PROSE]: name, URL, authority-type
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.organizations
-- [REMOVED PROSE]: name, jurisdiction, type
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.services
-- [REMOVED PROSE]: name, description, category
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.workflow_definitions
-- [REMOVED PROSE]: version
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.laws_and_regulations
-- [REMOVED PROSE]: title, citation, jurisdiction
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.documents
-- [REMOVED PROSE]: title, storage-path
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.forms
-- [REMOVED PROSE]: name, field-list
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.requirements
-- [REMOVED PROSE]: description, condition-type
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.fees
-- [REMOVED PROSE]: amount, currency (chargeable amount)
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.locations
-- [REMOVED PROSE]: address, name
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.contacts
-- [REMOVED PROSE]: channel-type, value, is_individual
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.life_events
-- [REMOVED PROSE]: name, description
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: ckm.offline_knowledge_packages
-- [REMOVED PROSE]: version
-- [REMOVED PROSE]: 0006
-- [REMOVED PROSE]: taxonomy.classification_domains
-- [REMOVED PROSE]: name
-- [REMOVED PROSE]: 0007
-- [REMOVED PROSE]: taxonomy.tags
-- [REMOVED PROSE]: label
-- [REMOVED PROSE]: 0007
-- [REMOVED PROSE]: taxonomy.controlled_vocabularies
-- [REMOVED PROSE]: name, term-list
-- [REMOVED PROSE]: 0007
-- [REMOVED PROSE]: taxonomy.synonym_rings
-- [REMOVED PROSE]: (no columns beyond universal)
-- [REMOVED PROSE]: 0007
-- [REMOVED PROSE]: udre.rule_sets
-- [REMOVED PROSE]: name, context-label
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: udre.rules
-- [REMOVED PROSE]: title, expression, version columns
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: udre.conditions
-- [REMOVED PROSE]: predicate, expression, operator
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: udre.actions
-- [REMOVED PROSE]: outcome-type, payload
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: udre.decision_trees
-- [REMOVED PROSE]: name, structure
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: udre.eligibility_evaluations
-- [REMOVED PROSE]: case-facts, outcome
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: udre.decision_traces
-- [REMOVED PROSE]: execution-input, outcome
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: trust.trust_evidences
-- [REMOVED PROSE]: reference-type, payload
-- [REMOVED PROSE]: 0010
-- [REMOVED PROSE]: trust.trust_benchmarks
-- [REMOVED PROSE]: name, reference-value
-- [REMOVED PROSE]: 0010
-- [REMOVED PROSE]: trust.trust_scores
-- [REMOVED PROSE]: value (numeric or categorical)
-- [REMOVED PROSE]: 0010
-- [REMOVED PROSE]: trust.trust_histories
-- [REMOVED PROSE]: (no columns beyond universal)
-- [REMOVED PROSE]: 0010
-- [REMOVED PROSE]: trust.trust_events
-- [REMOVED PROSE]: occurrence-description
-- [REMOVED PROSE]: 0010
-- [REMOVED PROSE]: geospatial.routing_references
-- [REMOVED PROSE]: geometry, network-topology
-- [REMOVED PROSE]: 0011
-- [REMOVED PROSE]: search.relevance_configurations
-- [REMOVED PROSE]: parameter columns (only JSONB container)
-- [REMOVED PROSE]: 0012
-- [REMOVED PROSE]: engagement.engagement_cases
-- [REMOVED PROSE]: complaint/inquiry content
-- [REMOVED PROSE]: 0013
-- [REMOVED PROSE]: engagement.community_observations
-- [REMOVED PROSE]: observation-content, service/location FK, reporter FK
-- [REMOVED PROSE]: 0013
-- [REMOVED PROSE]: communication.notification_templates
-- [REMOVED PROSE]: name, body, version
-- [REMOVED PROSE]: 0014
-- [REMOVED PROSE]: communication.dispatched_notifications
-- [REMOVED PROSE]: recipient_user_id
-- [REMOVED PROSE]: 0014
-- [REMOVED PROSE]: communication.delivery_receipts
-- [REMOVED PROSE]: delivery-status (only delivered_at)
-- [REMOVED PROSE]: 0014
-- [REMOVED PROSE]: emergency.incidents
-- [REMOVED PROSE]: incident-type, severity, description
-- [REMOVED PROSE]: 0015
-- [REMOVED PROSE]: ckm.critical_response_nodes
-- [REMOVED PROSE]: emergency-designation columns
-- [REMOVED PROSE]: 0015
-- [REMOVED PROSE]: analytics.analytical_metrics
-- [REMOVED PROSE]: name
-- [REMOVED PROSE]: 0016
-- [REMOVED PROSE]: analytics.analytical_dimensions
-- [REMOVED PROSE]: name, axis-type
-- [REMOVED PROSE]: 0016
-- [REMOVED PROSE]: analytics.analytical_snapshots
-- [REMOVED PROSE]: (only JSONB container)
-- [REMOVED PROSE]: 0016
-- [REMOVED PROSE]: ai.ai_model_references
-- [REMOVED PROSE]: name, vendor, version-string
-- [REMOVED PROSE]: 0017
-- [REMOVED PROSE]: ai.ai_inference_records
-- [REMOVED PROSE]: execution-input, outcome
-- [REMOVED PROSE]: 0017
-- [REMOVED PROSE]: ai.agent_audit_entries
-- [REMOVED PROSE]: action-description, human-review-outcome
-- [REMOVED PROSE]: 0017
-- [REMOVED PROSE]: platform_config.environment_profiles
-- [REMOVED PROSE]: name, deployment-context-label
-- [REMOVED PROSE]: 0018
-- [REMOVED PROSE]: platform_config.configuration_parameters
-- [REMOVED PROSE]: name/key
-- [REMOVED PROSE]: 0018
-- [REMOVED PROSE]: platform_config.feature_flags
-- [REMOVED PROSE]: name, capability-label
-- [REMOVED PROSE]: 0018
-- [REMOVED PROSE]: i18n.locales
-- [REMOVED PROSE]: formatting-convention
-- [REMOVED PROSE]: 0019
-- [REMOVED PROSE]: i18n.currency_references
-- [REMOVED PROSE]: (only ISO code)
-- [REMOVED PROSE]: 0019
-- [REMOVED PROSE]: integration.integration_endpoints
-- [REMOVED PROSE]: name, URI, interface-type
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: integration.api_tokens
-- [REMOVED PROSE]: token-hash, expiry
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: integration.webhook_targets
-- [REMOVED PROSE]: URI
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: integration.outbound_payloads
-- [REMOVED PROSE]: (only JSONB container)
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: integration.inbound_payloads
-- [REMOVED PROSE]: (only JSONB container)
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: integration.integration_log_entries
-- [REMOVED PROSE]: (only idempotency_key, outcome)
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: integration.external_identity_crossreferences
-- [REMOVED PROSE]: (only external_identifier)
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: integration.circuit_breaker_records
-- [REMOVED PROSE]: failure-state, recovery-timestamp
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: security.row_level_security_policies
-- [REMOVED PROSE]: rule-expression, permission-type
-- [REMOVED PROSE]: 0021
-- [REMOVED PROSE]: security.encryption_key_references
-- [REMOVED PROSE]: (only external_key_reference)
-- [REMOVED PROSE]: 0021
-- [REMOVED PROSE]: security.anonymization_rules
-- [REMOVED PROSE]: masking-method
-- [REMOVED PROSE]: 0021
-- [REMOVED PROSE]: security.threat_log_entries
-- [REMOVED PROSE]: event-type, severity
-- [REMOVED PROSE]: 0021
-- [REMOVED PROSE]: security.penetration_test_results
-- [REMOVED PROSE]: assessment-outcome, remediation-status
-- [REMOVED PROSE]: 0021
-- [REMOVED PROSE]: dpi.dpi_standard_references
-- [REMOVED PROSE]: name, version, jurisdiction
-- [REMOVED PROSE]: 0022
-- [REMOVED PROSE]: dpi.dpi_conformance_records
-- [REMOVED PROSE]: (no outcome columns)
-- [REMOVED PROSE]: 0022
-- [REMOVED PROSE]: dpi.public_certificates
-- [REMOVED PROSE]: signature, expiry
-- [REMOVED PROSE]: 0022
-- [REMOVED PROSE]: dpi.national_identity_token_mappings
-- [REMOVED PROSE]: assertion-payload
-- [REMOVED PROSE]: 0022
-- [REMOVED PROSE]: dpi.crossborder_exchange_agreements
-- [REMOVED PROSE]: treaty-terms, party-jurisdiction
-- [REMOVED PROSE]: 0022
-- [REMOVED PROSE]: admin.maintenance_windows
-- [REMOVED PROSE]: (only window_start, window_end)
-- [REMOVED PROSE]: 0023
-- [REMOVED PROSE]: admin.administrative_override_records
-- [REMOVED PROSE]: action-description
-- [REMOVED PROSE]: 0023
-- [REMOVED PROSE]: admin.vacuum_schedules
-- [REMOVED PROSE]: threshold, cadence
-- [REMOVED PROSE]: 0023
-- [REMOVED PROSE]: admin.table_bloat_reports
-- [REMOVED PROSE]: (only bloat_ratio, index_hit_rate, disk_usage_delta_bytes)
-- [REMOVED PROSE]: 0023
-- [REMOVED PROSE]: documents.file_access_policies
-- [REMOVED PROSE]: rule-expression
-- [REMOVED PROSE]: 0024
-- [REMOVED PROSE]: documents.file_metadata_records
-- [REMOVED PROSE]: (only mime_type, storage_uri)
-- [REMOVED PROSE]: 0024
-- [REMOVED PROSE]: forms.form_schemas
-- [REMOVED PROSE]: (only JSONB container)
-- [REMOVED PROSE]: 0025
-- [REMOVED PROSE]: forms.form_field_definitions
-- [REMOVED PROSE]: data_type (no validation rules)
-- [REMOVED PROSE]: 0025
-- [REMOVED PROSE]: forms.form_submissions
-- [REMOVED PROSE]: (only JSONB container)
-- [REMOVED PROSE]: 0025
-- [REMOVED PROSE]: forms.form_revisions
-- [REMOVED PROSE]: (no content columns)
-- [REMOVED PROSE]: 0025
-- [REMOVED PROSE]: fees.fee_schedules
-- [REMOVED PROSE]: gazette-reference
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: fees.fee_line_items
-- [REMOVED PROSE]: condition
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: fees.fee_transactions
-- [REMOVED PROSE]: (immutable, no content beyond amount)
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: fees.revenue_allocation_records
-- [REMOVED PROSE]: recipient-authority, share-amount
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: fees.fee_waivers
-- [REMOVED PROSE]: waiver-reason, amount
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: workflow_queue.service_level_agreements
-- [REMOVED PROSE]: processing-time commitment
-- [REMOVED PROSE]: 0027
-- [REMOVED PROSE]: workflow_queue.queue_definitions
-- [REMOVED PROSE]: tier, priority-rule, assignment-logic, escalation-policy
-- [REMOVED PROSE]: 0027
-- [REMOVED PROSE]: workflow_queue.work_items
-- [REMOVED PROSE]: (no content columns)
-- [REMOVED PROSE]: 0027
-- [REMOVED PROSE]: workflow_queue.assignment_records
-- [REMOVED PROSE]: outcome
-- [REMOVED PROSE]: 0027
-- [REMOVED PROSE]: workflow_queue.escalation_events
-- [REMOVED PROSE]: reason
-- [REMOVED PROSE]: 0027
-- [REMOVED PROSE]: audit.access_event_records
-- [REMOVED PROSE]: auth/access-outcome specifics
-- [REMOVED PROSE]: 0028
-- [REMOVED PROSE]: audit.forensic_chain_links
-- [REMOVED PROSE]: (only previous_link_id, chain_hash)
-- [REMOVED PROSE]: 0028
-- [REMOVED PROSE]: audit.retention_policy_references
-- [REMOVED PROSE]: audit-event-category, legal-basis
-- [REMOVED PROSE]: 0028
-- [REMOVED PROSE]: temporal.temporal_versions
-- [REMOVED PROSE]: (only subject discriminator)
-- [REMOVED PROSE]: 0029
-- [REMOVED PROSE]: temporal.effective_periods
-- [REMOVED PROSE]: (only effective_start, effective_end, recorded_at)
-- [REMOVED PROSE]: 0029
-- [REMOVED PROSE]: temporal.backdating_authorizations
-- [REMOVED PROSE]: (no content beyond FKs)
-- [REMOVED PROSE]: 0029
-- [REMOVED PROSE]: consent.processing_purposes
-- [REMOVED PROSE]: legal-basis, data-category
-- [REMOVED PROSE]: 0030
-- [REMOVED PROSE]: consent.consent_records
-- [REMOVED PROSE]: (only granted_at)
-- [REMOVED PROSE]: 0030
-- [REMOVED PROSE]: consent.withdrawal_events
-- [REMOVED PROSE]: (only withdrawn_at)
-- [REMOVED PROSE]: 0030
-- [REMOVED PROSE]: consent.privacy_preferences
-- [REMOVED PROSE]: preference-value, category
-- [REMOVED PROSE]: 0030
-- [REMOVED PROSE]: consent.erasure_requests
-- [REMOVED PROSE]: (no content columns)
-- [REMOVED PROSE]: 0030
-- [REMOVED PROSE]: master_data.schema_manifests
-- [REMOVED PROSE]: (only structural_checksum)
-- [REMOVED PROSE]: 0031
-- [REMOVED PROSE]: master_data.field_standard_definitions
-- [REMOVED PROSE]: (no field-type columns)
-- [REMOVED PROSE]: 0031
-- [REMOVED PROSE]: master_data.schema_alignment_reports
-- [REMOVED PROSE]: divergence-outcome
-- [REMOVED PROSE]: 0031
-- [REMOVED PROSE]: reference_data.international_standard_references
-- [REMOVED PROSE]: (no standard columns)
-- [REMOVED PROSE]: 0032
-- [REMOVED PROSE]: reference_data.code_lists
-- [REMOVED PROSE]: name
-- [REMOVED PROSE]: 0032
-- [REMOVED PROSE]: reference_data.code_list_versions
-- [REMOVED PROSE]: (no version columns)
-- [REMOVED PROSE]: 0032
-- [REMOVED PROSE]: reference_data.reference_codes
-- [REMOVED PROSE]: (only key, source_reference)
-- [REMOVED PROSE]: 0032


-- [REMOVED PROSE]: CATEGORY 7: MISSING MIGRATIONS ENTIRELY (Chapters Referenced But Never Built)
-- [REMOVED PROSE]: The source documents reference UERS/DSS chapters that have no corresponding migr
-- [REMOVED PROSE]: Table
-- [REMOVED PROSE]: Missing Chapter
-- [REMOVED PROSE]: Referenced In
-- [REMOVED PROSE]: What It Should Contain
-- [REMOVED PROSE]: UERS Chapter 6
-- [REMOVED PROSE]: 0031
-- [REMOVED PROSE]: "Domain" entity — master_data.schema_registry_entries was supposed to FK to it
-- [REMOVED PROSE]: UERS Chapter 11
-- [REMOVED PROSE]: 0009
-- [REMOVED PROSE]: DAC Chapter 11 (UDRE) — cited for Rule Versioning requirements
-- [REMOVED PROSE]: UERS Chapter 12 / DSS Chapter J
-- [REMOVED PROSE]: 0011, 0026, 0029
-- [REMOVED PROSE]: Temporal pattern — partially realized inline, not as standalone
-- [REMOVED PROSE]: UERS Chapter 32
-- [REMOVED PROSE]: 0011
-- [REMOVED PROSE]: "Binary file storage" — ckm.documents references it but it's not built
-- [REMOVED PROSE]: UERS Chapter 33
-- [REMOVED PROSE]: 0025
-- [REMOVED PROSE]: "Form rendering schema" — ckm.forms references it but it's not built
-- [REMOVED PROSE]: UERS Chapter 34
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: "Transactional ledger" — ckm.fees distinguishes from canonical Fee
-- [REMOVED PROSE]: UERS Chapter 43
-- [REMOVED PROSE]: 0013
-- [REMOVED PROSE]: "Citizen-Contributed Knowledge Entities" — community observations validation
-- [REMOVED PROSE]: UERS Chapter 46
-- [REMOVED PROSE]: 0010
-- [REMOVED PROSE]: "Signature Validation Record" → Trust Evidence FK
-- [REMOVED PROSE]: UERS Chapter 47
-- [REMOVED PROSE]: 0015
-- [REMOVED PROSE]: "Capacity Planning" — elastic scale for emergency
-- [REMOVED PROSE]: UERS Chapter 52
-- [REMOVED PROSE]: 0016
-- [REMOVED PROSE]: CKM Cross-Domain Relationships — partially in 0006
-- [REMOVED PROSE]: UERS Chapter 53
-- [REMOVED PROSE]: 0010, 0013
-- [REMOVED PROSE]: Trust Infrastructure Cross-Domain Relationships
-- [REMOVED PROSE]: UERS Chapter 55
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: Integration lowest-dependency placement
-- [REMOVED PROSE]: UERS Chapter 57/59
-- [REMOVED PROSE]: 0015
-- [REMOVED PROSE]: Inheritance Hierarchy / Relationship Type Catalog
-- [REMOVED PROSE]: DAC Chapter 4
-- [REMOVED PROSE]: 0028
-- [REMOVED PROSE]: Classification rules for multi-decade retention
-- [REMOVED PROSE]: DAC Chapter 13
-- [REMOVED PROSE]: 0011
-- [REMOVED PROSE]: Geospatial (PostGIS) — partially realized
-- [REMOVED PROSE]: DAC Chapter 20
-- [REMOVED PROSE]: 0018
-- [REMOVED PROSE]: Platform Configuration regional profiles
-- [REMOVED PROSE]: DAC Chapter 22
-- [REMOVED PROSE]: 0020
-- [REMOVED PROSE]: Integration JSONB payload logging
-- [REMOVED PROSE]: DAC Chapter 25
-- [REMOVED PROSE]: 0023
-- [REMOVED PROSE]: Platform Administration governance rules
-- [REMOVED PROSE]: DAC Chapter 26
-- [REMOVED PROSE]: 0024
-- [REMOVED PROSE]: Document Storage binary handling
-- [REMOVED PROSE]: DAC Chapter 27
-- [REMOVED PROSE]: 0025
-- [REMOVED PROSE]: Form Generation rendering
-- [REMOVED PROSE]: DAC Chapter 28
-- [REMOVED PROSE]: 0026
-- [REMOVED PROSE]: Fee Management financial immutability
-- [REMOVED PROSE]: DAC Chapter 29
-- [REMOVED PROSE]: 0027
-- [REMOVED PROSE]: Workflow Queue SKIP LOCKED
-- [REMOVED PROSE]: DAC Chapter 30
-- [REMOVED PROSE]: 0028
-- [REMOVED PROSE]: Audit Trail tamper-detection
-- [REMOVED PROSE]: DAC Chapter 31
-- [REMOVED PROSE]: 0033
-- [REMOVED PROSE]: Data Sovereignty local boundary
-- [REMOVED PROSE]: DAC Chapter 32
-- [REMOVED PROSE]: 0034
-- [REMOVED PROSE]: Institutional Hierarchy synchronization
-- [REMOVED PROSE]: DAC Chapter 33
-- [REMOVED PROSE]: 0029
-- [REMOVED PROSE]: Temporal Validity back-dating
-- [REMOVED PROSE]: DAC Chapter 34
-- [REMOVED PROSE]: 0030
-- [REMOVED PROSE]: Consent opt-in dependency
-- [REMOVED PROSE]: DAC Chapter 35
-- [REMOVED PROSE]: 0031
-- [REMOVED PROSE]: Master Data schema consistency
-- [REMOVED PROSE]: DAC Chapter 39
-- [REMOVED PROSE]: 0032
-- [REMOVED PROSE]: Reference Data standard key stability
-- [REMOVED PROSE]: PIS Part VIII
-- [REMOVED PROSE]: Throughout
-- [REMOVED PROSE]: Role provisioning — never built
-- [REMOVED PROSE]: PIS Part IX
-- [REMOVED PROSE]: Throughout
-- [REMOVED PROSE]: Operational infrastructure, reconciliation jobs
-- [REMOVED PROSE]: PIS Part X
-- [REMOVED PROSE]: 0014
-- [REMOVED PROSE]: Validation function naming convention
-- [REMOVED PROSE]: PIS Part XI
-- [REMOVED PROSE]: 0031
-- [REMOVED PROSE]: Forward-only migration policy
-- [REMOVED PROSE]: PIS Part XIII
-- [REMOVED PROSE]: 0020, 0027
-- [REMOVED PROSE]: RPC/application layer, SKIP LOCKED queries
-- [REMOVED PROSE]: PIS Part XIV
-- [REMOVED PROSE]: 0029, 0031, 0033
-- [REMOVED PROSE]: Projection chain, Edge Functions


-- [REMOVED PROSE]: THE MASTER_DATA.SCHEMA_REGISTRY_ENTRIES FIX
-- [REMOVED PROSE]: You need this before migration 0005. Here is the minimal CREATE TABLE that makes
-- [REMOVED PROSE]: sql
-- ============================================================================
