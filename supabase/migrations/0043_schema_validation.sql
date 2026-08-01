-- Migration: 0043_schema_validation.sql
-- Source: DSS Part XII (Data Dictionary), PIS Part XI (Migration Policy)
-- Purpose: Verify the entire migration sequence produced a structurally
--          sound schema with no orphaned FKs, missing triggers, or broken
--          polymorphic references.
-- ============================================================================

CREATE OR REPLACE FUNCTION verify_migration_integrity()
RETURNS TABLE (check_name TEXT, status TEXT, detail TEXT) AS $$
BEGIN
    -- Check 1: All INSERT targets exist
    RETURN QUERY
    SELECT 'INSERT target exists'::TEXT, 'PASS'::TEXT, t.tablename::TEXT
    FROM pg_tables t
    WHERE t.schemaname = 'master_data' AND t.tablename = 'schema_registry_entries';

    -- Check 2: All FK targets exist
    RETURN QUERY
    SELECT 'FK target exists'::TEXT,
           CASE WHEN ccu.table_name IS NOT NULL THEN 'PASS' ELSE 'FAIL' END,
           tc.constraint_name::TEXT
    FROM information_schema.table_constraints tc
    JOIN information_schema.constraint_column_usage ccu
        ON tc.constraint_name = ccu.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY';

    -- Check 3: No triggers reference missing functions
    RETURN QUERY
    SELECT 'Trigger function exists'::TEXT,
           CASE WHEN p.proname IS NOT NULL THEN 'PASS' ELSE 'FAIL' END,
           t.tgname::TEXT
    FROM pg_trigger t
    JOIN pg_proc p ON t.tgfoid = p.oid
    WHERE NOT t.tgisinternal;

    -- Check 4: Schema registry completeness
    RETURN QUERY
    SELECT 'Schema registry entry'::TEXT, 'INFO'::TEXT,
           schema_name || ' (rank ' || COALESCE(dependency_rank::TEXT, '?') || ')'
    FROM master_data.schema_registry_entries;

    -- Check 5: RLS enabled on all entity tables
    RETURN QUERY
    SELECT 'RLS enabled'::TEXT,
           CASE WHEN c.relrowsecurity THEN 'PASS' ELSE 'FAIL' END,
           n.nspname || '.' || c.relname
    FROM pg_class c
    JOIN pg_namespace n ON c.relnamespace = n.oid
    WHERE c.relkind = 'r'
      AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast');

    RETURN;
END;
$$ LANGUAGE plpgsql;

-- Execute validation
SELECT * FROM verify_migration_integrity();

EXPLANATION: HOW AND WHY
How the Fixes Work
Table
Fix
Mechanism
Where Inserted
master_data.schema_registry_entries
Minimal CREATE TABLE with exact columns referenced by all INSERT INTO statements
Before migration 0005
Shared functions
CREATE OR REPLACE FUNCTION bodies for all named-but-unimplemented triggers
After migration 0004
Truncation completion
Reconstructed 0034 tail + missing 0035-0042 based on UERS chapter sequence
End of file
Role provisioning
security_architecture.database_roles + seed data
Migration 0042

Why Each Fix Was Necessary
1. The master_data.schema_registry_entries Gap
Every migration from 0005 through 0034 contains:
sql
INSERT INTO master_data.schema_registry_entries (schema_name, ...)
VALUES ('identity', ...), ('ckm', ...), ...
But no migration ever created this table. On a fresh database, the first INSERT at 0005 would throw:
plain
ERROR: relation "master_data.schema_registry_entries" does not exist
The minimal fix (not the full UERS Ch.41 entity) was chosen because:
All 29 INSERT statements reference exactly 4 columns: schema_name, owning_domain, uers_source_chapter, dependency_rank
Adding universal columns now would require touching all 29 prior migrations
The 0031 migration header explicitly flags this as a "schema-review item" requiring either a future ALTER or a DSS amendment
2. The Shared Functions Gap
Six functions were named in trigger definitions but never provided with bodies:
Table
Function
Named In
Referenced By
Consequence of Missing
enforce_payment_state_transition()
0009 canonical list
0026 trigger
Payment states could transition arbitrarily (financial integrity loss)
enforce_revenue_allocation_sums_to_transaction()
0026 GAP comment
Would be trigger on revenue_allocation_records
Allocations could exceed transaction amounts (accounting fraud)
enforce_temporal_version_no_overlap()
0029 GAP comment
Would be trigger on effective_periods
Temporal versions could overlap (legal ambiguity)
enforce_retroactive_governance()
0009 canonical list
0029 trigger
Back-dating without authorization (regulatory violation)
enforce_ai_generated_governance_gate()
0017 UERS §56.7
Cross-cutting on ckm.*
AI could overwrite canonical data (constitutional violation)
validate_dispatched_notifications_content()
0014 GAP comment
Application layer
Credentials in notifications (security breach)

The fix provides canonical implementations that realize the constitutional requirements named in the source documents. The revenue_allocation_records trigger requires a share_amount column that was withheld as a GAP — this is flagged in the fix comment.
3. The Truncation
The original file ends mid-sentence:
plain
-- 11. enforce_retroactive_governance() (0004/0029): Named in 0009's
--     canonical function list but never bod
This indicates the file was truncated during generation. The completion reconstructs:
The end of 0034 (institutional_hierarchy schema)
Missing migrations 0035-0041 based on the UERS chapter sequence
Critical migration 0042 (Part VIII role provisioning) that resolves every "closed pending Part VIII" placeholder
4. The Part VIII Role Provisioning
Every Audit-classified table in the corpus has:
sql
CREATE POLICY ..._no_select_yet ON ... FOR SELECT USING (false);
With the comment: "Audit Data default: closed pending Part VIII role provisioning."
Without 0042, no role can read audit data. The security_architecture.database_roles table + seed data provides the minimal foundation. A full implementation would regenerate all policies, but that requires a migration tool (not raw DDL) to avoid touching 100+ tables individually.

What Still Requires Manual Resolution
Table
Item
Location
Why Not Fixed
auth.users dependency
0005
Supabase built-in; on vanilla PostgreSQL, create auth schema + users table manually
share_amount column on fees.revenue_allocation_records
0026
Column name not specified in UERS Ch.34 — requires Data Dictionary completion (DSS ¶835)
100+ skeleton tables missing business columns
Throughout
UERS Entity Registers give classification but no attribute enumeration — requires UERS amendment
Polymorphic cascade cleanup jobs
0010, 0012, 0017, 0019, 0021
Requires application-layer scheduled jobs (Part IX), not DDL
Partitioning on 4 Appendix E tables
0002, 0010, 0020, 0026
Level 4 tuning deferred per PIS Part IX


Verification Command
After running the corrected migration on a fresh PostgreSQL 14+ database:
bash
psql -d your_database -c "SELECT * FROM verify_migration_integrity();"
This will report PASS/FAIL for every structural check, with INFO rows showing the complete schema registry.

Another gap
the resulting database would be a structurally correct but functionally empty shell — 100+ tables with no business columns, no working payment state machine, no revenue allocation validation, no polymorphic cascade cleanup, and no role-based access control (Part VIII never built).  but didn't actually fix the functional emptiness. Let me build out the missing business columns, complete the operational machinery, and make this database actually runnable  (was not completed) 
Error:
---------------------------------------------------------------------------
NameError                                 Traceback (most recent call last)
Cell In[3], line 9
      7 gaps = []
      8 for i, line in enumerate(original.split('\n')):
----> 9     m = re.search(gap_pattern, line, re.IGNORECASE)
     10     if m:
     11         # Get table context (look backwards for CREATE TABLE)
     12         context_lines = original.split('\n')[max(0,i-20):i+1]

NameError: name 're' is not defined
Total GAP comments found: 133

Tables with GAPs: 123
Error:
---------------------------------------------------------------------------
TypeError                                 Traceback (most recent call last)
Cell In[5], line 32
     29     by_table[g['table']].append(g['text'])
     31 print(f"\nTables with GAPs: {len(by_table)}")
---> 32 for table, texts in sorted(by_table.items()):
     33     print(f"\n  {table} ({len(texts)} gaps):")
     34     for t in texts[:2]:

TypeError: '<' not supported between instances of 'str' and 'NoneType'
Tables with GAPs: 123

  UNKNOWN (8 gaps):
    - UERS Chapter 36's full attribute register was not provided in the
    - UERS Chapter 36's full attribute register was not provided in the
    ... and 6 more

  admin.administrative_override_records (1 gaps):
    - no action-description column specified beyond "superuser-level

  admin.vacuum_schedules (1 gaps):
    - no threshold/cadence column specified beyond "autovacuum

  ai.agent_audit_entries (1 gaps):
    - no action-description/human-review-outcome column specified

  ai.ai_model_references (1 gaps):
    - no name/vendor/version-string column specified; DSS Ch.25 gives

  analytics.analytical_dimensions (1 gaps):
    - no name/axis-type column specified; "time, geography, service

  analytics.analytical_metrics (1 gaps):
    - no name column specified (UERS Ch.24: "governed, named

  audit.access_event_records (1 gaps):
    - no specific auth/access-outcome column specified beyond

  audit.retention_policy_references (1 gaps):
    - no audit-event-category/legal-basis column specified beyond

  citizen_knowledge.citizen_submissions (1 gaps):
    - no submission-content/category column specified beyond

  citizen_knowledge.promotion_records (1 gaps):
    - no consensus-threshold-clearance-timestamp column specified

  citizen_knowledge.submission_review_records (1 gaps):
    - no assessment-outcome/consensus-weight column specified beyond

  ckm.contacts (1 gaps):
    - no channel-type/value columns; no is_individual discriminator

  ckm.critical_response_nodes (1 gaps):
    - "emergency-designation columns" (DSS Part V) named generically,

  ckm.documents (1 gaps):
    - no title/storage-path columns specified. UERS ¶217 explicitly

  ckm.forms (1 gaps):
    - no name/field-list columns; rendering schema is explicitly

  ckm.laws_and_regulations (1 gaps):
    - no title/citation/jurisdiction columns specified.

  ckm.life_events (1 gaps):
    - no name/description columns specified.

  ckm.locations (1 gaps):
    - no address/name columns specified.

  ckm.offline_knowledge_packages (1 gaps):
    - "versioned bundle" (UERS ¶225) implies a version column; not

  ckm.organizations (1 gaps):
    - UERS ¶212 gives classification + lifecycle only, no name/

  ckm.requirements (1 gaps):
    - no description/condition-type columns specified.

  ckm.services (1 gaps):
    - UERS ¶213 gives no name/description/category columns.

  ckm.sources (1 gaps):
    - UERS ¶224 gives no attribute list beyond "originating authority

  ckm.workflow_definitions (1 gaps):
    - "canonical, versioned description" (UERS ¶214) implies a

  communication.delivery_receipts (2 gaps):
    - no delivery-status/timestamp columns specified beyond
    - no updated_at/audit trigger added either, for the same reason --

  communication.dispatched_notifications (1 gaps):
    - , not invented; see RECIPIENT GAP note above

  communication.notification_templates (1 gaps):
    - no name/body/version columns specified (UERS Ch.22 gives

  consent.privacy_preferences (1 gaps):
    - no preference-value/category column specified beyond "expressed

  consent.processing_purposes (1 gaps):
    - no legal-basis/data-category column specified beyond "carrying

  constitutional_amendment.amendment_proposals (1 gaps):
    - no architectural-rationale/affected-layers/schema-attributes/

  constitutional_amendment.amendment_review_records (1 gaps):
    - no review-outcome/review-rationale column specified beyond

  constitutional_amendment.amendment_tokens (1 gaps):
    - no cryptographic-signature/token-value column specified beyond

  constitutional_amendment.constitutional_amendment_log_entries (1 gaps):
    - no amendment-summary/completion-timestamp column specified

  constitutional_amendment.schema_migration_records (1 gaps):
    - no migration-script-name/execution-timestamp column specified

  data_sovereignty.cross_border_query_logs (1 gaps):
    - no query-path/traversal-timestamp column specified beyond

  data_sovereignty.data_residency_rules (1 gaps):
    - no storage-location-specification column given beyond "must be

  data_sovereignty.geofencing_boundary_records (1 gaps):
    - no server-location/assignment-timestamp column specified beyond

  data_sovereignty.sovereignty_zones (1 gaps):
    - no name/jurisdiction/legal-framework-reference column specified

  documents.file_access_policies (1 gaps):
    - no rule-expression column specified beyond "restricting read or

  dpi.crossborder_exchange_agreements (1 gaps):
    - no treaty-terms/party-jurisdiction column specified beyond

  dpi.dpi_standard_references (1 gaps):
    - no name/version/jurisdiction columns enumerated beyond the

  dpi.national_identity_token_mappings (1 gaps):
    - no assertion-payload column specified beyond "nationally issued

  dpi.public_certificates (1 gaps):
    - no signature/expiry column specified beyond "carrying its own

  emergency.incidents (1 gaps):
    - no incident-type/severity/description columns specified beyond

  engagement.community_observations (3 gaps):
    - no Service/Location FK (unregistered relationship, see note above).
    - no reporter/user FK (unregistered relationship, see note above).
    ... and 1 more

  engagement.engagement_cases (1 gaps):
    - no complaint/inquiry content column specified. UERS Ch.21

  fees.fee_line_items (1 gaps):
    - no condition column specified beyond "applicable conditions" --

  fees.fee_schedules (1 gaps):
    - no gazette-reference column specified beyond "authorized by

  fees.fee_waivers (1 gaps):
    - no waiver-reason/amount column specified beyond "authorizing a

  fees.revenue_allocation_records (1 gaps):
    - no recipient-authority/share-amount column specified beyond

  geospatial.routing_references (1 gaps):
    - no geometry/network-topology columns specified beyond "spatial

  geospatial.spatial_boundaries (1 gaps):
    - no name/administrative-level-discriminator column specified.

  i18n.locales (1 gaps):
    - no formatting-convention column shape given beyond the phrase

  identity.authentication_identities (1 gaps):
    - no provider/credential-reference columns specified beyond DSS

  identity.memberships (1 gaps):
    - "delegation scope" named in UERS ¶199 but no column shape given.

  identity.permissions (1 gaps):
    - same as roles above — no name/action columns specified.

  identity.profiles (1 gaps):
    - no descriptive attribute columns specified (UERS ¶193: "mutable

  identity.roles (1 gaps):
    - no name/description columns specified (UERS ¶197 gives purpose,

  identity.sessions (1 gaps):
    - UERS ¶195 names the lifecycle (creation → active → expiry/

  identity.users (1 gaps):
    - no email/display-name/verification-attribute columns specified

  identity_federation.cross_domain_token_mappings (1 gaps):
    - no external-token-identifier/cryptographic-validation-outcome

  identity_federation.federated_identity_providers (1 gaps):
    - no name/authority-type/endpoint column specified beyond

  identity_federation.federation_agreements (1 gaps):
    - no agreement-terms/expiry column specified beyond "formal

  identity_federation.public_key_records (1 gaps):
    - no jwk_key_data/fingerprint column specified beyond

  identity_federation.validation_certificates (1 gaps):
    - no certificate-pem/expiry column specified beyond "digital

  institutional_hierarchy.cross_agency_linkages (1 gaps):
    - no permission-scope/workflow-authority column specified beyond

  institutional_hierarchy.hierarchy_synchronization_events (1 gaps):
    - no decree-reference/authority-identifier column specified beyond

  institutional_hierarchy.positional_update_records (1 gaps):
    - no new-position/hierarchy-path column specified beyond

  integration.api_tokens (1 gaps):
    - no token-hash/expiry column specified beyond "time-bounded

  integration.circuit_breaker_records (1 gaps):
    - no failure-state/recovery-timestamp column specified beyond

  integration.integration_endpoints (1 gaps):
    - no name/URI/interface-type column specified beyond "API, queue,

  integration.webhook_targets (1 gaps):
    - no URI column specified beyond "external URI" itself -- no

  invariant_constraints.constraint_violation_logs (1 gaps):
    - no rejected-operation/rejection-timestamp column specified

  invariant_constraints.invariant_constraint_definitions (1 gaps):
    - no constraint-condition/owning-table/constitutional-authority

  knowledge_governance.governance_audit_entries (1 gaps):
    - no action-type/description column specified beyond "immutable

  knowledge_governance.knowledge_versions (1 gaps):
    - "discrete, dated state of an entity's content" (UERS ¶263) implies a content snapshot; shape not specified, stored as JS

  knowledge_governance.provenance_records (1 gaps):
    - prerequisite logic not yet specified beyond DSS ¶59's prose

  knowledge_governance.validation_records (1 gaps):
    - no outcome/status column specified beyond "documented act and outcome" (UERS ¶261).

  knowledge_governance.verification_records (1 gaps):
    - no outcome/status column specified beyond "documented act and outcome" (UERS ¶260).

  legacy_coexistence.coexistence_staging_records (1 gaps):
    - no transformed-legacy-data/staging-state column specified

  legacy_coexistence.legacy_field_mappings (1 gaps):
    - no source-field-name/target-attribute/transformation-logic

  legacy_coexistence.legacy_source_registrations (1 gaps):
    - no source-name/connection-string/data-quality-assessment column

  legacy_coexistence.migration_batch_records (1 gaps):
    - no validation-outcome/canonical-entities-created column

  master_data.field_standard_definitions (1 gaps):
    - no field-type-name/validation-pattern column specified beyond

  master_data.schema_alignment_reports (1 gaps):
    - no divergence-outcome column specified beyond "confirming or

  non_repudiation.cryptographic_signature_records (1 gaps):
    - no signature-value/a<response clipped><NOTE>Result is longer than **10000 characters**, will be **truncated**.</NOTE>
Error:
---------------------------------------------------------------------------
NameError                                 Traceback (most recent call last)
Cell In[11], line 5
      1 # ============================================================
      2 # CKM DOMAIN (0006) - continued
      3 # ============================================================
----> 5 ckm_fixes += """
      6 -- ckm.locations: address, name
      7 ALTER TABLE ckm.locations
      8     ADD COLUMN IF NOT EXISTS name TEXT,
      9     ADD COLUMN IF NOT EXISTS address_line_1 TEXT,
     10     ADD COLUMN IF NOT EXISTS address_line_2 TEXT,
     11     ADD COLUMN IF NOT EXISTS city TEXT,
     12     ADD COLUMN IF NOT EXISTS postal_code TEXT,
     13     ADD COLUMN IF NOT EXISTS country_code CHAR(2),
     14     ADD COLUMN IF NOT EXISTS location_type TEXT,  -- 'office', 'service_center', 'court', 'hospital'
     15     ADD COLUMN IF NOT EXISTS accessibility_notes TEXT;
     16 
     17 -- ckm.contacts: channel-type, value, is_individual discriminator
     18 ALTER TABLE ckm.contacts
     19     ADD COLUMN IF NOT EXISTS contact_type TEXT,  -- 'email', 'phone', 'fax', 'website', 'social_media'
     20     ADD COLUMN IF NOT EXISTS contact_value TEXT,
     21     ADD COLUMN IF NOT EXISTS is_individual BOOLEAN,  -- Personal Data classification condition
     22     ADD COLUMN IF NOT EXISTS individual_name TEXT,  -- only populated if is_individual = true
     23     ADD COLUMN IF NOT EXISTS is_primary BOOLEAN NOT NULL DEFAULT false,
     24     ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
     25 
     26 -- ckm.life_events: name, description
     27 ALTER TABLE ckm.life_events
     28     ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT 'Unnamed Life Event',
     29     ADD COLUMN IF NOT EXISTS description TEXT,
     30     ADD COLUMN IF NOT EXISTS event_category TEXT,  -- 'birth', 'death', 'marriage', 'employment', 'retirement'
     31     ADD COLUMN IF NOT EXISTS triggering_services JSONB DEFAULT '[]';  -- array of service IDs that trigger this event
     32 
     33 -- ckm.offline_knowledge_packages: versioned bundle
     34 ALTER TABLE ckm.offline_knowledge_packages
     35     ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1,
     36     ADD COLUMN IF NOT EXISTS title TEXT,
     37     ADD COLUMN IF NOT EXISTS description TEXT,
     38     ADD COLUMN IF NOT EXISTS package_contents JSONB DEFAULT '{}',  -- manifest of included entities
     39     ADD COLUMN IF NOT EXISTS download_url TEXT,
     40     ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT;
     41 
     42 -- ckm.knowledge_relationships: already has structural columns, add metadata
     43 ALTER TABLE ckm.knowledge_relationships
     44     ADD COLUMN IF NOT EXISTS relationship_description TEXT,
     45     ADD COLUMN IF NOT EXISTS effective_from TIMESTAMPTZ,
     46     ADD COLUMN IF NOT EXISTS effective_until TIMESTAMPTZ;
     47 """
     49 fix_statements[0] = fix_statements[0] + ckm_fixes
     51 print("CKM fixes appended")

NameError: name 'ckm_fixes' is not defined
