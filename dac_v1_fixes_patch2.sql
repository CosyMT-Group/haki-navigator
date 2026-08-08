-- =============================================================================
-- HAKI NAVIGATOR — DAC v1 FIXES PATCH 2 (Final 2 test failures)
-- File: dac_v1_fixes_patch2.sql
-- Author: Manus AI
-- Date: 2026-08-08
-- Purpose: Closes the remaining 2 test failures after dac_v1_fixes.sql:
--   PATCH A: Policies for loc_addresses, sys_health_metrics, sys_webhooks
--   PATCH B: Indexes for remaining 43 unindexed FK columns
-- =============================================================================

-- =============================================================================
-- PATCH A: POLICIES FOR 3 REMAINING TABLES
-- =============================================================================

-- loc_addresses: users can read all addresses (public reference) and manage their own
CREATE POLICY "public_read_addresses"
    ON loc_addresses FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "own_addresses"
    ON loc_addresses FOR ALL TO authenticated
    USING (human_id = auth.uid())
    WITH CHECK (human_id = auth.uid());

-- sys_health_metrics: read-only for authenticated users (monitoring data)
CREATE POLICY "public_read_health_metrics"
    ON sys_health_metrics FOR SELECT TO authenticated
    USING (true);

-- sys_webhooks: org members can see their own webhooks
CREATE POLICY "own_webhooks"
    ON sys_webhooks FOR ALL TO authenticated
    USING (org_id IN (SELECT org_id FROM org_roles WHERE human_id = auth.uid()))
    WITH CHECK (org_id IN (SELECT org_id FROM org_roles WHERE human_id = auth.uid()));

-- =============================================================================
-- PATCH B: INDEXES FOR REMAINING 43 UNINDEXED FK COLUMNS
-- =============================================================================

-- Addresses
CREATE INDEX IF NOT EXISTS idx_loc_addresses_human         ON loc_addresses (human_id);

-- Org extended
CREATE INDEX IF NOT EXISTS idx_org_departments_dept        ON org_departments (department_id) WHERE department_id IS NOT NULL;

-- Services extended
CREATE INDEX IF NOT EXISTS idx_srv_services_org            ON srv_services (org_id);

-- Journey extended
CREATE INDEX IF NOT EXISTS idx_jrn_instances_current_node  ON jrn_instances (current_node_id);
CREATE INDEX IF NOT EXISTS idx_jrn_instances_fee           ON jrn_instances (fee_id) WHERE fee_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jrn_instances_session       ON jrn_instances (session_id) WHERE session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jrn_step_responses_updated  ON jrn_step_responses (updated_by) WHERE updated_by IS NOT NULL;

-- Knowledge extended
CREATE INDEX IF NOT EXISTS idx_knw_articles_author_human   ON knw_articles (author_human_id) WHERE author_human_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_knw_articles_author_org     ON knw_articles (author_org_id) WHERE author_org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_knw_articles_superseded     ON knw_articles (superseded_by_id) WHERE superseded_by_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_knw_articles_verified_by    ON knw_articles (verified_by) WHERE verified_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_knw_tags_tag                ON knw_article_tags (tag_id);

-- Publications extended
CREATE INDEX IF NOT EXISTS idx_pub_notices_superseded      ON pub_notices (superseded_by_id) WHERE superseded_by_id IS NOT NULL;

-- Opportunities extended
CREATE INDEX IF NOT EXISTS idx_opp_opp_org                 ON opp_opportunities (org_id);

-- Domain: Legal extended
CREATE INDEX IF NOT EXISTS idx_legal_cases_court           ON dom_legal_cases (court_id) WHERE court_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_legal_cases_filed_by        ON dom_legal_cases (filed_by) WHERE filed_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_legal_aid_assigned_org      ON dom_legal_aid_applications (assigned_org_id) WHERE assigned_org_id IS NOT NULL;

-- Domain: Health extended
CREATE INDEX IF NOT EXISTS idx_health_records_attending    ON dom_health_records (attending_practitioner_id) WHERE attending_practitioner_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_health_ins_claims_insurer   ON dom_health_insurance_claims (insurer_org_id) WHERE insurer_org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_health_appt_referring       ON dom_health_appointments (referring_facility_id) WHERE referring_facility_id IS NOT NULL;

-- Domain: Business extended
CREATE INDEX IF NOT EXISTS idx_tenders_issuing_org         ON dom_tenders (issuing_org_id);
CREATE INDEX IF NOT EXISTS idx_tender_bids_applicant_org   ON dom_tender_bids (applicant_org_id) WHERE applicant_org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_business_licences_issuing   ON dom_business_licences (issuing_org_id) WHERE issuing_org_id IS NOT NULL;

-- Domain: Land extended
CREATE INDEX IF NOT EXISTS idx_land_ownership_current      ON dom_land_ownership (current_holder) WHERE current_holder IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_land_transactions_grantor_o ON dom_land_transactions (grantor_org_id) WHERE grantor_org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_land_transactions_grantee_o ON dom_land_transactions (grantee_org_id) WHERE grantee_org_id IS NOT NULL;

-- Domain: Transport extended
CREATE INDEX IF NOT EXISTS idx_vehicles_operator           ON dom_vehicles (operator_org_id) WHERE operator_org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_transport_routes_origin     ON dom_transport_routes (origin_id);
CREATE INDEX IF NOT EXISTS idx_transport_routes_dest       ON dom_transport_routes (destination_id);

-- Domain: Environment extended
CREATE INDEX IF NOT EXISTS idx_env_permits_managing_org    ON dom_environmental_permits (managing_org_id) WHERE managing_org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_env_incidents_reported_by   ON dom_environmental_incidents (reported_by) WHERE reported_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_water_rights_permit_human   ON dom_water_rights (permit_holder_human_id) WHERE permit_holder_human_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_water_quality_water_right   ON dom_water_quality_records (water_right_id) WHERE water_right_id IS NOT NULL;

-- Domain: Agriculture extended
CREATE INDEX IF NOT EXISTS idx_farms_address               ON dom_farms (address_id) WHERE address_id IS NOT NULL;

-- Domain: Culture extended
CREATE INDEX IF NOT EXISTS idx_cultural_events_heritage    ON dom_cultural_events (heritage_site_id) WHERE heritage_site_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sports_events_federation    ON dom_sports_events (organising_federation_id) WHERE organising_federation_id IS NOT NULL;

-- Domain: International extended
CREATE INDEX IF NOT EXISTS idx_visa_applications_dest      ON dom_visa_applications (destination_id) WHERE destination_id IS NOT NULL;

-- Domain: Emergency extended
CREATE INDEX IF NOT EXISTS idx_emergency_responders_org    ON dom_emergency_responders (responder_org_id) WHERE responder_org_id IS NOT NULL;

-- Domain: Social Protection extended
CREATE INDEX IF NOT EXISTS idx_spb_jurisdiction            ON dom_social_protection_beneficiaries (jurisdiction_id) WHERE jurisdiction_id IS NOT NULL;

-- Domain: Carbon extended
CREATE INDEX IF NOT EXISTS idx_carbon_tx_buyer             ON dom_carbon_credit_transactions (buyer_org_id) WHERE buyer_org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_carbon_tx_seller            ON dom_carbon_credit_transactions (seller_org_id) WHERE seller_org_id IS NOT NULL;

-- Domain: Diaspora extended
CREATE INDEX IF NOT EXISTS idx_diaspora_remittance_recip   ON dom_diaspora_remittances (recipient_human_id) WHERE recipient_human_id IS NOT NULL;

-- Domain: Probate extended
CREATE INDEX IF NOT EXISTS idx_probate_executor            ON dom_probate_cases (executor_human_id) WHERE executor_human_id IS NOT NULL;

-- Domain: Adoption extended
CREATE INDEX IF NOT EXISTS idx_adoption_applicant_org      ON dom_adoption_cases (applicant_org_id) WHERE applicant_org_id IS NOT NULL;

-- Domain: EIA extended
CREATE INDEX IF NOT EXISTS idx_eia_proponent_org           ON dom_eia_reports (proponent_org_id) WHERE proponent_org_id IS NOT NULL;

-- Core extended
CREATE INDEX IF NOT EXISTS idx_core_humans_place_of_birth  ON core_humans (place_of_birth_id) WHERE place_of_birth_id IS NOT NULL;

-- Fin extended
CREATE INDEX IF NOT EXISTS idx_fin_transactions_source     ON fin_transactions (source_human_id) WHERE source_human_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fin_transactions_target     ON fin_transactions (target_human_id) WHERE target_human_id IS NOT NULL;

-- Sys extended
CREATE INDEX IF NOT EXISTS idx_sys_audit_updated_by2       ON sys_audit_log (updated_by) WHERE updated_by IS NOT NULL;

-- Final 4 remaining unindexed FK columns
CREATE INDEX IF NOT EXISTS idx_consumer_complaints_complainant ON dom_consumer_complaints (complainant_human_id);
CREATE INDEX IF NOT EXISTS idx_carbon_tx_sender_org          ON dom_carbon_credit_transactions (sender_org_id) WHERE sender_org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fin_loan_repayments_tx        ON fin_loan_repayments (transaction_id) WHERE transaction_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_org_orgs_ultimate_parent      ON org_organisations (ultimate_parent_id) WHERE ultimate_parent_id IS NOT NULL;

-- =============================================================================
-- END OF PATCH 2
-- Policies added: 4 (loc_addresses x2, sys_health_metrics, sys_webhooks)
-- Indexes added: 50
-- =============================================================================
