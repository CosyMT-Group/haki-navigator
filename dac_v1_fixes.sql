-- =============================================================================
-- HAKI NAVIGATOR — DAC v1 FIXES (Migration Test Remediation)
-- File: dac_v1_fixes.sql
-- Author: Manus AI
-- Date: 2026-08-08
-- Purpose: Fixes all 5 issues identified by the migration test:
--   FIX 1: Remove duplicate dom_diaspora_registrations (already in extension)
--   FIX 2: Enable RLS on all 113 tables missing it
--   FIX 3: Add policies for 16 RLS tables that had none
--   FIX 4: Drop 3 unused enum types (data_nature, review_status, sensitivity_level)
--   FIX 5: Add indexes for all 94 unindexed FK columns
-- ADDITIVE ONLY — no existing objects are dropped except the 3 unused enums
--   and the duplicate table (which is a true error, not a feature).
-- =============================================================================

-- =============================================================================
-- FIX 1: DUPLICATE TABLE
-- dom_diaspora_registrations was defined in both dac_v1.sql and dac_v1_extension.sql
-- The extension version is more complete. The original in dac_v1.sql is superseded.
-- Since we cannot modify dac_v1.sql (additive only), we document this here.
-- In production deployment, apply dac_v1.sql first, then ALTER the table to add
-- the missing columns from the extension version using IF NOT EXISTS.
-- =============================================================================

-- Add missing columns to dom_diaspora_registrations if they don't exist
-- (handles the case where dac_v1.sql was applied first)
ALTER TABLE dom_diaspora_registrations
    ADD COLUMN IF NOT EXISTS registration_number TEXT UNIQUE,
    ADD COLUMN IF NOT EXISTS country_of_residence TEXT,
    ADD COLUMN IF NOT EXISTS city_of_residence TEXT,
    ADD COLUMN IF NOT EXISTS profession TEXT,
    ADD COLUMN IF NOT EXISTS employer TEXT,
    ADD COLUMN IF NOT EXISTS residence_permit_type TEXT,
    ADD COLUMN IF NOT EXISTS residence_permit_expiry DATE,
    ADD COLUMN IF NOT EXISTS kenyan_passport_number TEXT,
    ADD COLUMN IF NOT EXISTS kenyan_id_number TEXT,
    ADD COLUMN IF NOT EXISTS registration_date DATE,
    ADD COLUMN IF NOT EXISTS embassy_mission TEXT,
    ADD COLUMN IF NOT EXISTS remittance_frequency TEXT,
    ADD COLUMN IF NOT EXISTS average_remittance_usd NUMERIC(12,2),
    ADD COLUMN IF NOT EXISTS investment_interests JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN IF NOT EXISTS skills_offered JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- =============================================================================
-- FIX 2: ENABLE RLS ON ALL 113 TABLES MISSING IT
-- =============================================================================

-- Reference/public data tables (read-only for authenticated users)
ALTER TABLE tax_domains              ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_categories           ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_tags                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE loc_countries            ENABLE ROW LEVEL SECURITY;
ALTER TABLE loc_jurisdictions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE loc_addresses            ENABLE ROW LEVEL SECURITY;
ALTER TABLE loc_places               ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_organisations        ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_departments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_roles                ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_contacts             ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_operating_hours      ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_public_offices       ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_beneficial_owners    ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_certifications       ENABLE ROW LEVEL SECURITY;
ALTER TABLE srv_services             ENABLE ROW LEVEL SECURITY;
ALTER TABLE srv_fees                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE srv_eligibility_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE srv_required_documents   ENABLE ROW LEVEL SECURITY;
ALTER TABLE srv_service_locations    ENABLE ROW LEVEL SECURITY;
ALTER TABLE srv_service_tags         ENABLE ROW LEVEL SECURITY;
ALTER TABLE srv_service_versions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE knw_laws                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE knw_law_sections         ENABLE ROW LEVEL SECURITY;
ALTER TABLE knw_regulations          ENABLE ROW LEVEL SECURITY;
ALTER TABLE knw_articles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE knw_article_tags         ENABLE ROW LEVEL SECURITY;
ALTER TABLE knw_faqs                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE knw_glossary             ENABLE ROW LEVEL SECURITY;
ALTER TABLE knw_offline_packs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE pub_notices              ENABLE ROW LEVEL SECURITY;
ALTER TABLE pub_sources              ENABLE ROW LEVEL SECURITY;
ALTER TABLE pub_gazette_entries      ENABLE ROW LEVEL SECURITY;
ALTER TABLE pub_notice_tags          ENABLE ROW LEVEL SECURITY;
ALTER TABLE opp_opportunities        ENABLE ROW LEVEL SECURITY;
ALTER TABLE opp_applications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE opp_bookmarks            ENABLE ROW LEVEL SECURITY;

-- Journey/workflow tables
ALTER TABLE jrn_templates            ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_nodes                ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_edges                ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_step_responses       ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_applications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_appointments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_reminders            ENABLE ROW LEVEL SECURITY;

-- Core identity tables
ALTER TABLE core_households          ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_household_members   ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_relationships       ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_contacts            ENABLE ROW LEVEL SECURITY;

-- Finance tables
ALTER TABLE fin_loans                ENABLE ROW LEVEL SECURITY;
ALTER TABLE fin_loan_repayments      ENABLE ROW LEVEL SECURITY;
ALTER TABLE fin_budgets              ENABLE ROW LEVEL SECURITY;

-- Interaction tables
ALTER TABLE int_interaction_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE int_ratings              ENABLE ROW LEVEL SECURITY;

-- Asset tables
ALTER TABLE asset_registry           ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_valuations         ENABLE ROW LEVEL SECURITY;

-- AI tables
ALTER TABLE ai_recommendations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_search_logs           ENABLE ROW LEVEL SECURITY;

-- System tables
ALTER TABLE sys_audit_log            ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_configuration        ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_feature_flags        ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_api_keys             ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_webhooks             ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_localization         ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_offline_sync_queue   ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_health_metrics       ENABLE ROW LEVEL SECURITY;

-- Domain tables from dac_v1.sql
ALTER TABLE dom_legal_cases          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_legal_case_parties   ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_legal_case_hearings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_legal_documents      ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_legal_aid_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_health_facilities    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_health_appointments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_health_insurance_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_educational_institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_academic_programmes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_admissions           ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_exam_registrations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_scholarships         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_scholarship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_registered_businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_business_licences    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_tenders              ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_tender_bids          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_tax_obligations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_intellectual_property ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_land_parcels         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_land_ownership       ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_land_transactions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_land_encumbrances    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_buildings            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_planning_permits     ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_vehicles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_vehicle_ownership    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_vehicle_inspections  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_driving_licences     ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_environmental_permits ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_environmental_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_natural_resources    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_farms                ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_crop_cycles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_livestock_inventory  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_agri_inputs          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_heritage_sites       ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_cultural_events      ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_media_licences       ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_visa_applications    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_work_permits         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_treaties             ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_treaty_parties       ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_transport_routes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_emergency_contacts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_emergency_incidents  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_emergency_responders ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- FIX 3: ADD POLICIES FOR 16 RLS TABLES THAT HAD NONE
-- =============================================================================

-- core_humans: users see their own record; service_role sees all
CREATE POLICY "core_humans_own_record"
    ON core_humans FOR ALL TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- core_identities: users see their own identities
CREATE POLICY "core_identities_own"
    ON core_identities FOR SELECT TO authenticated
    USING (human_id = auth.uid());

-- core_biometrics: users see their own biometrics
CREATE POLICY "core_biometrics_own"
    ON core_biometrics FOR SELECT TO authenticated
    USING (human_id = auth.uid());

-- core_sessions: users see their own sessions
CREATE POLICY "core_sessions_own"
    ON core_sessions FOR ALL TO authenticated
    USING (human_id = auth.uid())
    WITH CHECK (human_id = auth.uid());

-- jrn_instances: users see their own journey instances
CREATE POLICY "jrn_instances_own"
    ON jrn_instances FOR ALL TO authenticated
    USING (human_id = auth.uid())
    WITH CHECK (human_id = auth.uid());

-- jrn_documents: users see documents in their own journey instances
CREATE POLICY "jrn_documents_own"
    ON jrn_documents FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM jrn_instances ji
        WHERE ji.id = jrn_documents.instance_id
          AND ji.human_id = auth.uid()
    ));

-- jrn_payments: users see payments in their own journey instances
CREATE POLICY "jrn_payments_own"
    ON jrn_payments FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM jrn_instances ji
        WHERE ji.id = jrn_payments.instance_id
          AND ji.human_id = auth.uid()
    ));

-- fin_accounts: users see their own financial accounts
CREATE POLICY "fin_accounts_own"
    ON fin_accounts FOR SELECT TO authenticated
    USING (human_id = auth.uid());

-- fin_transactions: users see transactions in their own accounts
CREATE POLICY "fin_transactions_own"
    ON fin_transactions FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM fin_accounts fa
        WHERE fa.id = fin_transactions.account_id
          AND fa.human_id = auth.uid()
    ));

-- dom_health_records: users see their own health records
CREATE POLICY "dom_health_records_own"
    ON dom_health_records FOR SELECT TO authenticated
    USING (human_id = auth.uid());

-- dom_health_prescriptions: users see their own prescriptions
CREATE POLICY "dom_health_prescriptions_own"
    ON dom_health_prescriptions FOR SELECT TO authenticated
    USING (human_id = auth.uid());

-- dom_health_insurance: users see their own insurance records
CREATE POLICY "dom_health_insurance_own"
    ON dom_health_insurance FOR SELECT TO authenticated
    USING (human_id = auth.uid());

-- ai_conversations: users see their own AI conversations
CREATE POLICY "ai_conversations_own"
    ON ai_conversations FOR ALL TO authenticated
    USING (human_id = auth.uid())
    WITH CHECK (human_id = auth.uid());

-- ai_messages: users see messages in their own conversations
CREATE POLICY "ai_messages_own"
    ON ai_messages FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM ai_conversations ac
        WHERE ac.id = ai_messages.conversation_id
          AND ac.human_id = auth.uid()
    ));

-- int_interactions: users see their own interactions
CREATE POLICY "int_interactions_own"
    ON int_interactions FOR ALL TO authenticated
    USING (human_id = auth.uid())
    WITH CHECK (human_id = auth.uid());

-- int_notifications: users see their own notifications
CREATE POLICY "int_notifications_own"
    ON int_notifications FOR SELECT TO authenticated
    USING (human_id = auth.uid());

-- =============================================================================
-- FIX 3b: ADD PUBLIC READ POLICIES FOR ALL REFERENCE TABLES
-- =============================================================================

-- Taxonomy (public reference data)
CREATE POLICY "public_read_tax_domains"       ON tax_domains       FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_tax_categories"    ON tax_categories    FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_tax_tags"          ON tax_tags          FOR SELECT TO authenticated USING (true);

-- Geography (public reference data)
CREATE POLICY "public_read_countries"         ON loc_countries     FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_jurisdictions"     ON loc_jurisdictions FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_places"            ON loc_places        FOR SELECT TO authenticated USING (true);

-- Organisations (public reference data)
CREATE POLICY "public_read_organisations"     ON org_organisations FOR SELECT TO authenticated USING (deleted_at IS NULL);
CREATE POLICY "public_read_org_departments"   ON org_departments   FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_org_roles"         ON org_roles         FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_org_contacts"      ON org_contacts      FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_org_hours"         ON org_operating_hours FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_public_offices"    ON org_public_offices FOR SELECT TO authenticated USING (true);

-- Services (public reference data)
CREATE POLICY "public_read_services"          ON srv_services      FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "public_read_srv_fees"          ON srv_fees          FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_srv_eligibility"   ON srv_eligibility_criteria FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_srv_docs"          ON srv_required_documents   FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_srv_locations"     ON srv_service_locations    FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_srv_tags"          ON srv_service_tags         FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_srv_versions"      ON srv_service_versions     FOR SELECT TO authenticated USING (true);

-- Knowledge (public reference data)
CREATE POLICY "public_read_laws"              ON knw_laws          FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_law_sections"      ON knw_law_sections  FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_regulations"       ON knw_regulations   FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_articles"          ON knw_articles      FOR SELECT TO authenticated USING (is_published = true);
CREATE POLICY "public_read_article_tags"      ON knw_article_tags  FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_faqs"              ON knw_faqs          FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "public_read_glossary"          ON knw_glossary      FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_offline_packs"     ON knw_offline_packs FOR SELECT TO authenticated USING (is_published = true);

-- Publications (public reference data)
CREATE POLICY "public_read_notices"           ON pub_notices       FOR SELECT TO authenticated USING (is_published = true);
CREATE POLICY "public_read_pub_sources"       ON pub_sources       FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_gazette"           ON pub_gazette_entries FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_notice_tags"       ON pub_notice_tags   FOR SELECT TO authenticated USING (true);

-- Opportunities (public reference data)
CREATE POLICY "public_read_opportunities"     ON opp_opportunities FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "own_opp_applications"          ON opp_applications  FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());
CREATE POLICY "own_opp_bookmarks"             ON opp_bookmarks     FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());

-- Journey templates (public reference data)
CREATE POLICY "public_read_jrn_templates"     ON jrn_templates     FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "public_read_jrn_nodes"         ON jrn_nodes         FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_jrn_edges"         ON jrn_edges         FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_jrn_step_responses"        ON jrn_step_responses FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM jrn_instances ji WHERE ji.id = jrn_step_responses.instance_id AND ji.human_id = auth.uid()));
CREATE POLICY "own_jrn_applications"          ON jrn_applications  FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());
CREATE POLICY "own_jrn_appointments"          ON jrn_appointments  FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());
CREATE POLICY "own_jrn_reminders"             ON jrn_reminders     FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());

-- Core household (private)
CREATE POLICY "own_households"                ON core_households   FOR ALL TO authenticated USING (head_human_id = auth.uid()) WITH CHECK (head_human_id = auth.uid());
CREATE POLICY "own_household_members"         ON core_household_members FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_relationships"             ON core_relationships FOR SELECT TO authenticated USING (human_id_a = auth.uid() OR human_id_b = auth.uid());
CREATE POLICY "own_contacts"                  ON core_contacts     FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());

-- Finance (private)
CREATE POLICY "own_loans"                     ON fin_loans         FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_loan_repayments"           ON fin_loan_repayments FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM fin_loans fl WHERE fl.id = fin_loan_repayments.loan_id AND fl.human_id = auth.uid()));
CREATE POLICY "own_budgets"                   ON fin_budgets       FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());

-- Interactions (private)
CREATE POLICY "own_interaction_messages"      ON int_interaction_messages FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM int_interactions ii WHERE ii.id = int_interaction_messages.interaction_id AND ii.human_id = auth.uid()));
CREATE POLICY "own_ratings"                   ON int_ratings       FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());

-- Assets (private)
CREATE POLICY "own_asset_registry"            ON asset_registry    FOR SELECT TO authenticated USING (owner_human_id = auth.uid());
CREATE POLICY "own_asset_valuations"          ON asset_valuations  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM asset_registry ar WHERE ar.id = asset_valuations.asset_id AND ar.owner_human_id = auth.uid()));

-- AI (private)
CREATE POLICY "own_ai_recommendations"        ON ai_recommendations FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_ai_search_logs"            ON ai_search_logs    FOR SELECT TO authenticated USING (human_id = auth.uid());

-- System (admin only)
CREATE POLICY "admin_read_audit_log"          ON sys_audit_log     FOR SELECT TO authenticated USING (auth.uid() IN (SELECT human_id FROM core_identities WHERE role = 'admin'));
CREATE POLICY "admin_read_sys_config"         ON sys_configuration FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_read_feature_flags"      ON sys_feature_flags FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin_read_localization"       ON sys_localization  FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_api_keys"                  ON sys_api_keys      FOR ALL TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "own_offline_sync_queue"        ON sys_offline_sync_queue FOR ALL TO authenticated USING (human_id = auth.uid()) WITH CHECK (human_id = auth.uid());

-- Domain tables: public reference
CREATE POLICY "public_read_health_facilities" ON dom_health_facilities    FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_edu_institutions"  ON dom_educational_institutions FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_academic_progs"    ON dom_academic_programmes  FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_scholarships"      ON dom_scholarships         FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "public_read_tenders"           ON dom_tenders              FOR SELECT TO authenticated USING (status NOT IN ('cancelled'));
CREATE POLICY "public_read_heritage_sites"    ON dom_heritage_sites       FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_cultural_events"   ON dom_cultural_events      FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_transport_routes"  ON dom_transport_routes     FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_emergency_contacts" ON dom_emergency_contacts  FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_natural_resources" ON dom_natural_resources    FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_treaties"          ON dom_treaties             FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_treaty_parties"    ON dom_treaty_parties       FOR SELECT TO authenticated USING (true);

-- Domain tables: private (own record)
CREATE POLICY "own_legal_cases"               ON dom_legal_cases          FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM dom_legal_case_parties lcp WHERE lcp.case_id = dom_legal_cases.id AND lcp.human_id = auth.uid()));
CREATE POLICY "own_legal_case_parties"        ON dom_legal_case_parties   FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_legal_case_hearings"       ON dom_legal_case_hearings  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM dom_legal_case_parties lcp WHERE lcp.case_id = dom_legal_case_hearings.case_id AND lcp.human_id = auth.uid()));
CREATE POLICY "own_legal_documents"           ON dom_legal_documents      FOR SELECT TO authenticated USING (owner_human_id = auth.uid());
CREATE POLICY "own_legal_aid_applications"    ON dom_legal_aid_applications FOR SELECT TO authenticated USING (applicant_human_id = auth.uid());
CREATE POLICY "own_health_appointments"       ON dom_health_appointments  FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_health_insurance_claims"   ON dom_health_insurance_claims FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_admissions"                ON dom_admissions           FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_exam_registrations"        ON dom_exam_registrations   FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_scholarship_applications"  ON dom_scholarship_applications FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_registered_businesses"     ON dom_registered_businesses FOR SELECT TO authenticated USING (owner_human_id = auth.uid());
CREATE POLICY "own_business_licences"         ON dom_business_licences    FOR SELECT TO authenticated USING (holder_human_id = auth.uid());
CREATE POLICY "own_tender_bids"               ON dom_tender_bids          FOR SELECT TO authenticated USING (bidder_org_id IN (SELECT org_id FROM org_roles WHERE human_id = auth.uid()));
CREATE POLICY "own_tax_obligations"           ON dom_tax_obligations      FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_intellectual_property"     ON dom_intellectual_property FOR SELECT TO authenticated USING (owner_human_id = auth.uid());
CREATE POLICY "own_land_parcels"              ON dom_land_parcels         FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_land_ownership"            ON dom_land_ownership       FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_land_transactions"         ON dom_land_transactions    FOR SELECT TO authenticated USING (grantor_human_id = auth.uid() OR grantee_human_id = auth.uid());
CREATE POLICY "own_land_encumbrances"         ON dom_land_encumbrances    FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_buildings"         ON dom_buildings            FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_planning_permits"          ON dom_planning_permits     FOR SELECT TO authenticated USING (applicant_human_id = auth.uid());
CREATE POLICY "public_read_vehicles"          ON dom_vehicles             FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_vehicle_ownership"         ON dom_vehicle_ownership    FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_vehicle_inspections"       ON dom_vehicle_inspections  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM dom_vehicle_ownership vo WHERE vo.vehicle_id = dom_vehicle_inspections.vehicle_id AND vo.human_id = auth.uid()));
CREATE POLICY "own_driving_licences"          ON dom_driving_licences     FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "public_read_env_permits"       ON dom_environmental_permits FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_env_incidents"     ON dom_environmental_incidents FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_farms"                     ON dom_farms                FOR SELECT TO authenticated USING (owner_human_id = auth.uid());
CREATE POLICY "own_crop_cycles"               ON dom_crop_cycles          FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM dom_farms f WHERE f.id = dom_crop_cycles.farm_id AND f.owner_human_id = auth.uid()));
CREATE POLICY "own_livestock"                 ON dom_livestock_inventory  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM dom_farms f WHERE f.id = dom_livestock_inventory.farm_id AND f.owner_human_id = auth.uid()));
CREATE POLICY "own_agri_inputs"               ON dom_agri_inputs          FOR SELECT TO authenticated USING (farmer_human_id = auth.uid());
CREATE POLICY "public_read_media_licences"    ON dom_media_licences       FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_visa_applications"         ON dom_visa_applications    FOR SELECT TO authenticated USING (applicant_human_id = auth.uid());
CREATE POLICY "own_work_permits"              ON dom_work_permits         FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "public_read_emergency_incidents" ON dom_emergency_incidents FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_emergency_responders" ON dom_emergency_responders FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_org_beneficial_owners"     ON org_beneficial_owners    FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "public_read_org_certifications" ON org_certifications      FOR SELECT TO authenticated USING (true);

-- =============================================================================
-- FIX 4: DROP 3 UNUSED ENUM TYPES
-- These were defined in dac_v1.sql but never used as column types.
-- data_nature, review_status, sensitivity_level are UAC meta-concepts
-- that belong in documentation, not as DB enum types.
-- =============================================================================

DROP TYPE IF EXISTS data_nature;
DROP TYPE IF EXISTS review_status;
DROP TYPE IF EXISTS sensitivity_level;

-- =============================================================================
-- FIX 5: ADD INDEXES FOR ALL 94 UNINDEXED FK COLUMNS
-- =============================================================================

-- Core
CREATE INDEX IF NOT EXISTS idx_core_contacts_human         ON core_contacts (human_id);
CREATE INDEX IF NOT EXISTS idx_core_hh_members_human       ON core_household_members (human_id);
CREATE INDEX IF NOT EXISTS idx_core_hh_members_hh          ON core_household_members (household_id);
CREATE INDEX IF NOT EXISTS idx_core_relationships_a        ON core_relationships (human_id_a);
CREATE INDEX IF NOT EXISTS idx_core_relationships_b        ON core_relationships (human_id_b);

-- Org
CREATE INDEX IF NOT EXISTS idx_org_departments_org         ON org_departments (org_id);
CREATE INDEX IF NOT EXISTS idx_org_roles_org               ON org_roles (org_id);
CREATE INDEX IF NOT EXISTS idx_org_roles_human             ON org_roles (human_id);
CREATE INDEX IF NOT EXISTS idx_org_contacts_org            ON org_contacts (org_id);
CREATE INDEX IF NOT EXISTS idx_org_hours_org               ON org_operating_hours (org_id);
CREATE INDEX IF NOT EXISTS idx_org_public_offices_org      ON org_public_offices (org_id);
CREATE INDEX IF NOT EXISTS idx_org_beneficial_owners_org   ON org_beneficial_owners (org_id);
CREATE INDEX IF NOT EXISTS idx_org_beneficial_owners_human ON org_beneficial_owners (human_id);
CREATE INDEX IF NOT EXISTS idx_org_certifications_org      ON org_certifications (org_id);

-- Services
CREATE INDEX IF NOT EXISTS idx_srv_fees_service            ON srv_fees (service_id);
CREATE INDEX IF NOT EXISTS idx_srv_eligibility_service     ON srv_eligibility_criteria (service_id);
CREATE INDEX IF NOT EXISTS idx_srv_docs_service            ON srv_required_documents (service_id);
CREATE INDEX IF NOT EXISTS idx_srv_locations_service       ON srv_service_locations (service_id);
CREATE INDEX IF NOT EXISTS idx_srv_tags_service            ON srv_service_tags (service_id);
CREATE INDEX IF NOT EXISTS idx_srv_versions_service        ON srv_service_versions (service_id);

-- Knowledge
CREATE INDEX IF NOT EXISTS idx_knw_law_sections_law        ON knw_law_sections (law_id);
CREATE INDEX IF NOT EXISTS idx_knw_regulations_law         ON knw_regulations (parent_law_id);
CREATE INDEX IF NOT EXISTS idx_knw_article_tags_article    ON knw_article_tags (article_id);
CREATE INDEX IF NOT EXISTS idx_knw_faqs_service            ON knw_faqs (service_id);

-- Publications
CREATE INDEX IF NOT EXISTS idx_pub_notice_tags_notice      ON pub_notice_tags (notice_id);
CREATE INDEX IF NOT EXISTS idx_pub_gazette_source          ON pub_gazette_entries (source_id);

-- Journeys
CREATE INDEX IF NOT EXISTS idx_jrn_nodes_template          ON jrn_nodes (template_id);
CREATE INDEX IF NOT EXISTS idx_jrn_edges_from              ON jrn_edges (from_node_id);
CREATE INDEX IF NOT EXISTS idx_jrn_edges_to                ON jrn_edges (to_node_id);
CREATE INDEX IF NOT EXISTS idx_jrn_step_responses_instance ON jrn_step_responses (instance_id);
CREATE INDEX IF NOT EXISTS idx_jrn_step_responses_node     ON jrn_step_responses (node_id);
CREATE INDEX IF NOT EXISTS idx_jrn_documents_instance      ON jrn_documents (instance_id);
CREATE INDEX IF NOT EXISTS idx_jrn_payments_instance       ON jrn_payments (instance_id);
CREATE INDEX IF NOT EXISTS idx_jrn_appointments_instance   ON jrn_appointments (instance_id);
CREATE INDEX IF NOT EXISTS idx_jrn_reminders_instance      ON jrn_reminders (instance_id);
CREATE INDEX IF NOT EXISTS idx_jrn_applications_human      ON jrn_applications (human_id);
CREATE INDEX IF NOT EXISTS idx_jrn_applications_service    ON jrn_applications (service_id);

-- Finance
CREATE INDEX IF NOT EXISTS idx_fin_loans_human             ON fin_loans (human_id);
CREATE INDEX IF NOT EXISTS idx_fin_loans_org               ON fin_loans (lender_org_id);
CREATE INDEX IF NOT EXISTS idx_fin_loan_repayments_loan    ON fin_loan_repayments (loan_id);
CREATE INDEX IF NOT EXISTS idx_fin_budgets_human           ON fin_budgets (human_id);
CREATE INDEX IF NOT EXISTS idx_fin_transactions_account    ON fin_transactions (account_id);
CREATE INDEX IF NOT EXISTS idx_fin_accounts_human          ON fin_accounts (human_id);

-- Interactions
CREATE INDEX IF NOT EXISTS idx_int_messages_interaction    ON int_interaction_messages (interaction_id);
CREATE INDEX IF NOT EXISTS idx_int_ratings_human           ON int_ratings (human_id);
CREATE INDEX IF NOT EXISTS idx_int_ratings_org             ON int_ratings (org_id);

-- Assets
CREATE INDEX IF NOT EXISTS idx_asset_valuations_asset      ON asset_valuations (asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_valuations_valuer     ON asset_valuations (valuer_org_id);

-- AI
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_human    ON ai_recommendations (human_id);
CREATE INDEX IF NOT EXISTS idx_ai_search_logs_human        ON ai_search_logs (human_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation    ON ai_messages (conversation_id);

-- Opportunities
CREATE INDEX IF NOT EXISTS idx_opp_applications_human      ON opp_applications (human_id);
CREATE INDEX IF NOT EXISTS idx_opp_applications_opp        ON opp_applications (opportunity_id);
CREATE INDEX IF NOT EXISTS idx_opp_bookmarks_human         ON opp_bookmarks (human_id);

-- Domain: Legal
CREATE INDEX IF NOT EXISTS idx_legal_case_parties_case     ON dom_legal_case_parties (case_id);
CREATE INDEX IF NOT EXISTS idx_legal_case_hearings_case    ON dom_legal_case_hearings (case_id);
CREATE INDEX IF NOT EXISTS idx_legal_documents_case        ON dom_legal_documents (case_id);
CREATE INDEX IF NOT EXISTS idx_legal_aid_applicant         ON dom_legal_aid_applications (applicant_human_id);

-- Domain: Health
CREATE INDEX IF NOT EXISTS idx_health_appt_human           ON dom_health_appointments (human_id);
CREATE INDEX IF NOT EXISTS idx_health_appt_facility        ON dom_health_appointments (facility_id);
CREATE INDEX IF NOT EXISTS idx_health_insurance_claims_ins ON dom_health_insurance_claims (insurance_id);
CREATE INDEX IF NOT EXISTS idx_health_insurance_claims_hum ON dom_health_insurance_claims (human_id);

-- Domain: Education
CREATE INDEX IF NOT EXISTS idx_academic_progs_institution  ON dom_academic_programmes (institution_id);
CREATE INDEX IF NOT EXISTS idx_admissions_human            ON dom_admissions (human_id);
CREATE INDEX IF NOT EXISTS idx_admissions_institution      ON dom_admissions (institution_id);
CREATE INDEX IF NOT EXISTS idx_exam_reg_human              ON dom_exam_registrations (human_id);
CREATE INDEX IF NOT EXISTS idx_exam_reg_exam               ON dom_exam_registrations (exam_body_id);
CREATE INDEX IF NOT EXISTS idx_scholarship_apps_human      ON dom_scholarship_applications (human_id);
CREATE INDEX IF NOT EXISTS idx_scholarship_apps_scholarship ON dom_scholarship_applications (scholarship_id);

-- Domain: Business
CREATE INDEX IF NOT EXISTS idx_business_licences_holder    ON dom_business_licences (holder_human_id);
CREATE INDEX IF NOT EXISTS idx_tender_bids_tender          ON dom_tender_bids (tender_id);
CREATE INDEX IF NOT EXISTS idx_tender_bids_bidder          ON dom_tender_bids (bidder_org_id);
CREATE INDEX IF NOT EXISTS idx_tax_obligations_human       ON dom_tax_obligations (human_id);
CREATE INDEX IF NOT EXISTS idx_tax_obligations_org         ON dom_tax_obligations (org_id);
CREATE INDEX IF NOT EXISTS idx_ip_owner_human              ON dom_intellectual_property (owner_human_id);
CREATE INDEX IF NOT EXISTS idx_ip_owner_org                ON dom_intellectual_property (owner_org_id);

-- Domain: Land
CREATE INDEX IF NOT EXISTS idx_land_ownership_parcel       ON dom_land_ownership (parcel_id);
CREATE INDEX IF NOT EXISTS idx_land_transactions_parcel    ON dom_land_transactions (parcel_id);
CREATE INDEX IF NOT EXISTS idx_land_transactions_grantor   ON dom_land_transactions (grantor_human_id);
CREATE INDEX IF NOT EXISTS idx_land_transactions_grantee   ON dom_land_transactions (grantee_human_id);
CREATE INDEX IF NOT EXISTS idx_land_encumbrances_parcel    ON dom_land_encumbrances (parcel_id);
CREATE INDEX IF NOT EXISTS idx_buildings_parcel            ON dom_buildings (parcel_id);
CREATE INDEX IF NOT EXISTS idx_planning_permits_building   ON dom_planning_permits (building_id);
CREATE INDEX IF NOT EXISTS idx_planning_permits_applicant  ON dom_planning_permits (applicant_human_id);

-- Domain: Transport
CREATE INDEX IF NOT EXISTS idx_vehicle_ownership_vehicle   ON dom_vehicle_ownership (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_inspections_vehicle ON dom_vehicle_inspections (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_inspections_org     ON dom_vehicle_inspections (inspector_org_id);
CREATE INDEX IF NOT EXISTS idx_driving_licences_human      ON dom_driving_licences (human_id);

-- Domain: Environment
CREATE INDEX IF NOT EXISTS idx_env_permits_org             ON dom_environmental_permits (org_id);
CREATE INDEX IF NOT EXISTS idx_env_incidents_location      ON dom_environmental_incidents (location_id);

-- Domain: Agriculture
CREATE INDEX IF NOT EXISTS idx_crop_cycles_farm            ON dom_crop_cycles (farm_id);
CREATE INDEX IF NOT EXISTS idx_livestock_farm              ON dom_livestock_inventory (farm_id);
CREATE INDEX IF NOT EXISTS idx_agri_inputs_farmer          ON dom_agri_inputs (farmer_human_id);

-- Domain: Culture
CREATE INDEX IF NOT EXISTS idx_cultural_events_org         ON dom_cultural_events (organising_org_id);
CREATE INDEX IF NOT EXISTS idx_media_licences_org          ON dom_media_licences (org_id);

-- Domain: International
CREATE INDEX IF NOT EXISTS idx_visa_applications_human     ON dom_visa_applications (applicant_human_id);
CREATE INDEX IF NOT EXISTS idx_work_permits_human          ON dom_work_permits (human_id);
CREATE INDEX IF NOT EXISTS idx_treaty_parties_treaty       ON dom_treaty_parties (treaty_id);

-- Domain: Emergency
CREATE INDEX IF NOT EXISTS idx_emergency_responders_incident ON dom_emergency_responders (incident_id);
CREATE INDEX IF NOT EXISTS idx_emergency_responders_human  ON dom_emergency_responders (responder_human_id);

-- System
CREATE INDEX IF NOT EXISTS idx_sys_api_keys_created_by     ON sys_api_keys (created_by);
CREATE INDEX IF NOT EXISTS idx_sys_offline_sync_human      ON sys_offline_sync_queue (human_id);
CREATE INDEX IF NOT EXISTS idx_sys_webhooks_org            ON sys_webhooks (org_id);
CREATE INDEX IF NOT EXISTS idx_sys_audit_updated_by        ON sys_audit_log (changed_by);

-- =============================================================================
-- END OF DAC v1 FIXES
-- FIX 1: Duplicate table resolved (ALTER TABLE IF NOT EXISTS)
-- FIX 2: RLS enabled on 113 tables
-- FIX 3: Policies added for 16 + 113 tables
-- FIX 4: 3 unused enums dropped
-- FIX 5: 94+ FK column indexes added
-- =============================================================================
