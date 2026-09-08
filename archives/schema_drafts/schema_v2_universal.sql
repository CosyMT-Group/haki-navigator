-- ============================================================================
-- HAKI NAVIGATOR
-- UNIVERSAL HUMAN NAVIGATION INFRASTRUCTURE — PHASE 1 SCHEMA
-- Version: 2.0 | Architecture: Universal Graph + Taxonomy + Service Model
-- Designed for: 50-year stability | Multi-jurisdiction | AI-ready | Offline-first
-- ============================================================================
-- DOMAIN COVERAGE (20 Civilisational Domains):
--   D01  Human Civilization         D11  Environment & Natural Resources
--   D02  Society & Communities      D12  Agriculture & Food Systems
--   D03  Government & Public Admin  D13  Transport & Mobility
--   D04  Law, Justice & Rights      D14  Housing & Human Settlements
--   D05  Economy & Commerce         D15  Security, Safety & Emergency
--   D06  Business & Organizations   D16  Culture, Heritage & Religion
--   D07  Infrastructure & Utilities D17  Media, Information & Communication
--   D08  Health & Wellbeing         D18  International Affairs
--   D09  Education & Knowledge      D19  Planetary & Global Systems
--   D10  Science, Tech & Innovation D20  Digital Civilization
-- ============================================================================
-- NAMESPACE LEGEND:
--   tax_   Taxonomy (domains, categories, tags)
--   core_  Core identity (humans, households, sessions)
--   org_   Organisations (governments, businesses, NGOs, departments)
--   loc_   Locations & administrative geography
--   asset_ Assets (land, vehicles, IP, digital assets, records)
--   srv_   Services (what organisations offer)
--   jrn_   Journeys (workflows, applications, step-by-step processes)
--   knw_   Knowledge (laws, policies, articles, FAQs)
--   int_   Interactions (feedback, disputes, emergency, consultations)
--   sys_   System (AI, UDRE, offline sync, audit, provenance)
-- ============================================================================

-- ============================================================================
-- A. EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================================================
-- B. ENUMERATIONS
-- ============================================================================

-- Universal status for any entity lifecycle
CREATE TYPE entity_status AS ENUM (
    'DRAFT', 'ACTIVE', 'SUSPENDED', 'ARCHIVED', 'DELETED'
);

-- Verification tiers
CREATE TYPE verification_status AS ENUM (
    'UNVERIFIED', 'PENDING_REVIEW', 'VERIFIED', 'REJECTED', 'EXPIRED'
);

-- Journey states (S0–S9 state machine)
CREATE TYPE journey_status AS ENUM (
    'NOT_STARTED', 'IN_PROGRESS', 'AWAITING_DOCUMENTS', 'AWAITING_PAYMENT',
    'AWAITING_DECISION', 'COMPLETED', 'REJECTED', 'WITHDRAWN', 'ESCALATED'
);

-- Ownership types for assets
CREATE TYPE ownership_type AS ENUM (
    'SOLE', 'JOINT', 'LEASEHOLD', 'FREEHOLD', 'CORPORATE',
    'TRUST', 'GOVERNMENT', 'COMMUNITY', 'DISPUTED'
);

-- Interaction types
CREATE TYPE interaction_type AS ENUM (
    'FEEDBACK', 'COMPLAINT', 'DISPUTE', 'CONSULTATION_RESPONSE',
    'EMERGENCY_REPORT', 'CORRECTION_REQUEST', 'SUPPORT_TICKET',
    'FREEDOM_OF_INFORMATION', 'PETITION', 'WHISTLEBLOWER_REPORT'
);

-- Organisation types
CREATE TYPE org_type AS ENUM (
    'NATIONAL_GOVERNMENT', 'COUNTY_GOVERNMENT', 'MUNICIPAL_AUTHORITY',
    'STATUTORY_BODY', 'REGULATORY_AGENCY', 'COURT', 'TRIBUNAL',
    'PUBLIC_HOSPITAL', 'PUBLIC_SCHOOL', 'UNIVERSITY',
    'PRIVATE_COMPANY', 'NGO', 'COOPERATIVE', 'RELIGIOUS_INSTITUTION',
    'INTERNATIONAL_ORGANISATION', 'EMBASSY', 'COMMUNITY_GROUP',
    'MEDIA_HOUSE', 'RESEARCH_INSTITUTION', 'OTHER'
);

-- Asset categories
CREATE TYPE asset_category AS ENUM (
    'LAND_PARCEL', 'BUILDING', 'VEHICLE', 'VESSEL', 'AIRCRAFT',
    'INTELLECTUAL_PROPERTY', 'BUSINESS_LICENSE', 'PERMIT', 'CERTIFICATE',
    'IDENTITY_DOCUMENT', 'FINANCIAL_INSTRUMENT', 'DIGITAL_ASSET', 'OTHER'
);

-- Knowledge content types
CREATE TYPE knowledge_type AS ENUM (
    'LAW', 'REGULATION', 'POLICY', 'PROCEDURE', 'FAQ',
    'EXPLAINER', 'RIGHTS_GUIDE', 'FORM_GUIDE', 'GLOSSARY', 'NEWS_NOTICE'
);

-- Provenance source reliability
CREATE TYPE source_reliability AS ENUM (
    'OFFICIAL_GOVERNMENT', 'VERIFIED_INSTITUTION', 'REPUTABLE_NGO',
    'ACADEMIC', 'MEDIA', 'COMMUNITY', 'UNVERIFIED'
);

-- Geographic admin levels
CREATE TYPE admin_level AS ENUM (
    'GLOBAL', 'CONTINENTAL', 'NATIONAL', 'REGIONAL', 'COUNTY',
    'SUBCOUNTY', 'WARD', 'VILLAGE', 'INSTITUTION'
);

-- Sync queue status
CREATE TYPE sync_status AS ENUM (
    'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CONFLICT'
);

-- ============================================================================
-- C. TAXONOMY — The 20 Civilisational Domains
-- ============================================================================

CREATE TABLE tax_domains (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code            VARCHAR(10)  NOT NULL UNIQUE,  -- D01 … D20
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    icon_name       VARCHAR(128),
    sort_order      SMALLINT     NOT NULL DEFAULT 0,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Hierarchical categories within each domain (unlimited depth via parent_id)
CREATE TABLE tax_categories (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain_id       UUID         NOT NULL REFERENCES tax_domains(id) ON DELETE CASCADE,
    parent_id       UUID         REFERENCES tax_categories(id) ON DELETE CASCADE,
    slug            VARCHAR(512) NOT NULL UNIQUE,
    name            VARCHAR(512) NOT NULL,
    description     TEXT,
    icon_name       VARCHAR(128),
    sort_order      SMALLINT     NOT NULL DEFAULT 0,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Tags for cross-domain tagging (e.g., "disability", "youth", "urgent")
CREATE TABLE tax_tags (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug        VARCHAR(255) NOT NULL UNIQUE,
    name        VARCHAR(255) NOT NULL,
    color       VARCHAR(16),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- D. ADMINISTRATIVE GEOGRAPHY
-- ============================================================================

CREATE TABLE loc_jurisdictions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id       UUID         REFERENCES loc_jurisdictions(id) ON DELETE CASCADE,
    level           admin_level  NOT NULL,
    code            VARCHAR(20)  NOT NULL UNIQUE, -- ISO 3166, county code, etc.
    name            VARCHAR(512) NOT NULL,
    official_name   VARCHAR(512),
    coordinates     GEOMETRY(MultiPolygon, 4326),
    centroid        GEOMETRY(Point, 4326),
    population      BIGINT,
    area_sq_km      NUMERIC(12,4),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Specific physical locations (offices, hospitals, courts, schools)
CREATE TABLE loc_places (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    name            VARCHAR(512) NOT NULL,
    type            VARCHAR(128),
    address_text    TEXT,
    coordinates     GEOMETRY(Point, 4326),
    plus_code       VARCHAR(20),
    operating_hours JSONB,
    accessibility   JSONB,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- E. CORE IDENTITY
-- ============================================================================

CREATE TABLE core_users (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_provider       VARCHAR(64),
    auth_provider_id    VARCHAR(512) UNIQUE,
    full_name           VARCHAR(512) NOT NULL,
    preferred_name      VARCHAR(255),
    date_of_birth       DATE,
    gender              VARCHAR(64),
    primary_language    VARCHAR(10)  NOT NULL DEFAULT 'en',
    nationality_code    VARCHAR(10),
    contact_email       VARCHAR(512),
    contact_phone       VARCHAR(64),
    jurisdiction_id     UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    is_verified         BOOLEAN      NOT NULL DEFAULT FALSE,
    accessibility_needs JSONB,
    status              entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE core_sessions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID         NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    token_hash      TEXT         NOT NULL UNIQUE,
    device_info     JSONB,
    ip_address      INET,
    expires_at      TIMESTAMPTZ  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE core_households (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(512) NOT NULL,
    head_user_id    UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE core_household_members (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    household_id    UUID         NOT NULL REFERENCES core_households(id) ON DELETE CASCADE,
    user_id         UUID         NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    relationship    VARCHAR(128) NOT NULL,
    joined_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE(household_id, user_id)
);

-- ============================================================================
-- F. ORGANISATIONS (Providers of Services)
-- ============================================================================

CREATE TABLE org_organisations (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id           UUID         REFERENCES org_organisations(id) ON DELETE CASCADE,
    type                org_type     NOT NULL,
    jurisdiction_id     UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    category_id         UUID         REFERENCES tax_categories(id) ON DELETE SET NULL,
    name                VARCHAR(512) NOT NULL,
    slug                VARCHAR(512) NOT NULL UNIQUE,
    short_name          VARCHAR(128),
    description         TEXT,
    mandate             TEXT,
    website_url         TEXT,
    logo_url            TEXT,
    established_date    DATE,
    verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    metadata            JSONB        DEFAULT '{}',
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE org_contacts (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    place_id        UUID         REFERENCES loc_places(id) ON DELETE SET NULL,
    type            VARCHAR(128) NOT NULL, -- PHONE, EMAIL, WHATSAPP, FAX, POSTAL
    value           TEXT         NOT NULL,
    label           VARCHAR(255),
    is_primary      BOOLEAN      NOT NULL DEFAULT FALSE,
    is_verified     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE org_departments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    name            VARCHAR(512) NOT NULL,
    description     TEXT,
    head_title      VARCHAR(255),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- G. UNIVERSAL SERVICE MODEL
-- ============================================================================

CREATE TABLE srv_services (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    department_id       UUID         REFERENCES org_departments(id) ON DELETE SET NULL,
    category_id         UUID         NOT NULL REFERENCES tax_categories(id),
    name                VARCHAR(512) NOT NULL,
    slug                VARCHAR(512) NOT NULL UNIQUE,
    description         TEXT,
    target_groups       TEXT[],      -- e.g., ['CITIZEN', 'BUSINESS', 'FOREIGNER']
    eligibility_rules   JSONB,
    required_documents  JSONB,
    cost_structure      JSONB,
    processing_time     VARCHAR(255),
    delivery_channels   TEXT[],      -- e.g., ['IN_PERSON', 'ONLINE', 'MOBILE']
    legal_basis         TEXT,
    is_free             BOOLEAN      NOT NULL DEFAULT FALSE,
    is_online           BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Tags on services for cross-domain discovery
CREATE TABLE srv_service_tags (
    service_id  UUID NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES tax_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (service_id, tag_id)
);

-- Related services (e.g., "After getting a birth certificate, you may need...")
CREATE TABLE srv_service_relations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID         NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    related_id      UUID         NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    relation_type   VARCHAR(128) NOT NULL, -- PREREQUISITE, FOLLOW_UP, ALTERNATIVE
    description     TEXT
);

-- ============================================================================
-- H. JOURNEY ENGINE (Workflows & Applications)
-- ============================================================================

CREATE TABLE jrn_templates (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID         REFERENCES srv_services(id) ON DELETE CASCADE,
    name            VARCHAR(512) NOT NULL,
    version         SMALLINT     NOT NULL DEFAULT 1,
    schema_payload  JSONB        NOT NULL,
    is_published    BOOLEAN      NOT NULL DEFAULT FALSE,
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_active_journeys (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id     UUID         NOT NULL REFERENCES jrn_templates(id),
    user_id         UUID         NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    current_state   VARCHAR(128) NOT NULL,
    context_data    JSONB        NOT NULL DEFAULT '{}',
    status          journey_status NOT NULL DEFAULT 'IN_PROGRESS',
    started_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);

CREATE TABLE jrn_steps (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journey_id      UUID         NOT NULL REFERENCES jrn_active_journeys(id) ON DELETE CASCADE,
    step_key        VARCHAR(255) NOT NULL,
    step_label      VARCHAR(512),
    response_data   JSONB,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_attachments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journey_id      UUID         NOT NULL REFERENCES jrn_active_journeys(id) ON DELETE CASCADE,
    step_id         UUID         REFERENCES jrn_steps(id) ON DELETE SET NULL,
    file_name       VARCHAR(512) NOT NULL,
    file_url        TEXT         NOT NULL,
    file_type       VARCHAR(128),
    file_size_bytes BIGINT,
    uploaded_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- I. ASSET REGISTRY (Land, Vehicles, IP, Documents, Records)
-- ============================================================================

CREATE TABLE asset_records (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category            asset_category NOT NULL,
    tax_category_id     UUID         REFERENCES tax_categories(id),
    identifier          VARCHAR(512) NOT NULL, -- Title Deed No, Reg Plate, etc.
    name                VARCHAR(512),
    description         TEXT,
    jurisdiction_id     UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    place_id            UUID         REFERENCES loc_places(id) ON DELETE SET NULL,
    attributes          JSONB        NOT NULL DEFAULT '{}',
    status              entity_status NOT NULL DEFAULT 'ACTIVE',
    registered_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE asset_ownership (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_id        UUID         NOT NULL REFERENCES asset_records(id) ON DELETE CASCADE,
    user_owner_id   UUID         REFERENCES core_users(id) ON DELETE CASCADE,
    org_owner_id    UUID         REFERENCES org_organisations(id) ON DELETE CASCADE,
    ownership_type  ownership_type NOT NULL DEFAULT 'SOLE',
    share_percent   NUMERIC(5,2),
    acquired_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    relinquished_at TIMESTAMPTZ,
    notes           TEXT,
    CHECK (user_owner_id IS NOT NULL OR org_owner_id IS NOT NULL)
);

-- ============================================================================
-- J. KNOWLEDGE BASE (Laws, Policies, Articles, FAQs)
-- ============================================================================

CREATE TABLE knw_sources (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(512) NOT NULL,
    url             TEXT,
    reliability     source_reliability NOT NULL DEFAULT 'UNVERIFIED',
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_laws (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id           UUID         REFERENCES knw_sources(id) ON DELETE SET NULL,
    jurisdiction_id     UUID         NOT NULL REFERENCES loc_jurisdictions(id) ON DELETE CASCADE,
    category_id         UUID         REFERENCES tax_categories(id),
    title               VARCHAR(512) NOT NULL,
    citation            VARCHAR(512) UNIQUE,
    enacted_date        DATE,
    effective_date      DATE,
    repeal_date         DATE,
    full_text           TEXT,
    summary             TEXT,
    original_url        TEXT,
    verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_articles (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id           UUID         REFERENCES knw_sources(id) ON DELETE SET NULL,
    category_id         UUID         REFERENCES tax_categories(id),
    type                knowledge_type NOT NULL DEFAULT 'EXPLAINER',
    title               VARCHAR(512) NOT NULL,
    slug                VARCHAR(512) NOT NULL UNIQUE,
    headline            TEXT,
    plain_language      TEXT,
    content_html        TEXT,
    original_url        TEXT,
    publication_date    DATE,
    effective_date      DATE,
    expiry_date         DATE,
    affected_groups     TEXT[],
    what_changed        TEXT,
    what_to_do_next     TEXT,
    verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
    is_published        BOOLEAN      NOT NULL DEFAULT FALSE,
    published_at        TIMESTAMPTZ,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_article_tags (
    article_id  UUID NOT NULL REFERENCES knw_articles(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES tax_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (article_id, tag_id)
);

-- ============================================================================
-- K. INTERACTIONS (Feedback, Disputes, Emergency, Consultations)
-- ============================================================================

CREATE TABLE int_interactions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type            interaction_type NOT NULL,
    category_id     UUID         REFERENCES tax_categories(id),
    user_id         UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    org_id          UUID         REFERENCES org_organisations(id) ON DELETE SET NULL,
    service_id      UUID         REFERENCES srv_services(id) ON DELETE SET NULL,
    journey_id      UUID         REFERENCES jrn_active_journeys(id) ON DELETE SET NULL,
    subject         VARCHAR(512),
    payload         JSONB        NOT NULL DEFAULT '{}',
    status          VARCHAR(128) NOT NULL DEFAULT 'OPEN',
    priority        VARCHAR(64)  NOT NULL DEFAULT 'NORMAL',
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE int_responses (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    interaction_id  UUID         NOT NULL REFERENCES int_interactions(id) ON DELETE CASCADE,
    responder_id    UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    org_id          UUID         REFERENCES org_organisations(id) ON DELETE SET NULL,
    response_text   TEXT         NOT NULL,
    is_official     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Emergency contacts directory (D15: Security, Safety & Emergency)
CREATE TABLE int_emergency_contacts (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID         NOT NULL REFERENCES loc_jurisdictions(id) ON DELETE CASCADE,
    org_id          UUID         REFERENCES org_organisations(id) ON DELETE SET NULL,
    name            VARCHAR(255) NOT NULL,
    category        VARCHAR(128) NOT NULL, -- POLICE, AMBULANCE, FIRE, MENTAL_HEALTH, etc.
    dial_number     VARCHAR(32)  NOT NULL,
    is_toll_free    BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order      SMALLINT     NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- L. NOTICES & PUBLICATIONS (Government Gazettes, Alerts, Policy Changes)
-- ============================================================================

CREATE TABLE pub_notices (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id           UUID         REFERENCES knw_sources(id) ON DELETE SET NULL,
    category_id         UUID         REFERENCES tax_categories(id),
    jurisdiction_id     UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    title               VARCHAR(512) NOT NULL,
    slug                VARCHAR(512) NOT NULL UNIQUE,
    headline            TEXT,
    plain_language      TEXT,
    body_html           TEXT,
    original_url        TEXT,
    publication_date    DATE,
    effective_date      DATE,
    deadline_date       DATE,
    affected_groups     TEXT[],
    what_changed        TEXT,
    what_to_do_next     TEXT,
    verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
    is_published        BOOLEAN      NOT NULL DEFAULT FALSE,
    published_at        TIMESTAMPTZ,
    superseded_by_id    UUID         REFERENCES pub_notices(id) ON DELETE SET NULL,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- M. OPPORTUNITIES (Jobs, Grants, Tenders, Scholarships, Programmes)
-- ============================================================================

CREATE TABLE opp_opportunities (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    category_id     UUID         NOT NULL REFERENCES tax_categories(id),
    title           VARCHAR(512) NOT NULL,
    slug            VARCHAR(512) NOT NULL UNIQUE,
    description     TEXT,
    eligibility     TEXT,
    value_amount    NUMERIC(18,4),
    value_currency  VARCHAR(10)  DEFAULT 'KES',
    application_url TEXT,
    opens_at        TIMESTAMPTZ,
    closes_at       TIMESTAMPTZ,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE opp_applications (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    opportunity_id  UUID         NOT NULL REFERENCES opp_opportunities(id) ON DELETE CASCADE,
    user_id         UUID         NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    status          VARCHAR(128) NOT NULL DEFAULT 'SUBMITTED',
    notes           TEXT,
    submitted_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- N. CONSULTATIONS & CIVIC PARTICIPATION
-- ============================================================================

CREATE TABLE civ_consultations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    category_id     UUID         REFERENCES tax_categories(id),
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    title           VARCHAR(512) NOT NULL,
    description     TEXT,
    opens_at        TIMESTAMPTZ,
    closes_at       TIMESTAMPTZ,
    status          VARCHAR(128) NOT NULL DEFAULT 'DRAFT',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE civ_consultation_questions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultation_id     UUID         NOT NULL REFERENCES civ_consultations(id) ON DELETE CASCADE,
    question_text       TEXT         NOT NULL,
    question_type       VARCHAR(64)  NOT NULL DEFAULT 'TEXT',
    options             JSONB,
    sort_order          SMALLINT     NOT NULL DEFAULT 0
);

CREATE TABLE civ_consultation_responses (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultation_id     UUID         NOT NULL REFERENCES civ_consultations(id) ON DELETE CASCADE,
    question_id         UUID         NOT NULL REFERENCES civ_consultation_questions(id) ON DELETE CASCADE,
    user_id             UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    response_text       TEXT,
    response_data       JSONB,
    submitted_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- O. RESOURCES & KNOWLEDGE LIBRARY
-- ============================================================================

CREATE TABLE res_categories (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id   UUID         REFERENCES res_categories(id) ON DELETE CASCADE,
    name        VARCHAR(255) NOT NULL,
    slug        VARCHAR(255) NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE res_resources (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id     UUID         REFERENCES res_categories(id) ON DELETE SET NULL,
    tax_category_id UUID         REFERENCES tax_categories(id),
    title           VARCHAR(512) NOT NULL,
    slug            VARCHAR(512) NOT NULL UNIQUE,
    description     TEXT,
    content_html    TEXT,
    file_url        TEXT,
    file_type       VARCHAR(64),
    language        VARCHAR(10)  NOT NULL DEFAULT 'en',
    is_published    BOOLEAN      NOT NULL DEFAULT FALSE,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- P. ACCESSIBILITY & INCLUSION
-- ============================================================================

CREATE TABLE acc_profiles (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID         NOT NULL REFERENCES core_users(id) ON DELETE CASCADE UNIQUE,
    needs           TEXT[],      -- e.g., ['SCREEN_READER', 'SIGN_LANGUAGE', 'LARGE_TEXT']
    preferred_format VARCHAR(64),
    notes           TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Q. FOUNDER ROADMAP WORKSPACE
-- ============================================================================

CREATE TABLE fnd_workspaces (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id        UUID         NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    slug            VARCHAR(128) NOT NULL UNIQUE,
    title           VARCHAR(512) NOT NULL,
    subtitle        VARCHAR(512),
    template_id     VARCHAR(64)  NOT NULL DEFAULT 'haki-navigator-v2',
    is_archived     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE fnd_stages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id    UUID         NOT NULL REFERENCES fnd_workspaces(id) ON DELETE CASCADE,
    title           VARCHAR(512) NOT NULL,
    description     TEXT,
    sort_order      SMALLINT     NOT NULL DEFAULT 0,
    status          VARCHAR(64)  NOT NULL DEFAULT 'NOT_STARTED',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE fnd_tasks (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stage_id        UUID         NOT NULL REFERENCES fnd_stages(id) ON DELETE CASCADE,
    title           VARCHAR(512) NOT NULL,
    description     TEXT,
    sort_order      SMALLINT     NOT NULL DEFAULT 0,
    status          VARCHAR(64)  NOT NULL DEFAULT 'TODO',
    due_date        DATE,
    assignee_id     UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- R. BUSINESSES & PARTNERS
-- ============================================================================

CREATE TABLE biz_profiles (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         REFERENCES org_organisations(id) ON DELETE CASCADE,
    user_id         UUID         REFERENCES core_users(id) ON DELETE CASCADE,
    business_name   VARCHAR(512) NOT NULL,
    registration_no VARCHAR(255) UNIQUE,
    type            VARCHAR(128),
    sector          VARCHAR(255),
    description     TEXT,
    website_url     TEXT,
    is_verified     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- S. AI & UDRE (Universal Decision & Routing Engine)
-- ============================================================================

CREATE TABLE sys_conversations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    journey_id      UUID         REFERENCES jrn_active_journeys(id) ON DELETE SET NULL,
    context         JSONB        NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_messages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID         NOT NULL REFERENCES sys_conversations(id) ON DELETE CASCADE,
    role            VARCHAR(32)  NOT NULL, -- USER, ASSISTANT, SYSTEM
    content         TEXT         NOT NULL,
    metadata        JSONB,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_udre_queries (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    conversation_id UUID         REFERENCES sys_conversations(id) ON DELETE SET NULL,
    raw_query       TEXT         NOT NULL,
    inferred_intent VARCHAR(512),
    matched_service_id UUID      REFERENCES srv_services(id) ON DELETE SET NULL,
    matched_journey_id UUID      REFERENCES jrn_templates(id) ON DELETE SET NULL,
    confidence      NUMERIC(4,3),
    ai_context      JSONB        NOT NULL DEFAULT '{}',
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_ai_suggestions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    journey_id      UUID         REFERENCES jrn_active_journeys(id) ON DELETE SET NULL,
    suggestion_type VARCHAR(128) NOT NULL,
    content         TEXT         NOT NULL,
    confidence      NUMERIC(4,3),
    was_accepted    BOOLEAN,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- T. PROVENANCE & GOVERNANCE (PCP)
-- ============================================================================

CREATE TABLE sys_provenance_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    table_name      VARCHAR(128) NOT NULL,
    record_id       UUID         NOT NULL,
    actor_id        UUID         REFERENCES core_users(id) ON DELETE SET NULL,
    action          VARCHAR(64)  NOT NULL, -- INSERT, UPDATE, DELETE, VERIFY, PUBLISH
    changes         JSONB,
    reason          TEXT,
    ip_address      INET,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_gov_change_flags (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id       UUID         REFERENCES knw_sources(id) ON DELETE SET NULL,
    category_id     UUID         REFERENCES tax_categories(id),
    title           VARCHAR(512) NOT NULL,
    description     TEXT,
    severity        VARCHAR(64)  NOT NULL DEFAULT 'MINOR',
    status          VARCHAR(64)  NOT NULL DEFAULT 'OPEN',
    detected_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    resolved_at     TIMESTAMPTZ
);

-- ============================================================================
-- U. OFFLINE & SYNC
-- ============================================================================

CREATE TABLE sys_offline_sync_queue (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID         REFERENCES core_users(id) ON DELETE CASCADE,
    operation_type  VARCHAR(128) NOT NULL,
    table_name      VARCHAR(128),
    record_id       UUID,
    payload         JSONB        NOT NULL,
    vector_clock    JSONB,
    status          sync_status  NOT NULL DEFAULT 'PENDING',
    retry_count     SMALLINT     NOT NULL DEFAULT 0,
    error_message   TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    processed_at    TIMESTAMPTZ
);

CREATE TABLE sys_offline_packs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id     UUID         NOT NULL REFERENCES tax_categories(id),
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id) ON DELETE SET NULL,
    version         INTEGER      NOT NULL DEFAULT 1,
    size_bytes      BIGINT,
    download_url    TEXT,
    checksum        VARCHAR(128),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- V. PLATFORM CONTROL PLANE (PCP)
-- ============================================================================

CREATE TABLE sys_feature_flags (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key         VARCHAR(255) NOT NULL UNIQUE,
    value       JSONB        NOT NULL DEFAULT 'true',
    description TEXT,
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_rate_limits (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID         REFERENCES core_users(id) ON DELETE CASCADE,
    action          VARCHAR(128) NOT NULL,
    count           INTEGER      NOT NULL DEFAULT 0,
    window_start    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, action)
);

-- ============================================================================
-- W. INDEXES
-- ============================================================================

-- Taxonomy
CREATE INDEX idx_tax_categories_domain ON tax_categories(domain_id);
CREATE INDEX idx_tax_categories_parent ON tax_categories(parent_id);
CREATE INDEX idx_tax_categories_slug ON tax_categories(slug);

-- Geography
CREATE INDEX idx_loc_jurisdictions_parent ON loc_jurisdictions(parent_id);
CREATE INDEX idx_loc_jurisdictions_level ON loc_jurisdictions(level);
CREATE INDEX idx_loc_jurisdictions_code ON loc_jurisdictions(code);
CREATE INDEX idx_loc_places_jurisdiction ON loc_places(jurisdiction_id);
CREATE INDEX idx_loc_places_coordinates ON loc_places USING GIST(coordinates);

-- Core Identity
CREATE INDEX idx_core_users_auth ON core_users(auth_provider, auth_provider_id);
CREATE INDEX idx_core_users_jurisdiction ON core_users(jurisdiction_id);
CREATE INDEX idx_core_sessions_user ON core_sessions(user_id);
CREATE INDEX idx_core_sessions_token ON core_sessions(token_hash);
CREATE INDEX idx_core_household_members_user ON core_household_members(user_id);

-- Organisations
CREATE INDEX idx_org_organisations_parent ON org_organisations(parent_id);
CREATE INDEX idx_org_organisations_type ON org_organisations(type);
CREATE INDEX idx_org_organisations_jurisdiction ON org_organisations(jurisdiction_id);
CREATE INDEX idx_org_organisations_name_trgm ON org_organisations USING GIN(name gin_trgm_ops);
CREATE INDEX idx_org_contacts_org ON org_contacts(org_id);

-- Services
CREATE INDEX idx_srv_services_org ON srv_services(org_id);
CREATE INDEX idx_srv_services_category ON srv_services(category_id);
CREATE INDEX idx_srv_services_name_trgm ON srv_services USING GIN(name gin_trgm_ops);
CREATE INDEX idx_srv_services_active ON srv_services(is_active) WHERE is_active = TRUE;

-- Journeys
CREATE INDEX idx_jrn_templates_service ON jrn_templates(service_id);
CREATE INDEX idx_jrn_active_journeys_user ON jrn_active_journeys(user_id);
CREATE INDEX idx_jrn_active_journeys_template ON jrn_active_journeys(template_id);
CREATE INDEX idx_jrn_active_journeys_status ON jrn_active_journeys(status);
CREATE INDEX idx_jrn_steps_journey ON jrn_steps(journey_id);

-- Assets
CREATE INDEX idx_asset_records_category ON asset_records(category);
CREATE INDEX idx_asset_records_identifier ON asset_records(identifier);
CREATE INDEX idx_asset_ownership_user ON asset_ownership(user_owner_id);
CREATE INDEX idx_asset_ownership_org ON asset_ownership(org_owner_id);
CREATE INDEX idx_asset_ownership_asset ON asset_ownership(asset_id);

-- Knowledge
CREATE INDEX idx_knw_laws_jurisdiction ON knw_laws(jurisdiction_id);
CREATE INDEX idx_knw_laws_category ON knw_laws(category_id);
CREATE INDEX idx_knw_articles_category ON knw_articles(category_id);
CREATE INDEX idx_knw_articles_slug ON knw_articles(slug);
CREATE INDEX idx_knw_articles_published ON knw_articles(is_published, published_at) WHERE is_published = TRUE;
CREATE INDEX idx_knw_articles_title_trgm ON knw_articles USING GIN(title gin_trgm_ops);

-- Interactions
CREATE INDEX idx_int_interactions_user ON int_interactions(user_id);
CREATE INDEX idx_int_interactions_type ON int_interactions(type);
CREATE INDEX idx_int_interactions_status ON int_interactions(status);
CREATE INDEX idx_int_emergency_contacts_jurisdiction ON int_emergency_contacts(jurisdiction_id);

-- Notices
CREATE INDEX idx_pub_notices_jurisdiction ON pub_notices(jurisdiction_id);
CREATE INDEX idx_pub_notices_published ON pub_notices(is_published, published_at) WHERE is_published = TRUE;
CREATE INDEX idx_pub_notices_title_trgm ON pub_notices USING GIN(title gin_trgm_ops);

-- Opportunities
CREATE INDEX idx_opp_opportunities_org ON opp_opportunities(org_id);
CREATE INDEX idx_opp_opportunities_category ON opp_opportunities(category_id);
CREATE INDEX idx_opp_opportunities_active ON opp_opportunities(is_active, closes_at);

-- AI / UDRE
CREATE INDEX idx_sys_udre_queries_user ON sys_udre_queries(user_id);
CREATE INDEX idx_sys_conversations_user ON sys_conversations(user_id);
CREATE INDEX idx_sys_messages_conversation ON sys_messages(conversation_id);

-- Provenance
CREATE INDEX idx_sys_provenance_logs_record ON sys_provenance_logs(record_id);
CREATE INDEX idx_sys_provenance_logs_table ON sys_provenance_logs(table_name);

-- Offline Sync
CREATE INDEX idx_sys_offline_sync_user ON sys_offline_sync_queue(user_id);
CREATE INDEX idx_sys_offline_sync_status ON sys_offline_sync_queue(status);

-- JSONB GIN Indexes
CREATE INDEX idx_jrn_active_journeys_context_gin ON jrn_active_journeys USING GIN(context_data);
CREATE INDEX idx_asset_records_attributes_gin ON asset_records USING GIN(attributes);
CREATE INDEX idx_int_interactions_payload_gin ON int_interactions USING GIN(payload);
CREATE INDEX idx_srv_services_eligibility_gin ON srv_services USING GIN(eligibility_rules);

-- ============================================================================
-- X. TRIGGERS (Auto updated_at on all mutable tables)
-- ============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tax_domains_upd           BEFORE UPDATE ON tax_domains           FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_tax_categories_upd        BEFORE UPDATE ON tax_categories        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_loc_jurisdictions_upd     BEFORE UPDATE ON loc_jurisdictions     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_loc_places_upd            BEFORE UPDATE ON loc_places            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_core_users_upd            BEFORE UPDATE ON core_users            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_core_households_upd       BEFORE UPDATE ON core_households       FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_org_organisations_upd     BEFORE UPDATE ON org_organisations     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_org_departments_upd       BEFORE UPDATE ON org_departments       FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_srv_services_upd          BEFORE UPDATE ON srv_services          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_jrn_templates_upd         BEFORE UPDATE ON jrn_templates         FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_jrn_active_journeys_upd   BEFORE UPDATE ON jrn_active_journeys   FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_asset_records_upd         BEFORE UPDATE ON asset_records         FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_knw_laws_upd              BEFORE UPDATE ON knw_laws              FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_knw_articles_upd          BEFORE UPDATE ON knw_articles          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_int_interactions_upd      BEFORE UPDATE ON int_interactions      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_int_emergency_contacts_upd BEFORE UPDATE ON int_emergency_contacts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_pub_notices_upd           BEFORE UPDATE ON pub_notices           FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_opp_opportunities_upd     BEFORE UPDATE ON opp_opportunities     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_opp_applications_upd      BEFORE UPDATE ON opp_applications      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_civ_consultations_upd     BEFORE UPDATE ON civ_consultations     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_res_resources_upd         BEFORE UPDATE ON res_resources         FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_acc_profiles_upd          BEFORE UPDATE ON acc_profiles          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_fnd_workspaces_upd        BEFORE UPDATE ON fnd_workspaces        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_fnd_stages_upd            BEFORE UPDATE ON fnd_stages            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_fnd_tasks_upd             BEFORE UPDATE ON fnd_tasks             FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_biz_profiles_upd          BEFORE UPDATE ON biz_profiles          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_sys_conversations_upd     BEFORE UPDATE ON sys_conversations     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_sys_offline_packs_upd     BEFORE UPDATE ON sys_offline_packs     FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- Y. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE core_users              ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_sessions           ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_households         ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_household_members  ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_active_journeys     ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_steps               ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_attachments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE int_interactions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE opp_applications        ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_offline_sync_queue  ENABLE ROW LEVEL SECURITY;

-- Users can only see and modify their own profile
CREATE POLICY pol_core_users_self ON core_users
    USING (id = current_setting('app.current_user_id', TRUE)::UUID);

-- Sessions are private to the owning user
CREATE POLICY pol_core_sessions_self ON core_sessions
    USING (user_id = current_setting('app.current_user_id', TRUE)::UUID);

-- Households are visible to their members
CREATE POLICY pol_core_households_member ON core_households
    USING (id IN (
        SELECT household_id FROM core_household_members
        WHERE user_id = current_setting('app.current_user_id', TRUE)::UUID
    ));

-- Journey data is private to the owning user
CREATE POLICY pol_jrn_active_journeys_self ON jrn_active_journeys
    USING (user_id = current_setting('app.current_user_id', TRUE)::UUID);

-- Interactions are private to the submitting user
CREATE POLICY pol_int_interactions_self ON int_interactions
    USING (user_id = current_setting('app.current_user_id', TRUE)::UUID);

-- Opportunity applications are private to the applicant
CREATE POLICY pol_opp_applications_self ON opp_applications
    USING (user_id = current_setting('app.current_user_id', TRUE)::UUID);

-- Offline sync queue is private to the owning user
CREATE POLICY pol_sys_offline_sync_self ON sys_offline_sync_queue
    USING (user_id = current_setting('app.current_user_id', TRUE)::UUID);

-- ============================================================================
-- Z. COMMENTS (Schema Documentation)
-- ============================================================================

COMMENT ON TABLE tax_domains IS 'The 20 civilisational domains. Seeded once; never structurally modified.';
COMMENT ON TABLE tax_categories IS 'Infinite-depth hierarchical categories within each domain. New services/departments added here, not as new tables.';
COMMENT ON TABLE loc_jurisdictions IS 'Administrative geography from Global down to Village. Supports any country or planet.';
COMMENT ON TABLE org_organisations IS 'Any entity that provides services: government ministries, hospitals, courts, businesses, NGOs, etc.';
COMMENT ON TABLE srv_services IS 'Any service a human or organisation can consume. The universal service model.';
COMMENT ON TABLE jrn_templates IS 'State machine definitions for any workflow. New processes added as new rows, not new tables.';
COMMENT ON TABLE jrn_active_journeys IS 'A human in progress of completing a service workflow.';
COMMENT ON TABLE asset_records IS 'Any asset a human or organisation can own: land, vehicles, IP, documents, licenses.';
COMMENT ON TABLE int_interactions IS 'Any interaction between a human and the system: feedback, disputes, emergencies, consultations.';
COMMENT ON TABLE sys_udre_queries IS 'UDRE: Universal Decision & Routing Engine. AI interprets intent; deterministic rules route to services.';
COMMENT ON TABLE sys_provenance_logs IS 'Immutable audit trail for all data changes. Supports PCP (Provenance & Credibility Protocol).';
