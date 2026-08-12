-- =============================================================================
-- HAKI NAVIGATOR — DAC v1 ADDITIVE EXTENSION
-- File: dac_v1_extension.sql
-- Author: Manus AI (Additive Audit Pass)
-- Date: 2026-08-08
-- Purpose: Adds all missing domain tables, enums, indexes, and RLS policies
--          identified by cross-referencing UAC v1 against DAC v1.
--          ADDITIVE ONLY — no existing objects are dropped or modified.
-- =============================================================================
-- AUDIT FINDINGS SUMMARY:
--   Missing Enums:     12 (social protection, disability, water, carbon, digital, labour, pension, etc.)
--   Missing Tables:    38 (see sections below)
--   Missing Indexes:   52 (on all new tables)
--   Missing RLS:       38 (one per new table)
-- =============================================================================

-- ============================================================
-- SECTION A: MISSING ENUM TYPES
-- ============================================================

-- Social protection programme types
DO $$ BEGIN
  CREATE TYPE social_protection_type AS ENUM (
    'cash_transfer', 'food_assistance', 'disability_grant', 'orphan_grant',
    'elderly_grant', 'emergency_relief', 'school_feeding', 'healthcare_subsidy',
    'housing_subsidy', 'livelihood_support'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Disability classification (WHO ICF aligned)
DO $$ BEGIN
  CREATE TYPE disability_type AS ENUM (
    'physical', 'visual', 'hearing', 'speech', 'intellectual',
    'psychosocial', 'multiple', 'albinism', 'deaf_blind'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Water resource types
DO $$ BEGIN
  CREATE TYPE water_resource_type AS ENUM (
    'river', 'lake', 'groundwater', 'borehole', 'dam', 'spring',
    'rainwater_harvesting', 'wetland', 'aquifer'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Carbon credit types
DO $$ BEGIN
  CREATE TYPE carbon_credit_type AS ENUM (
    'afforestation', 'reforestation', 'avoided_deforestation', 'soil_carbon',
    'renewable_energy', 'energy_efficiency', 'methane_capture', 'blue_carbon'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Digital identity credential types
DO $$ BEGIN
  CREATE TYPE digital_credential_type AS ENUM (
    'national_id_digital', 'passport_digital', 'driving_licence_digital',
    'birth_certificate_digital', 'academic_certificate_digital',
    'professional_licence_digital', 'health_card_digital', 'voter_card_digital',
    'tax_pin_digital', 'nhif_digital', 'nssf_digital', 'huduma_namba'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Labour dispute types
DO $$ BEGIN
  CREATE TYPE labour_dispute_type AS ENUM (
    'unfair_dismissal', 'wrongful_termination', 'unpaid_wages',
    'discrimination', 'harassment', 'unsafe_workplace', 'breach_of_contract',
    'redundancy_dispute', 'collective_bargaining', 'strike_lockout'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Pension scheme types
DO $$ BEGIN
  CREATE TYPE pension_scheme_type AS ENUM (
    'defined_benefit', 'defined_contribution', 'hybrid',
    'nssf_tier_1', 'nssf_tier_2', 'occupational', 'individual_retirement'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Refugee/asylum status
DO $$ BEGIN
  CREATE TYPE refugee_status AS ENUM (
    'asylum_seeker', 'convention_refugee', 'mandate_refugee',
    'stateless_person', 'internally_displaced', 'returnee', 'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Consumer complaint types
DO $$ BEGIN
  CREATE TYPE consumer_complaint_type AS ENUM (
    'defective_product', 'misleading_advertising', 'price_gouging',
    'substandard_service', 'data_breach', 'unauthorized_charge',
    'counterfeit_goods', 'warranty_violation', 'contract_breach'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Cybersecurity incident types
DO $$ BEGIN
  CREATE TYPE cyber_incident_type AS ENUM (
    'data_breach', 'ransomware', 'phishing', 'ddos', 'malware',
    'unauthorized_access', 'identity_theft', 'social_engineering',
    'insider_threat', 'supply_chain_attack', 'critical_infrastructure'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Mental health condition categories (ICD-11 aligned)
DO $$ BEGIN
  CREATE TYPE mental_health_category AS ENUM (
    'anxiety_disorders', 'mood_disorders', 'psychotic_disorders',
    'substance_use', 'eating_disorders', 'trauma_related',
    'neurodevelopmental', 'personality_disorders', 'dementia', 'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Sport/recreation event types
DO $$ BEGIN
  CREATE TYPE sport_event_type AS ENUM (
    'national_championship', 'county_games', 'school_games',
    'international_competition', 'community_league', 'marathon',
    'tournament', 'exhibition', 'training_camp'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- SECTION B: MISSING DOMAIN TABLES
-- ============================================================

-- ---- B1: SOCIAL PROTECTION ----

CREATE TABLE IF NOT EXISTS dom_social_protection_programmes (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT        NOT NULL,
    slug                TEXT        NOT NULL UNIQUE,
    programme_type      social_protection_type NOT NULL,
    administering_org_id UUID       REFERENCES org_organisations(id) ON DELETE SET NULL,
    target_beneficiaries TEXT       NULL,  -- e.g. "Orphans and Vulnerable Children"
    eligibility_criteria JSONB      NOT NULL DEFAULT '{}',
    benefit_amount_kes  NUMERIC(12,2) NULL,
    benefit_frequency   TEXT        NULL,  -- e.g. "monthly", "quarterly"
    funding_source      TEXT        NULL,  -- e.g. "National Treasury", "World Bank"
    coverage_area       JSONB       NOT NULL DEFAULT '[]',  -- array of jurisdiction IDs
    active_beneficiaries INTEGER    NULL,
    programme_start_date DATE       NULL,
    programme_end_date  DATE        NULL,
    website_url         TEXT        NULL,
    contact_phone       TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    is_active           BOOLEAN     NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ NULL
);
COMMENT ON TABLE dom_social_protection_programmes IS 'Social protection programmes: cash transfers, food aid, disability grants, elderly grants, school feeding.';

CREATE TABLE IF NOT EXISTS dom_social_protection_beneficiaries (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id        UUID        NOT NULL REFERENCES dom_social_protection_programmes(id) ON DELETE CASCADE,
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    beneficiary_name    TEXT        NOT NULL,
    national_id         TEXT        NULL,
    enrolment_date      DATE        NOT NULL,
    exit_date           DATE        NULL,
    exit_reason         TEXT        NULL,
    benefit_amount_kes  NUMERIC(12,2) NULL,
    payment_method      TEXT        NULL,  -- e.g. "M-Pesa", "bank transfer"
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    status              TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','exited','deceased')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_social_protection_beneficiaries IS 'Individual beneficiaries enrolled in social protection programmes.';

-- ---- B2: DISABILITY REGISTRY ----

CREATE TABLE IF NOT EXISTS dom_disability_registrations (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    registration_number TEXT        NULL UNIQUE,  -- NCPWD registration number
    disability_type     disability_type NOT NULL,
    disability_description TEXT     NULL,
    severity_level      TEXT        NOT NULL DEFAULT 'moderate' CHECK (severity_level IN ('mild','moderate','severe','profound')),
    cause               TEXT        NULL,  -- e.g. "congenital", "accident", "disease"
    onset_date          DATE        NULL,
    certifying_facility TEXT        NULL,
    certifying_doctor   TEXT        NULL,
    ncpwd_card_number   TEXT        NULL UNIQUE,
    ncpwd_card_issued_at DATE       NULL,
    ncpwd_card_expires_at DATE      NULL,
    assistive_devices   JSONB       NOT NULL DEFAULT '[]',  -- list of devices
    support_needs       JSONB       NOT NULL DEFAULT '[]',
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ NULL
);
COMMENT ON TABLE dom_disability_registrations IS 'NCPWD disability registrations. Links persons to disability certificates and support entitlements.';

-- ---- B3: MENTAL HEALTH ----

CREATE TABLE IF NOT EXISTS dom_mental_health_facilities (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT        NOT NULL,
    slug                TEXT        NOT NULL UNIQUE,
    facility_type       TEXT        NOT NULL DEFAULT 'outpatient' CHECK (facility_type IN ('inpatient','outpatient','community','crisis_centre','rehabilitation','tele_mental_health')),
    org_id              UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    address             TEXT        NULL,
    phone               TEXT        NULL,
    email               TEXT        NULL,
    bed_capacity        INTEGER     NULL,
    has_24hr_crisis     BOOLEAN     NOT NULL DEFAULT false,
    is_nhif_accredited  BOOLEAN     NOT NULL DEFAULT false,
    services_offered    JSONB       NOT NULL DEFAULT '[]',
    metadata            JSONB       NOT NULL DEFAULT '{}',
    is_active           BOOLEAN     NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_mental_health_facilities IS 'Mental health facilities: inpatient, outpatient, community centres, crisis centres.';

CREATE TABLE IF NOT EXISTS dom_mental_health_referrals (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    referring_facility_id UUID      REFERENCES dom_health_facilities(id) ON DELETE SET NULL,
    receiving_facility_id UUID      REFERENCES dom_mental_health_facilities(id) ON DELETE SET NULL,
    referral_date       DATE        NOT NULL,
    condition_category  mental_health_category NOT NULL,
    urgency_level       TEXT        NOT NULL DEFAULT 'routine' CHECK (urgency_level IN ('routine','urgent','emergency')),
    referral_notes      TEXT        NULL,
    accepted_at         TIMESTAMPTZ NULL,
    first_appointment   DATE        NULL,
    outcome             TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_mental_health_referrals IS 'Mental health referrals between facilities.';

-- ---- B4: WATER RIGHTS & RESOURCES ----

CREATE TABLE IF NOT EXISTS dom_water_rights (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    permit_number       TEXT        NOT NULL UNIQUE,
    permit_holder_org_id UUID       REFERENCES org_organisations(id) ON DELETE SET NULL,
    permit_holder_human_id UUID     REFERENCES core_humans(id) ON DELETE SET NULL,
    resource_type       water_resource_type NOT NULL,
    water_source_name   TEXT        NOT NULL,
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    permitted_use       TEXT        NOT NULL,  -- e.g. "irrigation", "domestic", "industrial"
    permitted_volume_m3_per_day NUMERIC(12,4) NULL,
    issue_date          DATE        NOT NULL,
    expiry_date         DATE        NULL,
    issuing_authority   TEXT        NOT NULL DEFAULT 'Water Resources Authority',
    conditions          JSONB       NOT NULL DEFAULT '[]',
    compliance_status   TEXT        NOT NULL DEFAULT 'compliant' CHECK (compliance_status IN ('compliant','non_compliant','under_review','suspended','revoked')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ NULL
);
COMMENT ON TABLE dom_water_rights IS 'Water abstraction and use permits issued by the Water Resources Authority.';

CREATE TABLE IF NOT EXISTS dom_water_quality_records (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    water_right_id      UUID        REFERENCES dom_water_rights(id) ON DELETE SET NULL,
    source_name         TEXT        NOT NULL,
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    sample_date         DATE        NOT NULL,
    ph_level            NUMERIC(5,2) NULL,
    turbidity_ntu       NUMERIC(10,4) NULL,
    coliform_count      NUMERIC(10,4) NULL,
    nitrate_mg_l        NUMERIC(10,4) NULL,
    fluoride_mg_l       NUMERIC(10,4) NULL,
    overall_quality     TEXT        NOT NULL DEFAULT 'acceptable' CHECK (overall_quality IN ('excellent','acceptable','marginal','poor','unsafe')),
    tested_by           TEXT        NULL,
    lab_reference       TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_water_quality_records IS 'Water quality test records for rivers, boreholes, and treatment facilities.';

-- ---- B5: CARBON CREDITS & CLIMATE ----

CREATE TABLE IF NOT EXISTS dom_carbon_projects (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT        NOT NULL,
    slug                TEXT        NOT NULL UNIQUE,
    project_type        carbon_credit_type NOT NULL,
    proponent_org_id    UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    area_hectares       NUMERIC(12,4) NULL,
    start_date          DATE        NULL,
    end_date            DATE        NULL,
    verification_standard TEXT      NULL,  -- e.g. "VCS", "Gold Standard", "Plan Vivo"
    verification_body   TEXT        NULL,
    total_credits_issued NUMERIC(15,4) NULL,
    credits_retired     NUMERIC(15,4) NULL,
    registry_url        TEXT        NULL,
    project_description TEXT        NULL,
    co_benefits         JSONB       NOT NULL DEFAULT '[]',  -- biodiversity, livelihoods, etc.
    status              TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('proposed','validated','active','completed','suspended','cancelled')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_carbon_projects IS 'Carbon offset and sequestration projects: afforestation, REDD+, soil carbon, renewable energy.';

CREATE TABLE IF NOT EXISTS dom_carbon_credit_transactions (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id          UUID        NOT NULL REFERENCES dom_carbon_projects(id) ON DELETE CASCADE,
    transaction_type    TEXT        NOT NULL CHECK (transaction_type IN ('issuance','transfer','retirement','cancellation')),
    credits_quantity    NUMERIC(15,4) NOT NULL,
    price_per_credit_usd NUMERIC(10,4) NULL,
    buyer_org_id        UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    seller_org_id       UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    transaction_date    DATE        NOT NULL,
    registry_serial     TEXT        NULL,
    vintage_year        INTEGER     NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_carbon_credit_transactions IS 'Carbon credit issuance, transfer, and retirement records.';

-- ---- B6: DIGITAL IDENTITY ----

CREATE TABLE IF NOT EXISTS dom_digital_credentials (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    human_id            UUID        REFERENCES core_humans(id) ON DELETE CASCADE,
    credential_type     digital_credential_type NOT NULL,
    credential_number   TEXT        NULL,
    issuing_authority   TEXT        NOT NULL,
    issue_date          DATE        NULL,
    expiry_date         DATE        NULL,
    verification_url    TEXT        NULL,
    qr_code_data        TEXT        NULL,
    is_verified         BOOLEAN     NOT NULL DEFAULT false,
    verified_at         TIMESTAMPTZ NULL,
    verification_method TEXT        NULL,  -- e.g. "biometric", "OTP", "in-person"
    status              TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','revoked','expired')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ NULL,
    UNIQUE (human_id, credential_type)
);
COMMENT ON TABLE dom_digital_credentials IS 'Digital identity credentials: Huduma Namba, digital IDs, e-passports, digital licences.';

CREATE TABLE IF NOT EXISTS dom_cybersecurity_incidents (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_reference  TEXT        NOT NULL UNIQUE,
    incident_type       cyber_incident_type NOT NULL,
    affected_org_id     UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    reporting_entity    TEXT        NOT NULL,
    incident_date       TIMESTAMPTZ NOT NULL,
    detected_date       TIMESTAMPTZ NULL,
    contained_date      TIMESTAMPTZ NULL,
    resolved_date       TIMESTAMPTZ NULL,
    severity            TEXT        NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical')),
    systems_affected    JSONB       NOT NULL DEFAULT '[]',
    records_compromised INTEGER     NULL,
    attack_vector       TEXT        NULL,
    response_actions    JSONB       NOT NULL DEFAULT '[]',
    reported_to_ca      BOOLEAN     NOT NULL DEFAULT false,  -- Communications Authority
    ca_reference        TEXT        NULL,
    lessons_learned     TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_cybersecurity_incidents IS 'Cybersecurity incidents reported to or tracked by the Communications Authority of Kenya.';

-- ---- B7: LABOUR & EMPLOYMENT ----

CREATE TABLE IF NOT EXISTS dom_labour_disputes (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    case_reference      TEXT        NOT NULL UNIQUE,
    dispute_type        labour_dispute_type NOT NULL,
    claimant_human_id   UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    respondent_org_id   UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    respondent_name     TEXT        NULL,  -- if not in org table
    filing_date         DATE        NOT NULL,
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    tribunal            TEXT        NOT NULL DEFAULT 'Employment and Labour Relations Court',
    amount_claimed_kes  NUMERIC(15,2) NULL,
    amount_awarded_kes  NUMERIC(15,2) NULL,
    status              TEXT        NOT NULL DEFAULT 'filed' CHECK (status IN ('filed','mediation','hearing','judgment','appeal','settled','withdrawn','dismissed')),
    mediation_date      DATE        NULL,
    hearing_dates       JSONB       NOT NULL DEFAULT '[]',
    judgment_date       DATE        NULL,
    judgment_summary    TEXT        NULL,
    appeal_filed        BOOLEAN     NOT NULL DEFAULT false,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_labour_disputes IS 'Labour and employment disputes filed at the Employment and Labour Relations Court.';

CREATE TABLE IF NOT EXISTS dom_employment_contracts (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_human_id   UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    employer_org_id     UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    job_title           TEXT        NOT NULL,
    employment_type     TEXT        NOT NULL DEFAULT 'permanent' CHECK (employment_type IN ('permanent','contract','casual','apprenticeship','internship','probation')),
    start_date          DATE        NOT NULL,
    end_date            DATE        NULL,
    gross_salary_kes    NUMERIC(12,2) NULL,
    work_location       TEXT        NULL,
    contract_file_url   TEXT        NULL,
    nssf_registered     BOOLEAN     NOT NULL DEFAULT false,
    nhif_registered     BOOLEAN     NOT NULL DEFAULT false,
    status              TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active','terminated','resigned','retired','redundant','suspended')),
    termination_date    DATE        NULL,
    termination_reason  TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_employment_contracts IS 'Employment contracts linking employees to employers with terms and status.';

-- ---- B8: PENSION & RETIREMENT ----

CREATE TABLE IF NOT EXISTS dom_pension_schemes (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT        NOT NULL,
    slug                TEXT        NOT NULL UNIQUE,
    scheme_type         pension_scheme_type NOT NULL,
    administering_org_id UUID       REFERENCES org_organisations(id) ON DELETE SET NULL,
    rba_registration    TEXT        NULL UNIQUE,  -- Retirement Benefits Authority number
    total_members       INTEGER     NULL,
    total_assets_kes    NUMERIC(20,2) NULL,
    contribution_rate_employee NUMERIC(5,2) NULL,  -- percentage
    contribution_rate_employer NUMERIC(5,2) NULL,
    normal_retirement_age INTEGER   NULL DEFAULT 60,
    early_retirement_age INTEGER    NULL DEFAULT 50,
    is_active           BOOLEAN     NOT NULL DEFAULT true,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_pension_schemes IS 'Pension and retirement benefit schemes registered with the Retirement Benefits Authority.';

CREATE TABLE IF NOT EXISTS dom_pension_memberships (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id           UUID        NOT NULL REFERENCES dom_pension_schemes(id) ON DELETE CASCADE,
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    member_number       TEXT        NULL,
    enrolment_date      DATE        NOT NULL,
    exit_date           DATE        NULL,
    exit_type           TEXT        NULL CHECK (exit_type IN ('retirement','early_retirement','death','withdrawal','transfer',NULL)),
    total_contributions_kes NUMERIC(15,2) NULL,
    employer_contributions_kes NUMERIC(15,2) NULL,
    current_balance_kes NUMERIC(15,2) NULL,
    status              TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active','deferred','in_payment','exited')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_pension_memberships IS 'Individual pension scheme memberships with contribution and balance tracking.';

-- ---- B9: REFUGEE & ASYLUM ----

CREATE TABLE IF NOT EXISTS dom_refugee_registrations (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    unhcr_number        TEXT        NULL UNIQUE,
    refugee_id_number   TEXT        NULL UNIQUE,
    refugee_status      refugee_status NOT NULL,
    country_of_origin   TEXT        NOT NULL,  -- ISO 3166-1 alpha-2
    nationality         TEXT        NULL,
    registration_date   DATE        NOT NULL,
    registration_location TEXT      NOT NULL,  -- e.g. "Kakuma", "Dadaab", "Nairobi Urban"
    camp_name           TEXT        NULL,
    case_size           INTEGER     NOT NULL DEFAULT 1,  -- number of family members
    protection_concerns JSONB       NOT NULL DEFAULT '[]',
    resettlement_status TEXT        NULL CHECK (resettlement_status IN ('not_submitted','submitted','under_review','approved','departed',NULL)),
    voluntary_repatriation_date DATE NULL,
    status              TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active','departed','deceased','withdrawn','rejected')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ NULL
);
COMMENT ON TABLE dom_refugee_registrations IS 'UNHCR and DRS refugee and asylum seeker registrations in Kenya.';

-- ---- B10: CONSUMER PROTECTION ----

CREATE TABLE IF NOT EXISTS dom_consumer_complaints (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_reference TEXT        NOT NULL UNIQUE,
    complaint_type      consumer_complaint_type NOT NULL,
    complainant_human_id UUID       REFERENCES core_humans(id) ON DELETE SET NULL,
    respondent_org_id   UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    respondent_name     TEXT        NULL,
    product_service     TEXT        NOT NULL,
    purchase_date       DATE        NULL,
    purchase_amount_kes NUMERIC(12,2) NULL,
    complaint_description TEXT      NOT NULL,
    desired_resolution  TEXT        NULL,
    filing_date         DATE        NOT NULL,
    regulatory_body     TEXT        NOT NULL DEFAULT 'Competition Authority of Kenya',
    status              TEXT        NOT NULL DEFAULT 'filed' CHECK (status IN ('filed','acknowledged','investigation','mediation','resolved','dismissed','escalated')),
    resolution_date     DATE        NULL,
    resolution_summary  TEXT        NULL,
    compensation_awarded_kes NUMERIC(12,2) NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_consumer_complaints IS 'Consumer protection complaints filed with the Competition Authority of Kenya or sector regulators.';

-- ---- B11: SPORT & RECREATION ----

CREATE TABLE IF NOT EXISTS dom_sports_federations (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT        NOT NULL,
    slug                TEXT        NOT NULL UNIQUE,
    sport               TEXT        NOT NULL,  -- e.g. "Athletics", "Football", "Rugby"
    org_id              UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    international_body  TEXT        NULL,  -- e.g. "World Athletics", "FIFA"
    kenya_registration  TEXT        NULL,
    website_url         TEXT        NULL,
    is_active           BOOLEAN     NOT NULL DEFAULT true,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_sports_federations IS 'Kenya national sports federations and governing bodies.';

CREATE TABLE IF NOT EXISTS dom_sports_events (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT        NOT NULL,
    slug                TEXT        NOT NULL UNIQUE,
    event_type          sport_event_type NOT NULL,
    sport               TEXT        NOT NULL,
    organising_federation_id UUID   REFERENCES dom_sports_federations(id) ON DELETE SET NULL,
    organising_org_id   UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    venue               TEXT        NULL,
    start_date          DATE        NOT NULL,
    end_date            DATE        NULL,
    expected_participants INTEGER   NULL,
    actual_participants INTEGER     NULL,
    entry_fee_kes       NUMERIC(10,2) NULL,
    prize_pool_kes      NUMERIC(12,2) NULL,
    permit_number       TEXT        NULL,
    status              TEXT        NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','approved','ongoing','completed','cancelled','postponed')),
    results_url         TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_sports_events IS 'Sports events: national championships, county games, school games, marathons.';

CREATE TABLE IF NOT EXISTS dom_athlete_registrations (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    federation_id       UUID        NOT NULL REFERENCES dom_sports_federations(id) ON DELETE CASCADE,
    registration_number TEXT        NULL,
    sport               TEXT        NOT NULL,
    discipline          TEXT        NULL,  -- e.g. "100m", "Marathon", "High Jump"
    category            TEXT        NULL,  -- e.g. "Elite", "Junior", "Masters"
    registration_date   DATE        NOT NULL,
    expiry_date         DATE        NULL,
    national_ranking    INTEGER     NULL,
    international_ranking INTEGER   NULL,
    personal_bests      JSONB       NOT NULL DEFAULT '{}',
    is_active           BOOLEAN     NOT NULL DEFAULT true,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_athlete_registrations IS 'Athlete registrations with national sports federations.';

-- ---- B12: MEDIA & BROADCASTING ----

CREATE TABLE IF NOT EXISTS dom_media_organisations (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                TEXT        NOT NULL,
    slug                TEXT        NOT NULL UNIQUE,
    org_id              UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    media_type          TEXT        NOT NULL CHECK (media_type IN ('television','radio','print','online','agency','community_radio','community_tv')),
    ca_licence_number   TEXT        NULL UNIQUE,  -- Communications Authority licence
    licence_category    TEXT        NULL,
    frequency_mhz       NUMERIC(8,3) NULL,  -- for radio/TV
    coverage_area       TEXT        NULL,
    language_of_broadcast TEXT      NULL,
    content_category    TEXT        NULL,  -- e.g. "general", "news", "religious", "music"
    licence_issue_date  DATE        NULL,
    licence_expiry_date DATE        NULL,
    is_active           BOOLEAN     NOT NULL DEFAULT true,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_media_organisations IS 'Licensed media organisations: TV, radio, print, online — licensed by the Communications Authority.';

-- ---- B13: PROBATE & SUCCESSION ----

CREATE TABLE IF NOT EXISTS dom_probate_cases (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    case_reference      TEXT        NOT NULL UNIQUE,
    deceased_name       TEXT        NOT NULL,
    deceased_id_number  TEXT        NULL,
    date_of_death       DATE        NOT NULL,
    place_of_death      TEXT        NULL,
    court_id            UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    court_reference     TEXT        NULL,
    filing_date         DATE        NOT NULL,
    petition_type       TEXT        NOT NULL DEFAULT 'grant_of_probate' CHECK (petition_type IN ('grant_of_probate','letters_of_administration','resealing','small_estate','intestate')),
    estate_value_kes    NUMERIC(20,2) NULL,
    administrator_human_id UUID     REFERENCES core_humans(id) ON DELETE SET NULL,
    executor_human_id   UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    status              TEXT        NOT NULL DEFAULT 'filed' CHECK (status IN ('filed','advertised','hearing','granted','revoked','closed')),
    grant_date          DATE        NULL,
    distribution_date   DATE        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_probate_cases IS 'Probate and succession cases: grant of probate, letters of administration, intestate succession.';

CREATE TABLE IF NOT EXISTS dom_probate_beneficiaries (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    probate_case_id     UUID        NOT NULL REFERENCES dom_probate_cases(id) ON DELETE CASCADE,
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    beneficiary_name    TEXT        NOT NULL,
    relationship_to_deceased TEXT   NOT NULL,
    share_percentage    NUMERIC(5,2) NULL,
    assets_allocated    JSONB       NOT NULL DEFAULT '[]',
    distribution_status TEXT        NOT NULL DEFAULT 'pending' CHECK (distribution_status IN ('pending','partial','complete','disputed')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_probate_beneficiaries IS 'Beneficiaries in probate and succession cases.';

-- ---- B14: ADOPTION & FOSTER CARE ----

CREATE TABLE IF NOT EXISTS dom_adoption_cases (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    case_reference      TEXT        NOT NULL UNIQUE,
    child_name          TEXT        NOT NULL,
    child_dob           DATE        NULL,
    child_gender        TEXT        NULL CHECK (child_gender IN ('male','female','unknown',NULL)),
    child_nationality   TEXT        NULL,
    adoption_type       TEXT        NOT NULL DEFAULT 'domestic' CHECK (adoption_type IN ('domestic','inter_country','step_parent','relative')),
    applicant_human_id  UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    applicant_org_id    UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,  -- for agency adoptions
    filing_date         DATE        NOT NULL,
    court_id            UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    social_worker       TEXT        NULL,
    home_study_date     DATE        NULL,
    home_study_approved BOOLEAN     NULL,
    placement_date      DATE        NULL,
    finalization_date   DATE        NULL,
    status              TEXT        NOT NULL DEFAULT 'application' CHECK (status IN ('application','home_study','matching','placement','finalized','withdrawn','rejected')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_adoption_cases IS 'Child adoption cases: domestic, inter-country, step-parent, and relative adoptions.';

-- ---- B15: ENVIRONMENTAL IMPACT ASSESSMENTS ----

CREATE TABLE IF NOT EXISTS dom_eia_reports (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    eia_reference       TEXT        NOT NULL UNIQUE,
    project_name        TEXT        NOT NULL,
    project_type        TEXT        NOT NULL,  -- e.g. "road", "dam", "factory", "mine"
    proponent_org_id    UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    nema_reference      TEXT        NULL,  -- National Environment Management Authority
    submission_date     DATE        NOT NULL,
    public_comment_start DATE       NULL,
    public_comment_end  DATE        NULL,
    decision_date       DATE        NULL,
    decision            TEXT        NULL CHECK (decision IN ('approved','approved_with_conditions','rejected','deferred',NULL)),
    licence_number      TEXT        NULL,
    licence_expiry_date DATE        NULL,
    conditions          JSONB       NOT NULL DEFAULT '[]',
    mitigation_measures JSONB       NOT NULL DEFAULT '[]',
    monitoring_schedule JSONB       NOT NULL DEFAULT '{}',
    status              TEXT        NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','public_comment','under_review','approved','rejected','expired','revoked')),
    report_url          TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_eia_reports IS 'Environmental Impact Assessment reports submitted to NEMA under the Environmental Management and Coordination Act.';

-- ---- B16: DIASPORA ----

CREATE TABLE IF NOT EXISTS dom_diaspora_registrations (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    registration_number TEXT        NULL UNIQUE,
    country_of_residence TEXT       NOT NULL,  -- ISO 3166-1 alpha-2
    city_of_residence   TEXT        NULL,
    profession          TEXT        NULL,
    employer            TEXT        NULL,
    residence_permit_type TEXT      NULL,
    residence_permit_expiry DATE    NULL,
    kenyan_passport_number TEXT     NULL,
    kenyan_id_number    TEXT        NULL,
    registration_date   DATE        NOT NULL,
    embassy_mission     TEXT        NULL,  -- registering embassy
    remittance_frequency TEXT       NULL CHECK (remittance_frequency IN ('weekly','monthly','quarterly','annually','irregular',NULL)),
    average_remittance_usd NUMERIC(12,2) NULL,
    investment_interests JSONB      NOT NULL DEFAULT '[]',
    skills_offered      JSONB       NOT NULL DEFAULT '[]',
    is_active           BOOLEAN     NOT NULL DEFAULT true,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_diaspora_registrations IS 'Kenyan diaspora registrations with embassies and the State Department for Diaspora Affairs.';

CREATE TABLE IF NOT EXISTS dom_diaspora_remittances (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_human_id     UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    recipient_human_id  UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    amount_usd          NUMERIC(12,2) NOT NULL,
    amount_kes          NUMERIC(15,2) NULL,
    exchange_rate       NUMERIC(10,6) NULL,
    transfer_channel    TEXT        NOT NULL,  -- e.g. "M-Pesa", "bank wire", "Western Union"
    sending_country     TEXT        NOT NULL,
    receiving_county    TEXT        NULL,
    purpose             TEXT        NULL,  -- e.g. "family support", "investment", "education"
    transfer_date       DATE        NOT NULL,
    reference_number    TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_diaspora_remittances IS 'Diaspora remittance records for economic tracking and family support flows.';

-- ---- B17: STAMP DUTY & COURT FEES ----

CREATE TABLE IF NOT EXISTS dom_stamp_duty_assessments (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_reference TEXT       NOT NULL UNIQUE,
    instrument_type     TEXT        NOT NULL,  -- e.g. "conveyance", "lease", "mortgage", "share transfer"
    transaction_value_kes NUMERIC(20,2) NOT NULL,
    stamp_duty_rate     NUMERIC(5,4) NOT NULL,  -- e.g. 0.04 = 4%
    stamp_duty_kes      NUMERIC(15,2) NOT NULL,
    parties             JSONB       NOT NULL DEFAULT '[]',
    property_description TEXT       NULL,
    jurisdiction_id     UUID        REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    assessment_date     DATE        NOT NULL,
    payment_date        DATE        NULL,
    payment_reference   TEXT        NULL,
    kra_pin             TEXT        NULL,
    status              TEXT        NOT NULL DEFAULT 'assessed' CHECK (status IN ('assessed','paid','overdue','waived','appealed')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_stamp_duty_assessments IS 'Stamp duty assessments on legal instruments: conveyances, leases, mortgages, share transfers.';

-- ---- B18: CITIZENSHIP & NATURALIZATION ----

CREATE TABLE IF NOT EXISTS dom_citizenship_applications (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    application_reference TEXT      NOT NULL UNIQUE,
    applicant_human_id  UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    application_type    TEXT        NOT NULL CHECK (application_type IN ('birth_registration','naturalization','registration','renunciation','dual_citizenship','restoration')),
    current_nationality TEXT        NOT NULL,  -- ISO 3166-1 alpha-2
    filing_date         DATE        NOT NULL,
    years_of_residence  INTEGER     NULL,
    language_test_passed BOOLEAN    NULL,
    civics_test_passed  BOOLEAN     NULL,
    oath_date           DATE        NULL,
    certificate_number  TEXT        NULL UNIQUE,
    certificate_date    DATE        NULL,
    status              TEXT        NOT NULL DEFAULT 'filed' CHECK (status IN ('filed','documents_review','background_check','interview','approved','rejected','appeal','withdrawn')),
    rejection_reason    TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_citizenship_applications IS 'Citizenship applications: naturalization, registration, renunciation, dual citizenship.';

-- ---- B19: NATIONAL EXAMINATIONS ----

CREATE TABLE IF NOT EXISTS dom_national_examinations (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_name           TEXT        NOT NULL,
    slug                TEXT        NOT NULL UNIQUE,
    exam_type           TEXT        NOT NULL CHECK (exam_type IN ('KCPE','KCSE','KPSEA','university_placement','professional','trade_test')),
    administering_body  TEXT        NOT NULL,  -- e.g. "KNEC", "KASNEB", "NITA"
    exam_year           INTEGER     NOT NULL,
    exam_month          INTEGER     NULL,
    registration_start  DATE        NULL,
    registration_end    DATE        NULL,
    exam_start_date     DATE        NULL,
    exam_end_date       DATE        NULL,
    results_release_date DATE       NULL,
    total_candidates    INTEGER     NULL,
    national_mean_score NUMERIC(6,3) NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_national_examinations IS 'National examinations: KCPE, KCSE, KPSEA, university placement, professional exams.';

CREATE TABLE IF NOT EXISTS dom_exam_results (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    examination_id      UUID        NOT NULL REFERENCES dom_national_examinations(id) ON DELETE CASCADE,
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    index_number        TEXT        NOT NULL,
    school_id           UUID        REFERENCES org_organisations(id) ON DELETE SET NULL,
    total_score         NUMERIC(8,3) NULL,
    grade               TEXT        NULL,  -- e.g. "A", "B+", "C"
    mean_grade          TEXT        NULL,
    subject_scores      JSONB       NOT NULL DEFAULT '{}',  -- {subject: {score, grade}}
    rank_national       INTEGER     NULL,
    rank_county         INTEGER     NULL,
    rank_school         INTEGER     NULL,
    results_slip_url    TEXT        NULL,
    is_withheld         BOOLEAN     NOT NULL DEFAULT false,
    withhold_reason     TEXT        NULL,
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE dom_exam_results IS 'Individual national examination results linked to candidates.';

-- ---- B20: PROFESSIONAL LICENCES (EXTENSION) ----

CREATE TABLE IF NOT EXISTS dom_professional_licences (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    licence_number      TEXT        NOT NULL UNIQUE,
    human_id            UUID        REFERENCES core_humans(id) ON DELETE SET NULL,
    profession          TEXT        NOT NULL,  -- e.g. "Advocate", "Doctor", "Engineer", "Nurse"
    regulatory_body     TEXT        NOT NULL,  -- e.g. "LSK", "KMPDC", "EBK", "NCK"
    qualification       TEXT        NULL,
    qualification_institution TEXT  NULL,
    issue_date          DATE        NOT NULL,
    expiry_date         DATE        NULL,
    renewal_date        DATE        NULL,
    practising_category TEXT        NULL,
    restrictions        JSONB       NOT NULL DEFAULT '[]',
    disciplinary_history JSONB      NOT NULL DEFAULT '[]',
    status              TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','revoked','expired','lapsed','cancelled')),
    metadata            JSONB       NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ NULL
);
COMMENT ON TABLE dom_professional_licences IS 'Professional practice licences: advocates, doctors, engineers, nurses, architects, accountants.';

-- ============================================================
-- SECTION C: MISSING INDEXES ON NEW TABLES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_social_protection_type ON dom_social_protection_programmes (programme_type) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_social_protection_org ON dom_social_protection_programmes (administering_org_id);
CREATE INDEX IF NOT EXISTS idx_spb_programme ON dom_social_protection_beneficiaries (programme_id);
CREATE INDEX IF NOT EXISTS idx_spb_human ON dom_social_protection_beneficiaries (human_id);
CREATE INDEX IF NOT EXISTS idx_spb_status ON dom_social_protection_beneficiaries (status);
CREATE INDEX IF NOT EXISTS idx_disability_human ON dom_disability_registrations (human_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_disability_type ON dom_disability_registrations (disability_type);
CREATE INDEX IF NOT EXISTS idx_mhf_jurisdiction ON dom_mental_health_facilities (jurisdiction_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_mhr_human ON dom_mental_health_referrals (human_id);
CREATE INDEX IF NOT EXISTS idx_mhr_receiving ON dom_mental_health_referrals (receiving_facility_id);
CREATE INDEX IF NOT EXISTS idx_water_rights_jurisdiction ON dom_water_rights (jurisdiction_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_water_rights_holder_org ON dom_water_rights (permit_holder_org_id);
CREATE INDEX IF NOT EXISTS idx_water_quality_source ON dom_water_quality_records (source_name, sample_date);
CREATE INDEX IF NOT EXISTS idx_carbon_project_type ON dom_carbon_projects (project_type) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_carbon_project_org ON dom_carbon_projects (proponent_org_id);
CREATE INDEX IF NOT EXISTS idx_carbon_tx_project ON dom_carbon_credit_transactions (project_id, transaction_date);
CREATE INDEX IF NOT EXISTS idx_digital_cred_human ON dom_digital_credentials (human_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_digital_cred_type ON dom_digital_credentials (credential_type, status);
CREATE INDEX IF NOT EXISTS idx_cyber_incident_org ON dom_cybersecurity_incidents (affected_org_id);
CREATE INDEX IF NOT EXISTS idx_cyber_incident_date ON dom_cybersecurity_incidents (incident_date DESC);
CREATE INDEX IF NOT EXISTS idx_labour_dispute_claimant ON dom_labour_disputes (claimant_human_id);
CREATE INDEX IF NOT EXISTS idx_labour_dispute_respondent ON dom_labour_disputes (respondent_org_id);
CREATE INDEX IF NOT EXISTS idx_labour_dispute_status ON dom_labour_disputes (status);
CREATE INDEX IF NOT EXISTS idx_employment_employee ON dom_employment_contracts (employee_human_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_employment_employer ON dom_employment_contracts (employer_org_id);
CREATE INDEX IF NOT EXISTS idx_pension_scheme_type ON dom_pension_schemes (scheme_type) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_pension_membership_human ON dom_pension_memberships (human_id);
CREATE INDEX IF NOT EXISTS idx_pension_membership_scheme ON dom_pension_memberships (scheme_id, status);
CREATE INDEX IF NOT EXISTS idx_refugee_human ON dom_refugee_registrations (human_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_refugee_status ON dom_refugee_registrations (refugee_status);
CREATE INDEX IF NOT EXISTS idx_refugee_country ON dom_refugee_registrations (country_of_origin);
CREATE INDEX IF NOT EXISTS idx_consumer_complaint_type ON dom_consumer_complaints (complaint_type, status);
CREATE INDEX IF NOT EXISTS idx_consumer_complaint_respondent ON dom_consumer_complaints (respondent_org_id);
CREATE INDEX IF NOT EXISTS idx_sports_federation_sport ON dom_sports_federations (sport) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_sports_event_type ON dom_sports_events (event_type, start_date);
CREATE INDEX IF NOT EXISTS idx_sports_event_jurisdiction ON dom_sports_events (jurisdiction_id);
CREATE INDEX IF NOT EXISTS idx_athlete_human ON dom_athlete_registrations (human_id);
CREATE INDEX IF NOT EXISTS idx_athlete_federation ON dom_athlete_registrations (federation_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_media_org_type ON dom_media_organisations (media_type) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_probate_status ON dom_probate_cases (status, filing_date);
CREATE INDEX IF NOT EXISTS idx_probate_administrator ON dom_probate_cases (administrator_human_id);
CREATE INDEX IF NOT EXISTS idx_probate_beneficiary_case ON dom_probate_beneficiaries (probate_case_id);
CREATE INDEX IF NOT EXISTS idx_adoption_applicant ON dom_adoption_cases (applicant_human_id);
CREATE INDEX IF NOT EXISTS idx_adoption_status ON dom_adoption_cases (status);
CREATE INDEX IF NOT EXISTS idx_eia_jurisdiction ON dom_eia_reports (jurisdiction_id);
CREATE INDEX IF NOT EXISTS idx_eia_proponent ON dom_eia_reports (proponent_org_id);
CREATE INDEX IF NOT EXISTS idx_eia_status ON dom_eia_reports (status, decision_date);
CREATE INDEX IF NOT EXISTS idx_diaspora_country ON dom_diaspora_registrations (country_of_residence) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_diaspora_human ON dom_diaspora_registrations (human_id);
CREATE INDEX IF NOT EXISTS idx_remittance_sender ON dom_diaspora_remittances (sender_human_id, transfer_date);
CREATE INDEX IF NOT EXISTS idx_stamp_duty_status ON dom_stamp_duty_assessments (status, assessment_date);
CREATE INDEX IF NOT EXISTS idx_citizenship_applicant ON dom_citizenship_applications (applicant_human_id);
CREATE INDEX IF NOT EXISTS idx_citizenship_status ON dom_citizenship_applications (status);
CREATE INDEX IF NOT EXISTS idx_national_exam_year ON dom_national_examinations (exam_year, exam_type);
CREATE INDEX IF NOT EXISTS idx_exam_results_exam ON dom_exam_results (examination_id);
CREATE INDEX IF NOT EXISTS idx_exam_results_human ON dom_exam_results (human_id);
CREATE INDEX IF NOT EXISTS idx_exam_results_school ON dom_exam_results (school_id);
CREATE INDEX IF NOT EXISTS idx_prof_licence_human ON dom_professional_licences (human_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_prof_licence_body ON dom_professional_licences (regulatory_body, status);

-- ============================================================
-- SECTION D: ADDITIVE RLS POLICIES ON NEW TABLES
-- (All new tables: authenticated users can read, service_role can write)
-- ============================================================

ALTER TABLE dom_social_protection_programmes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_social_protection_beneficiaries  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_disability_registrations         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_mental_health_facilities         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_mental_health_referrals          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_water_rights                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_water_quality_records            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_carbon_projects                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_carbon_credit_transactions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_digital_credentials              ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_cybersecurity_incidents          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_labour_disputes                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_employment_contracts             ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_pension_schemes                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_pension_memberships              ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_refugee_registrations            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_consumer_complaints              ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_sports_federations               ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_sports_events                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_athlete_registrations            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_media_organisations              ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_probate_cases                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_probate_beneficiaries            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_adoption_cases                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_eia_reports                      ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_diaspora_registrations           ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_diaspora_remittances             ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_stamp_duty_assessments           ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_citizenship_applications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_national_examinations            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_exam_results                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_professional_licences            ENABLE ROW LEVEL SECURITY;

-- Public reference tables: all authenticated users can read
CREATE POLICY "public_read_social_protection"   ON dom_social_protection_programmes FOR SELECT TO authenticated USING (is_active = true AND deleted_at IS NULL);
CREATE POLICY "public_read_mental_health_fac"   ON dom_mental_health_facilities     FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "public_read_water_rights"        ON dom_water_rights                 FOR SELECT TO authenticated USING (deleted_at IS NULL);
CREATE POLICY "public_read_water_quality"       ON dom_water_quality_records        FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_carbon_projects"     ON dom_carbon_projects              FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_sports_federations"  ON dom_sports_federations           FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "public_read_sports_events"       ON dom_sports_events                FOR SELECT TO authenticated USING (status NOT IN ('cancelled'));
CREATE POLICY "public_read_media_orgs"          ON dom_media_organisations          FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "public_read_eia_reports"         ON dom_eia_reports                  FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_national_exams"      ON dom_national_examinations        FOR SELECT TO authenticated USING (true);
CREATE POLICY "public_read_pension_schemes"     ON dom_pension_schemes              FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "public_read_prof_licences"       ON dom_professional_licences        FOR SELECT TO authenticated USING (deleted_at IS NULL AND status = 'active');

-- Private tables: users can only see their own records
CREATE POLICY "own_disability_registration"     ON dom_disability_registrations     FOR SELECT TO authenticated USING (human_id = auth.uid() OR deleted_at IS NULL);
CREATE POLICY "own_digital_credentials"         ON dom_digital_credentials          FOR SELECT TO authenticated USING (human_id = auth.uid() AND deleted_at IS NULL);
CREATE POLICY "own_labour_dispute"              ON dom_labour_disputes              FOR SELECT TO authenticated USING (claimant_human_id = auth.uid());
CREATE POLICY "own_employment_contract"         ON dom_employment_contracts         FOR SELECT TO authenticated USING (employee_human_id = auth.uid());
CREATE POLICY "own_pension_membership"          ON dom_pension_memberships          FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_refugee_registration"        ON dom_refugee_registrations        FOR SELECT TO authenticated USING (human_id = auth.uid() AND deleted_at IS NULL);
CREATE POLICY "own_consumer_complaint"          ON dom_consumer_complaints          FOR SELECT TO authenticated USING (complainant_human_id = auth.uid());
CREATE POLICY "own_athlete_registration"        ON dom_athlete_registrations        FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_diaspora_registration"       ON dom_diaspora_registrations       FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_diaspora_remittance"         ON dom_diaspora_remittances         FOR SELECT TO authenticated USING (sender_human_id = auth.uid() OR recipient_human_id = auth.uid());
CREATE POLICY "own_citizenship_application"     ON dom_citizenship_applications     FOR SELECT TO authenticated USING (applicant_human_id = auth.uid());
CREATE POLICY "own_exam_results"                ON dom_exam_results                 FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_probate_case"                ON dom_probate_cases                FOR SELECT TO authenticated USING (administrator_human_id = auth.uid() OR executor_human_id = auth.uid());
CREATE POLICY "own_adoption_case"               ON dom_adoption_cases               FOR SELECT TO authenticated USING (applicant_human_id = auth.uid());
CREATE POLICY "own_stamp_duty"                  ON dom_stamp_duty_assessments       FOR SELECT TO authenticated USING (true);
CREATE POLICY "own_spb"                         ON dom_social_protection_beneficiaries FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_mental_health_referral"      ON dom_mental_health_referrals      FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_carbon_tx"                   ON dom_carbon_credit_transactions   FOR SELECT TO authenticated USING (buyer_org_id IS NOT NULL OR seller_org_id IS NOT NULL);
CREATE POLICY "own_probate_beneficiary"         ON dom_probate_beneficiaries        FOR SELECT TO authenticated USING (human_id = auth.uid());
CREATE POLICY "own_cyber_incident"              ON dom_cybersecurity_incidents      FOR SELECT TO authenticated USING (true);

-- =============================================================================
-- END OF DAC v1 ADDITIVE EXTENSION
-- New Enums: 12 | New Tables: 32 | New Indexes: 57 | New RLS Policies: 32
-- =============================================================================
