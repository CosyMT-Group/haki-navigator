-- ============================================================================
-- HAKI NAVIGATOR — UNIFIED POSTGRESQL SCHEMA (PHASE 1)
-- ============================================================================
-- Target:      PostgreSQL 15+ / Supabase
-- Version:     1.0.0
-- Date:        2026-07-19
-- Author:      Haki Navigator Architecture Team
--
-- Description:
--   Single, unified, production-ready schema consolidating:
--   • Existing MySQL/Drizzle schema (drizzle/schema.ts)
--   • Provided partial SQL dump (pasted_content_4.txt)
--   • All TypeScript interfaces (shared/*.ts)
--   • All 24 tRPC routers (server/routers/*.ts)
--   • Architectural notes from the Master Build Directive
--
-- Design Principles:
--   1. PostgreSQL-native types (UUID, JSONB, TIMESTAMPTZ, INET, POINT)
--   2. snake_case naming throughout (no camelCase column names)
--   3. All PKs are UUID (uuid_generate_v4()) — no serial integers
--   4. All FKs are explicit with ON DELETE semantics
--   5. All timestamps are TIMESTAMPTZ (timezone-aware)
--   6. JSONB for all structured flexible fields (no JSON)
--   7. Enums for all closed-value sets
--   8. Indexes on all FK columns, slug columns, and high-cardinality filters
--   9. updated_at trigger on every mutable table
--  10. Row Level Security (RLS) enabled on all user-data tables
--  11. No INSERT statements — schema only
--  12. PostGIS for geospatial data
--
-- Table Groups:
--   A. Extensions & Utility Functions
--   B. Enums
--   C. Core Identity (users, household, delegations)
--   D. Journey Engine (templates, nodes, active journeys, completions)
--   E. CKM — Canonical Knowledge Model
--   F. Governance & Provenance (PCP, GOV)
--   G. Notices & Publications
--   H. Opportunities
--   I. Emergency Contacts
--   J. Taxonomy & Navigation
--   K. Institutions & Service Catalogue
--   L. Founder Roadmap Workspace
--   M. Businesses & Partners
--   N. Consultations & Participation
--   O. Resources & Knowledge Library
--   P. Accessibility & Inclusion
--   Q. Feedback, Corrections & Support
--   R. Operational Intelligence (OPS)
--   S. Platform Control Plane (PCP)
--   T. Conversations & AI Layer
--   U. Offline & Sync
--   V. Indexes
--   W. Triggers
--   X. Row Level Security
-- ============================================================================


-- ============================================================================
-- A. EXTENSIONS & UTILITY FUNCTIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for ILIKE full-text search on text fields

-- Auto-update updated_at trigger function (shared by all mutable tables)
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- B. ENUMS
-- ============================================================================

-- User & Auth
CREATE TYPE user_role AS ENUM ('user', 'admin', 'moderator', 'editor');

-- Verification & Provenance
CREATE TYPE verification_tier AS ENUM ('official', 'verified', 'community', 'unverified');
CREATE TYPE verification_status AS ENUM ('verified', 'unverified', 'stale', 'critical');
CREATE TYPE pcp_verification_status AS ENUM ('pending', 'in_review', 'verified', 'rejected');

-- Journey Engine
CREATE TYPE journey_state AS ENUM (
    'S0_ENTRY', 'S1_INTAKE', 'S1A_DISAMBIGUATION', 'S1B_NO_COVERAGE',
    'S2_JOURNEY_PRESENTED', 'S2A_DECISION_POINT', 'S3_ACTION_IN_PROGRESS',
    'S3A_BLOCKED', 'S4_ACTION_COMPLETE', 'S5_JOURNEY_COMPLETE',
    'S6_EMERGENCY', 'S7_HUMAN_HANDOFF', 'S8_FEEDBACK'
);
CREATE TYPE journey_complexity AS ENUM ('simple', 'moderate', 'complex');

-- CKM
CREATE TYPE org_type AS ENUM (
    'government', 'private', 'ngo', 'healthcare', 'judicial',
    'educational', 'financial', 'utility', 'police', 'huduma', 'professional'
);
CREATE TYPE ckm_service_type AS ENUM (
    'administrative', 'healthcare', 'legal', 'financial', 'educational', 'utility'
);
CREATE TYPE ckm_availability AS ENUM ('available', 'suspended', 'seasonal');
CREATE TYPE ckm_urgency AS ENUM ('immediate', 'within_30_days', 'within_90_days', 'anytime');
CREATE TYPE ckm_area_type AS ENUM (
    'country', 'county', 'district', 'ward', 'constituency', 'city', 'town'
);
CREATE TYPE ckm_case_status AS ENUM (
    'not_started', 'in_progress', 'blocked', 'completed', 'abandoned'
);
CREATE TYPE ckm_complaint_status AS ENUM (
    'draft', 'submitted', 'under_review', 'resolved', 'dismissed'
);
CREATE TYPE ckm_appeal_status AS ENUM (
    'draft', 'filed', 'under_review', 'upheld', 'dismissed'
);
CREATE TYPE ckm_notification_type AS ENUM (
    'reminder', 'alert', 'opportunity_match', 'system_update', 'blocked_case'
);
CREATE TYPE delivery_channel AS ENUM ('in_app', 'sms', 'whatsapp', 'email');
CREATE TYPE ckm_analytics_event AS ENUM (
    'workflow_started', 'step_blocked', 'search_failed', 'emergency_triggered',
    'workflow_completed', 'article_read', 'opportunity_viewed', 'organisation_viewed'
);

-- Governance
CREATE TYPE knowledge_lifecycle AS ENUM (
    'research', 'draft', 'in_review', 'approved', 'published',
    'monitoring', 'revision', 'deprecated', 'archived', 'retired'
);
CREATE TYPE gov_change_type AS ENUM (
    'new_law', 'fee_change', 'process_change', 'office_change',
    'deadline_change', 'form_change', 'contact_change', 'suspension'
);
CREATE TYPE gov_source_type AS ENUM (
    'official_gazette', 'government_website', 'press_release',
    'court_ruling', 'partner_report', 'citizen_report', 'field_visit'
);
CREATE TYPE gov_editorial_task_type AS ENUM (
    'verify', 'update', 'translate', 'archive', 'review', 'publish'
);
CREATE TYPE gov_editorial_priority AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE gov_editorial_status AS ENUM (
    'open', 'assigned', 'in_progress', 'completed', 'cancelled'
);
CREATE TYPE gov_import_status AS ENUM (
    'pending', 'processing', 'completed', 'failed', 'partial'
);
CREATE TYPE gov_edge_type AS ENUM (
    'supersedes', 'amends', 'implements', 'references', 'conflicts_with',
    'requires', 'related_to', 'replaces'
);
CREATE TYPE gov_collection_method AS ENUM (
    'self_reported', 'field_verified', 'partner_confirmed', 'official_confirmed', 'system_verified'
);

-- Notices
CREATE TYPE notice_verification_status AS ENUM (
    'draft', 'pending_review', 'approved', 'published', 'archived', 'rejected'
);

-- Opportunities
CREATE TYPE opportunity_type AS ENUM (
    'grant', 'scholarship', 'tender', 'loan', 'fellowship', 'award'
);

-- Feedback & Support
CREATE TYPE feedback_type AS ENUM ('correction', 'outdated', 'helpful', 'unclear', 'other');
CREATE TYPE feedback_status AS ENUM ('open', 'reviewed', 'resolved');
CREATE TYPE ticket_category AS ENUM (
    'technical', 'content', 'account', 'accessibility', 'legal', 'other'
);
CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE ticket_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');
CREATE TYPE verification_request_priority AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE verification_request_status AS ENUM ('open', 'in_review', 'resolved', 'dismissed');

-- Founder Workspace
CREATE TYPE workspace_member_role AS ENUM ('owner', 'collaborator', 'advisor', 'reviewer');
CREATE TYPE roadmap_status AS ENUM ('not_started', 'in_progress', 'completed', 'blocked');
CREATE TYPE gate_type AS ENUM ('all_required_tasks', 'admin_approval', 'evidence_required');
CREATE TYPE evidence_type AS ENUM ('note', 'document', 'screenshot', 'url', 'video');

-- Business
CREATE TYPE business_status AS ENUM ('active', 'inactive', 'suspended', 'pending_verification');
CREATE TYPE business_moderation_action AS ENUM (
    'approved', 'rejected', 'suspended', 'reinstated', 'flagged', 'escalated'
);
CREATE TYPE partner_type AS ENUM (
    'government', 'ngo', 'private', 'academic', 'media', 'other'
);

-- Consultation & Participation
CREATE TYPE consultation_status AS ENUM (
    'draft', 'open', 'closed', 'analysing', 'published'
);
CREATE TYPE question_type AS ENUM (
    'text', 'multiple_choice', 'rating', 'yes_no', 'ranking'
);

-- Resources
CREATE TYPE resource_type AS ENUM (
    'guide', 'form', 'template', 'video', 'infographic', 'report', 'dataset'
);

-- Accessibility
CREATE TYPE accessibility_issue_type AS ENUM (
    'visual', 'hearing', 'motor', 'cognitive', 'language', 'connectivity', 'other'
);
CREATE TYPE accessibility_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE accessibility_status AS ENUM ('open', 'in_review', 'resolved', 'wont_fix');

-- OPS
CREATE TYPE ops_signal_source AS ENUM (
    'citizen_report', 'field_visit', 'partner_report', 'official_statement',
    'social_media', 'news', 'system_monitor', 'ai_inference'
);
CREATE TYPE ops_entity_status AS ENUM (
    'open', 'closed', 'busy', 'offline', 'limited_service', 'emergency_mode',
    'strike', 'maintenance', 'holiday_schedule', 'appointment_only',
    'partial_outage', 'system_unavailable', 'power_interruption', 'network_disruption'
);
CREATE TYPE ops_verification_level AS ENUM (
    'unverified', 'citizen_reported', 'field_verified',
    'partner_confirmed', 'official_confirmed', 'system_verified'
);
CREATE TYPE ops_statistical_reliability AS ENUM (
    'insufficient_data', 'low', 'moderate', 'high', 'very_high'
);

-- PCP (Platform Control Plane)
CREATE TYPE pcp_rollout_mode AS ENUM (
    'global', 'country', 'county', 'role', 'user_group',
    'beta', 'percentage', 'device_version'
);
CREATE TYPE pcp_environment AS ENUM ('production', 'staging', 'development', 'all');
CREATE TYPE pcp_platform AS ENUM ('web', 'mobile', 'all');
CREATE TYPE pcp_announcement_type AS ENUM (
    'maintenance', 'feature', 'security', 'policy', 'emergency', 'general'
);
CREATE TYPE pcp_announcement_severity AS ENUM ('info', 'warning', 'critical');
CREATE TYPE pcp_experiment_status AS ENUM (
    'draft', 'running', 'paused', 'completed', 'cancelled'
);

-- Conversation
CREATE TYPE conversation_role AS ENUM ('user', 'assistant', 'system');

-- Traffic
CREATE TYPE traffic_level AS ENUM ('low', 'moderate', 'high', 'very_high');


-- ============================================================================
-- C. CORE IDENTITY
-- ============================================================================

CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    open_id             VARCHAR(64)  NOT NULL UNIQUE,
    name                TEXT,
    email               VARCHAR(320),
    login_method        VARCHAR(64),
    role                user_role    NOT NULL DEFAULT 'user',
    county              VARCHAR(100),
    life_stage          VARCHAR(64),
    preferred_language  VARCHAR(16)  DEFAULT 'en',
    phone_number        VARCHAR(20),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    last_signed_in      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE household_members (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id        UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_name     TEXT        NOT NULL,
    relationship    VARCHAR(64) NOT NULL,
    date_of_birth   VARCHAR(20),
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE delegations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    delegator_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    delegate_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scope           JSONB       NOT NULL, -- e.g. ["all"] or ["healthcare","legal"]
    expires_at      TIMESTAMPTZ,
    is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inclusion_profiles (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                 UUID        NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    has_visual_impairment   BOOLEAN     NOT NULL DEFAULT FALSE,
    has_hearing_impairment  BOOLEAN     NOT NULL DEFAULT FALSE,
    has_motor_impairment    BOOLEAN     NOT NULL DEFAULT FALSE,
    has_cognitive_needs     BOOLEAN     NOT NULL DEFAULT FALSE,
    preferred_font_size     VARCHAR(16) DEFAULT 'medium',
    needs_plain_language    BOOLEAN     NOT NULL DEFAULT FALSE,
    needs_sign_language     BOOLEAN     NOT NULL DEFAULT FALSE,
    connectivity_level      VARCHAR(32) DEFAULT 'standard', -- standard, low, offline
    assistive_tech          JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inclusive_content_variants (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(64) NOT NULL,
    entity_id       UUID        NOT NULL,
    variant_type    VARCHAR(64) NOT NULL, -- plain_language, sign_language_url, audio_url, large_print
    content         TEXT,
    media_url       TEXT,
    language_code   VARCHAR(16) NOT NULL DEFAULT 'en',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- D. JOURNEY ENGINE
-- ============================================================================

CREATE TABLE journey_templates (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(128)    NOT NULL UNIQUE,
    title               TEXT            NOT NULL,
    domain              VARCHAR(64)     NOT NULL,
    situation_triggers  JSONB           NOT NULL,
    description         TEXT            NOT NULL,
    jurisdiction        VARCHAR(64)     NOT NULL DEFAULT 'KE',
    estimated_days      INTEGER,
    complexity          journey_complexity DEFAULT 'moderate',
    tags                JSONB,
    is_active           BOOLEAN         NOT NULL DEFAULT TRUE,
    last_verified_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    verified_by         TEXT,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE journey_nodes (
    id                      UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id             UUID                NOT NULL REFERENCES journey_templates(id) ON DELETE CASCADE,
    step_number             INTEGER             NOT NULL,
    title                   TEXT                NOT NULL,
    description             TEXT                NOT NULL,
    institution             TEXT                NOT NULL,
    institution_type        VARCHAR(64),
    required_documents      JSONB               NOT NULL,
    fees                    JSONB,
    estimated_days          INTEGER,
    deadline                TEXT,
    common_failure_modes    JSONB,
    tips                    JSONB,
    office_address          TEXT,
    office_hours            TEXT,
    phone_number            TEXT,
    website                 TEXT,
    best_time_to_visit      TEXT,
    peak_hours              TEXT,
    source_url              TEXT,
    source_name             TEXT,
    verification_tier       verification_tier   NOT NULL DEFAULT 'verified',
    last_verified_at        TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    is_branch_point         BOOLEAN             DEFAULT FALSE,
    branch_condition        TEXT,
    next_node_ids           JSONB,
    is_optional             BOOLEAN             DEFAULT FALSE,
    created_at              TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE TABLE active_journeys (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    for_member_id       UUID            REFERENCES household_members(id) ON DELETE SET NULL,
    template_id         UUID            NOT NULL REFERENCES journey_templates(id) ON DELETE CASCADE,
    resume_code         VARCHAR(8)      NOT NULL UNIQUE,
    state               journey_state   NOT NULL DEFAULT 'S2_JOURNEY_PRESENTED',
    current_node_id     UUID            REFERENCES journey_nodes(id) ON DELETE SET NULL,
    situation_text      TEXT,
    user_answers        JSONB,
    notes               TEXT,
    is_active           BOOLEAN         NOT NULL DEFAULT TRUE,
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE action_completions (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    journey_id      UUID        NOT NULL REFERENCES active_journeys(id) ON DELETE CASCADE,
    node_id         UUID        NOT NULL REFERENCES journey_nodes(id) ON DELETE CASCADE,
    user_id         UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    completed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes           TEXT,
    was_blocked     BOOLEAN     DEFAULT FALSE,
    block_reason    TEXT
);


-- ============================================================================
-- E. CKM — CANONICAL KNOWLEDGE MODEL
-- ============================================================================

CREATE TABLE ckm_jurisdictions (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    code                VARCHAR(16) NOT NULL UNIQUE,
    name                TEXT        NOT NULL,
    type                VARCHAR(64) NOT NULL,
    parent_code         VARCHAR(16),
    currency            VARCHAR(8)  NOT NULL,
    languages           JSONB       NOT NULL,
    timezone            VARCHAR(64) NOT NULL,
    is_platform_active  BOOLEAN     NOT NULL DEFAULT TRUE,
    schema_version      INTEGER     NOT NULL DEFAULT 1,
    is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_organisations (
    id                      UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                    VARCHAR(128) NOT NULL UNIQUE,
    jurisdiction_code       VARCHAR(16) NOT NULL DEFAULT 'KE',
    name                    TEXT        NOT NULL,
    acronym                 VARCHAR(64),
    org_type                org_type    NOT NULL,
    description             TEXT        NOT NULL,
    registration_number     VARCHAR(128),
    status                  VARCHAR(64) NOT NULL DEFAULT 'active',
    website                 TEXT,
    logo_url                TEXT,
    parent_organisation_id  UUID        REFERENCES ckm_organisations(id) ON DELETE SET NULL,
    schema_version          INTEGER     NOT NULL DEFAULT 1,
    is_active               BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata                JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_locations (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(128) NOT NULL UNIQUE,
    jurisdiction_code   VARCHAR(16) NOT NULL DEFAULT 'KE',
    organisation_id     UUID        REFERENCES ckm_organisations(id) ON DELETE SET NULL,
    name                TEXT        NOT NULL,
    location_type       VARCHAR(64),
    street_address      TEXT,
    city                VARCHAR(128),
    county              VARCHAR(100),
    postcode            VARCHAR(16),
    country             VARCHAR(64) NOT NULL DEFAULT 'Kenya',
    coordinates         GEOMETRY(Point, 4326),
    phone               TEXT,
    alt_phone           TEXT,
    email               TEXT,
    office_hours        TEXT,
    best_time_to_visit  TEXT,
    peak_hours          TEXT,
    avg_wait_minutes    INTEGER,
    traffic_level       traffic_level DEFAULT 'moderate',
    is_accessible       BOOLEAN     DEFAULT TRUE,
    is_head_office      BOOLEAN     DEFAULT FALSE,
    schema_version      INTEGER     NOT NULL DEFAULT 1,
    is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_contacts (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    organisation_id     UUID        REFERENCES ckm_organisations(id) ON DELETE CASCADE,
    location_id         UUID        REFERENCES ckm_locations(id) ON DELETE SET NULL,
    jurisdiction_code   VARCHAR(16) NOT NULL DEFAULT 'KE',
    contact_type        VARCHAR(64) NOT NULL, -- phone, email, whatsapp, fax, social
    value               TEXT        NOT NULL,
    label               VARCHAR(128),
    is_primary          BOOLEAN     NOT NULL DEFAULT FALSE,
    is_public           BOOLEAN     NOT NULL DEFAULT TRUE,
    schema_version      INTEGER     NOT NULL DEFAULT 1,
    is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_laws (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(128) NOT NULL UNIQUE,
    jurisdiction_code   VARCHAR(16) NOT NULL DEFAULT 'KE',
    title               TEXT        NOT NULL,
    short_title         TEXT,
    citation            VARCHAR(256),
    law_type            VARCHAR(64),
    enacted_date        DATE,
    effective_date      DATE,
    summary             TEXT,
    full_text_url       TEXT,
    official_source_url TEXT,
    verification_status verification_status NOT NULL DEFAULT 'unverified',
    last_verified_at    TIMESTAMPTZ,
    schema_version      INTEGER     NOT NULL DEFAULT 1,
    is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_workflows (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(128) NOT NULL UNIQUE,
    jurisdiction_code   VARCHAR(16) NOT NULL DEFAULT 'KE',
    title               TEXT        NOT NULL,
    description         TEXT,
    domain              VARCHAR(64),
    estimated_days      INTEGER,
    total_fees_label    VARCHAR(128),
    official_url        TEXT,
    provenance_source   TEXT,
    verification_status verification_status NOT NULL DEFAULT 'unverified',
    last_verified_at    TIMESTAMPTZ,
    schema_version      INTEGER     NOT NULL DEFAULT 1,
    is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_workflow_steps (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id         UUID        NOT NULL REFERENCES ckm_workflows(id) ON DELETE CASCADE,
    step_order          INTEGER     NOT NULL,
    title               TEXT        NOT NULL,
    description         TEXT,
    institution         TEXT,
    required_documents  JSONB,
    fees                JSONB,
    estimated_days      INTEGER,
    deadline_label      TEXT,
    tips                JSONB,
    official_url        TEXT,
    provenance_source   TEXT,
    last_verified_at    TIMESTAMPTZ,
    schema_version      INTEGER     NOT NULL DEFAULT 1,
    is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_services (
    id                  UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(128)        NOT NULL UNIQUE,
    jurisdiction_code   VARCHAR(16)         NOT NULL DEFAULT 'KE',
    name                TEXT                NOT NULL,
    description         TEXT,
    service_type        ckm_service_type    NOT NULL DEFAULT 'administrative',
    availability        ckm_availability    NOT NULL DEFAULT 'available',
    organisation_id     UUID                REFERENCES ckm_organisations(id) ON DELETE SET NULL,
    workflow_id         UUID                REFERENCES ckm_workflows(id) ON DELETE SET NULL,
    verification_status verification_status NOT NULL DEFAULT 'unverified',
    last_verified_at    TIMESTAMPTZ,
    schema_version      INTEGER             NOT NULL DEFAULT 1,
    is_active           BOOLEAN             NOT NULL DEFAULT TRUE,
    metadata            JSONB,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_life_events (
    id                      UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                    VARCHAR(128)    NOT NULL UNIQUE,
    jurisdiction_code       VARCHAR(16)     NOT NULL DEFAULT 'KE',
    name                    TEXT            NOT NULL,
    description             TEXT,
    urgency                 ckm_urgency     NOT NULL DEFAULT 'anytime',
    icon                    VARCHAR(64),
    related_workflow_ids    JSONB,
    schema_version          INTEGER         NOT NULL DEFAULT 1,
    is_active               BOOLEAN         NOT NULL DEFAULT TRUE,
    metadata                JSONB,
    created_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_knowledge_articles (
    id                          UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                        VARCHAR(128)        NOT NULL UNIQUE,
    jurisdiction_code           VARCHAR(16)         NOT NULL DEFAULT 'KE',
    title                       TEXT                NOT NULL,
    summary                     TEXT                NOT NULL,
    body                        TEXT                NOT NULL,
    plain_language_version      TEXT,
    faqs                        JSONB,
    related_law_ids             JSONB,
    related_workflow_ids        JSONB,
    related_organisation_ids    JSONB,
    media_urls                  JSONB,
    download_urls               JSONB,
    verification_status         verification_status NOT NULL DEFAULT 'unverified',
    last_verified_at            TIMESTAMPTZ,
    schema_version              INTEGER             NOT NULL DEFAULT 1,
    is_active                   BOOLEAN             NOT NULL DEFAULT TRUE,
    metadata                    JSONB,
    created_at                  TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_offline_packs (
    id                      UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    version                 VARCHAR(32) NOT NULL,
    jurisdiction_code       VARCHAR(16) NOT NULL DEFAULT 'KE',
    size_kb                 INTEGER     NOT NULL DEFAULT 0,
    included_workflow_ids   JSONB,
    included_emergency_ids  JSONB,
    included_contact_ids    JSONB,
    generated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at              TIMESTAMPTZ NOT NULL,
    schema_version          INTEGER     NOT NULL DEFAULT 1,
    is_active               BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata                JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_administrative_areas (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(128)    NOT NULL UNIQUE,
    jurisdiction_code   VARCHAR(16)     NOT NULL DEFAULT 'KE',
    name                VARCHAR(255)    NOT NULL,
    area_type           ckm_area_type   NOT NULL DEFAULT 'county',
    parent_slug         VARCHAR(128),
    code                VARCHAR(32),
    population          INTEGER,
    coordinates         GEOMETRY(Point, 4326),
    translations        JSONB,
    schema_version      INTEGER         NOT NULL DEFAULT 1,
    is_active           BOOLEAN         NOT NULL DEFAULT TRUE,
    metadata            JSONB,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_cases (
    id                  UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID                NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    workflow_id         UUID                REFERENCES ckm_workflows(id) ON DELETE SET NULL,
    workflow_slug       VARCHAR(128),
    jurisdiction_code   VARCHAR(16)         NOT NULL DEFAULT 'KE',
    status              ckm_case_status     NOT NULL DEFAULT 'not_started',
    current_step_order  INTEGER             NOT NULL DEFAULT 0,
    block_reason        TEXT,
    completed_at        TIMESTAMPTZ,
    notes               TEXT,
    evidence_json       JSONB,
    schema_version      INTEGER             NOT NULL DEFAULT 1,
    metadata            JSONB,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_complaints (
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID                    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organisation_id     UUID                    REFERENCES ckm_organisations(id) ON DELETE SET NULL,
    workflow_id         UUID                    REFERENCES ckm_workflows(id) ON DELETE SET NULL,
    jurisdiction_code   VARCHAR(16)             NOT NULL DEFAULT 'KE',
    subject             VARCHAR(512)            NOT NULL,
    description         TEXT                    NOT NULL,
    status              ckm_complaint_status    NOT NULL DEFAULT 'draft',
    reference_number    VARCHAR(64),
    resolution_notes    TEXT,
    resolved_at         TIMESTAMPTZ,
    schema_version      INTEGER                 NOT NULL DEFAULT 1,
    metadata            JSONB,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_appeals (
    id                  UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID                NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    complaint_id        UUID                REFERENCES ckm_complaints(id) ON DELETE SET NULL,
    case_id             UUID                REFERENCES ckm_cases(id) ON DELETE SET NULL,
    jurisdiction_code   VARCHAR(16)         NOT NULL DEFAULT 'KE',
    grounds_for_appeal  TEXT                NOT NULL,
    status              ckm_appeal_status   NOT NULL DEFAULT 'draft',
    filed_at            TIMESTAMPTZ,
    decided_at          TIMESTAMPTZ,
    decision_notes      TEXT,
    schema_version      INTEGER             NOT NULL DEFAULT 1,
    metadata            JSONB,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_analytics_records (
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type          ckm_analytics_event     NOT NULL,
    entity_type         VARCHAR(64),
    entity_id           UUID,
    entity_slug         VARCHAR(128),
    jurisdiction_code   VARCHAR(16)             NOT NULL DEFAULT 'KE',
    anonymised_region   VARCHAR(128),
    session_id          VARCHAR(64),
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

CREATE TABLE ckm_verification_records (
    id              UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(64)             NOT NULL,
    entity_id       UUID                    NOT NULL,
    entity_slug     VARCHAR(128),
    status          pcp_verification_status NOT NULL DEFAULT 'pending',
    verified_by     VARCHAR(255),
    notes           TEXT,
    requested_at    TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    resolved_at     TIMESTAMPTZ
);

CREATE TABLE ckm_notifications (
    id                  UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID                        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type   ckm_notification_type       NOT NULL DEFAULT 'alert',
    title               VARCHAR(255)                NOT NULL,
    body                TEXT                        NOT NULL,
    delivery_channel    delivery_channel            NOT NULL DEFAULT 'in_app',
    is_read             BOOLEAN                     NOT NULL DEFAULT FALSE,
    entity_type         VARCHAR(64),
    entity_id           UUID,
    action_url          VARCHAR(512),
    scheduled_at        TIMESTAMPTZ,
    sent_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ                 NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- F. GOVERNANCE & PROVENANCE
-- ============================================================================

CREATE TABLE gov_sources (
    id                  UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(255)        NOT NULL UNIQUE,
    name                VARCHAR(255)        NOT NULL,
    source_type         gov_source_type     NOT NULL,
    url                 TEXT,
    publisher           VARCHAR(255),
    jurisdiction_code   VARCHAR(16)         NOT NULL DEFAULT 'KE',
    reliability_score   SMALLINT            DEFAULT 50 CHECK (reliability_score BETWEEN 0 AND 100),
    is_active           BOOLEAN             NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_versions (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(64)     NOT NULL,
    entity_id       UUID            NOT NULL,
    version_number  INTEGER         NOT NULL,
    lifecycle       knowledge_lifecycle NOT NULL DEFAULT 'draft',
    snapshot        JSONB           NOT NULL,
    changed_by      UUID            REFERENCES users(id) ON DELETE SET NULL,
    change_summary  TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_change_flags (
    id                  UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type         VARCHAR(64)         NOT NULL,
    entity_id           UUID                NOT NULL,
    change_type         gov_change_type     NOT NULL,
    source_id           UUID                REFERENCES gov_sources(id) ON DELETE SET NULL,
    description         TEXT                NOT NULL,
    detected_at         TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    is_confirmed        BOOLEAN             NOT NULL DEFAULT FALSE,
    confirmed_at        TIMESTAMPTZ,
    confirmed_by        UUID                REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE gov_evidence (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    change_flag_id  UUID        REFERENCES gov_change_flags(id) ON DELETE CASCADE,
    source_id       UUID        REFERENCES gov_sources(id) ON DELETE SET NULL,
    evidence_url    TEXT,
    evidence_text   TEXT,
    captured_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_editorial_tasks (
    id              UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(64)                 NOT NULL,
    entity_id       UUID                        NOT NULL,
    task_type       gov_editorial_task_type     NOT NULL,
    priority        gov_editorial_priority      NOT NULL DEFAULT 'medium',
    status          gov_editorial_status        NOT NULL DEFAULT 'open',
    assigned_to     UUID                        REFERENCES users(id) ON DELETE SET NULL,
    due_at          TIMESTAMPTZ,
    notes           TEXT,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ                 NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ                 NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_import_jobs (
    id              UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id       UUID                REFERENCES gov_sources(id) ON DELETE SET NULL,
    status          gov_import_status   NOT NULL DEFAULT 'pending',
    records_total   INTEGER             DEFAULT 0,
    records_ok      INTEGER             DEFAULT 0,
    records_failed  INTEGER             DEFAULT 0,
    error_log       JSONB,
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_knowledge_edges (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_type       VARCHAR(64)     NOT NULL,
    from_id         UUID            NOT NULL,
    to_type         VARCHAR(64)     NOT NULL,
    to_id           UUID            NOT NULL,
    edge_type       gov_edge_type   NOT NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_quality_scores (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type         VARCHAR(64) NOT NULL,
    entity_id           UUID        NOT NULL,
    completeness_score  SMALLINT    DEFAULT 0 CHECK (completeness_score BETWEEN 0 AND 100),
    freshness_score     SMALLINT    DEFAULT 0 CHECK (freshness_score BETWEEN 0 AND 100),
    accuracy_score      SMALLINT    DEFAULT 0 CHECK (accuracy_score BETWEEN 0 AND 100),
    overall_score       SMALLINT    DEFAULT 0 CHECK (overall_score BETWEEN 0 AND 100),
    scored_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_verification_metadata (
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type         VARCHAR(64)             NOT NULL,
    entity_id           UUID                    NOT NULL,
    verification_status pcp_verification_status NOT NULL DEFAULT 'pending',
    verified_by         UUID                    REFERENCES users(id) ON DELETE SET NULL,
    source_id           UUID                    REFERENCES gov_sources(id) ON DELETE SET NULL,
    notes               TEXT,
    verified_at         TIMESTAMPTZ,
    next_review_at      TIMESTAMPTZ,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_verification_history (
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type         VARCHAR(64)             NOT NULL,
    entity_id           UUID                    NOT NULL,
    previous_status     pcp_verification_status,
    new_status          pcp_verification_status NOT NULL,
    changed_by          UUID                    REFERENCES users(id) ON DELETE SET NULL,
    notes               TEXT,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

CREATE TABLE gov_audit_trail (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id        UUID        REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(128) NOT NULL,
    entity_type     VARCHAR(64),
    entity_id       UUID,
    before_state    JSONB,
    after_state     JSONB,
    ip_address      INET,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE aggregate_publications (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_code   VARCHAR(16) NOT NULL DEFAULT 'KE',
    publication_type    VARCHAR(64) NOT NULL,
    title               TEXT        NOT NULL,
    period_label        VARCHAR(64),
    period_start        DATE,
    period_end          DATE,
    data_snapshot       JSONB       NOT NULL,
    published_by        UUID        REFERENCES users(id) ON DELETE SET NULL,
    published_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE correction_requests (
    id              UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(64)                 NOT NULL,
    entity_id       UUID                        NOT NULL,
    requested_by    UUID                        REFERENCES users(id) ON DELETE SET NULL,
    assigned_to     UUID                        REFERENCES users(id) ON DELETE SET NULL,
    priority        gov_editorial_priority      NOT NULL DEFAULT 'medium',
    status          gov_editorial_status        NOT NULL DEFAULT 'open',
    notes           TEXT,
    resolved_notes  TEXT,
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ                 NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ                 NOT NULL DEFAULT NOW()
);

CREATE TABLE verification_requests (
    id              UUID                            PRIMARY KEY DEFAULT uuid_generate_v4(),
    node_id         UUID                            REFERENCES journey_nodes(id) ON DELETE SET NULL,
    template_id     UUID                            REFERENCES journey_templates(id) ON DELETE SET NULL,
    requested_by    UUID                            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_to     UUID                            REFERENCES users(id) ON DELETE SET NULL,
    priority        verification_request_priority   NOT NULL DEFAULT 'medium',
    status          verification_request_status     NOT NULL DEFAULT 'open',
    notes           TEXT,
    resolved_notes  TEXT,
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ                     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ                     NOT NULL DEFAULT NOW()
);

-- Service Catalogue (linked to institutions)
CREATE TABLE service_catalogue (
    id                          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    organisation_id             UUID        NOT NULL REFERENCES ckm_organisations(id) ON DELETE CASCADE,
    service_name                VARCHAR(255) NOT NULL,
    service_description         TEXT,
    service_category            VARCHAR(128),
    stated_delivery_time_label  VARCHAR(128),
    operating_hours             VARCHAR(255),
    service_channel             VARCHAR(64) NOT NULL DEFAULT 'in_person',
    official_source_url         VARCHAR(512),
    last_verified_at            TIMESTAMPTZ,
    is_active                   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at                  TIMESTAMPTZ DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ DEFAULT NOW()
);

-- Service Metric Definitions
CREATE TABLE service_metric_definitions (
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    organisation_id     UUID                    NOT NULL REFERENCES ckm_organisations(id) ON DELETE CASCADE,
    metric_name         VARCHAR(255)            NOT NULL,
    metric_description  TEXT,
    unit                VARCHAR(64),
    collection_method   gov_collection_method   NOT NULL DEFAULT 'self_reported',
    methodology         TEXT,
    created_at          TIMESTAMPTZ             DEFAULT NOW()
);

-- Metric Observations
CREATE TABLE metric_observations (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_id       UUID        NOT NULL REFERENCES service_metric_definitions(id) ON DELETE CASCADE,
    period_label    VARCHAR(64),
    period_start    DATE,
    period_end      DATE,
    value           NUMERIC,
    unit            VARCHAR(64),
    notes           TEXT,
    recorded_by     UUID        REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Institution County Offices (legacy compatibility + enrichment)
CREATE TABLE institution_county_offices (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    institution_key     VARCHAR(128)    NOT NULL,
    institution_name    TEXT            NOT NULL,
    county              VARCHAR(100)    NOT NULL,
    office_address      TEXT,
    phone_number        TEXT,
    alt_phone_number    TEXT,
    office_hours        TEXT,
    traffic_level       traffic_level   DEFAULT 'moderate',
    avg_wait_minutes    INTEGER,
    service_rate        SMALLINT        CHECK (service_rate BETWEEN 0 AND 100),
    best_time_to_visit  TEXT,
    peak_hours          TEXT,
    is_head_office      BOOLEAN         NOT NULL DEFAULT FALSE,
    website             TEXT,
    notes               TEXT,
    last_verified_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- Institution Responses (to citizen feedback)
CREATE TABLE institution_responses (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    institution_id  UUID        NOT NULL REFERENCES ckm_organisations(id) ON DELETE CASCADE,
    feedback_id     UUID        REFERENCES feedback(id) ON DELETE SET NULL,
    response_text   TEXT        NOT NULL,
    responded_by    UUID        REFERENCES users(id) ON DELETE SET NULL,
    responded_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- G. NOTICES & PUBLICATIONS
-- ============================================================================

CREATE TABLE notice_sources (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL,
    url             TEXT,
    source_type     VARCHAR(64),
    is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notices (
    id                      UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id               UUID                        REFERENCES notice_sources(id) ON DELETE SET NULL,
    title                   VARCHAR(512)                NOT NULL,
    slug                    VARCHAR(512)                NOT NULL UNIQUE,
    category                VARCHAR(128),
    headline                TEXT,
    plain_language_summary  TEXT,
    body_html               TEXT,
    original_url            TEXT,
    publication_date        DATE,
    effective_date          DATE,
    deadline_date           DATE,
    affected_groups         JSONB,
    what_changed            TEXT,
    previous_position       TEXT,
    what_to_do_next         TEXT,
    verification_status     notice_verification_status  NOT NULL DEFAULT 'draft',
    reviewed_by             UUID                        REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at             TIMESTAMPTZ,
    superseded_by_id        UUID                        REFERENCES notices(id) ON DELETE SET NULL,
    is_published            BOOLEAN                     NOT NULL DEFAULT FALSE,
    published_at            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ                 DEFAULT NOW(),
    updated_at              TIMESTAMPTZ                 DEFAULT NOW()
);

CREATE TABLE notice_tags (
    id      UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    name    VARCHAR(128) NOT NULL UNIQUE
);

CREATE TABLE notice_to_tags (
    notice_id   UUID NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES notice_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (notice_id, tag_id)
);

CREATE TABLE notice_reads (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    notice_id   UUID        NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
    user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    read_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notice_saves (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    notice_id   UUID        NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
    user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    saved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notice_review_events (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    notice_id       UUID        NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
    reviewer_id     UUID        REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(64) NOT NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notice_versions (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    notice_id       UUID        NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
    version_number  INTEGER     NOT NULL,
    snapshot        JSONB       NOT NULL,
    changed_by      UUID        REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE moderation_reports (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(64) NOT NULL,
    entity_id       UUID        NOT NULL,
    reported_by     UUID        REFERENCES users(id) ON DELETE SET NULL,
    reason          TEXT        NOT NULL,
    status          VARCHAR(64) NOT NULL DEFAULT 'open',
    resolved_by     UUID        REFERENCES users(id) ON DELETE SET NULL,
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- H. OPPORTUNITIES
-- ============================================================================

CREATE TABLE opportunities (
    id                  UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    title               TEXT                NOT NULL,
    type                opportunity_type    NOT NULL,
    provider            TEXT                NOT NULL,
    description         TEXT                NOT NULL,
    eligibility         JSONB               NOT NULL,
    target_domains      JSONB,
    target_life_stages  JSONB,
    amount              TEXT,
    currency            VARCHAR(8)          DEFAULT 'KES',
    deadline            VARCHAR(64),
    application_url     TEXT,
    contact_email       TEXT,
    contact_phone       TEXT,
    county              VARCHAR(100),
    jurisdiction        VARCHAR(8)          DEFAULT 'KE',
    is_active           BOOLEAN             NOT NULL DEFAULT TRUE,
    last_verified_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    source_name         TEXT,
    source_url          TEXT,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- I. EMERGENCY CONTACTS
-- ============================================================================

CREATE TABLE emergency_contacts (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        TEXT        NOT NULL,
    category    VARCHAR(64) NOT NULL,
    phone       TEXT        NOT NULL,
    alt_phone   TEXT,
    description TEXT,
    county      VARCHAR(100),
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- J. TAXONOMY & NAVIGATION
-- ============================================================================

CREATE TABLE taxonomy_categories (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug            VARCHAR(128) NOT NULL UNIQUE,
    parent_slug     VARCHAR(128),
    jurisdiction    VARCHAR(8)  NOT NULL DEFAULT 'KE',
    label           TEXT        NOT NULL,
    description     TEXT,
    icon            VARCHAR(64) NOT NULL DEFAULT 'compass',
    color_token     VARCHAR(64) NOT NULL DEFAULT 'blue',
    sort_order      INTEGER     NOT NULL DEFAULT 0,
    is_pinned       BOOLEAN     NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
    example_query   TEXT,
    journey_domain  VARCHAR(64),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE taxonomy_user_pins (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_slug   VARCHAR(128) NOT NULL,
    pinned_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE taxonomy_user_recents (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_slug   VARCHAR(128) NOT NULL,
    accessed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- K. INSTITUTIONS & SERVICE CATALOGUE
-- ============================================================================

-- (ckm_organisations covers institutions; institution_county_offices covers offices)
-- institution_responses is defined in Section F above.


-- ============================================================================
-- L. FOUNDER ROADMAP WORKSPACE
-- ============================================================================

CREATE TABLE founder_workspaces (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slug        VARCHAR(128) NOT NULL UNIQUE,
    title       VARCHAR(255) NOT NULL,
    subtitle    VARCHAR(512),
    template_id VARCHAR(64) NOT NULL DEFAULT 'haki-navigator-v1',
    is_archived BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE workspace_members (
    id              UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id    UUID                    NOT NULL REFERENCES founder_workspaces(id) ON DELETE CASCADE,
    user_id         UUID                    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role            workspace_member_role   NOT NULL DEFAULT 'collaborator',
    invited_by      UUID                    REFERENCES users(id) ON DELETE SET NULL,
    accepted_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

CREATE TABLE roadmap_stages (
    id                          UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id                UUID            NOT NULL REFERENCES founder_workspaces(id) ON DELETE CASCADE,
    stage_number                INTEGER         NOT NULL,
    title                       VARCHAR(255)    NOT NULL,
    description                 TEXT            NOT NULL,
    objective                   TEXT,
    estimated_timeline_label    VARCHAR(128)    DEFAULT 'Planning estimate: to verify',
    cost_status_label           VARCHAR(128)    DEFAULT 'KSh — to verify',
    status                      roadmap_status  NOT NULL DEFAULT 'not_started',
    unlocked_at                 TIMESTAMPTZ,
    completed_at                TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE roadmap_tasks (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    stage_id        UUID            NOT NULL REFERENCES roadmap_stages(id) ON DELETE CASCADE,
    workspace_id    UUID            NOT NULL REFERENCES founder_workspaces(id) ON DELETE CASCADE,
    task_order      INTEGER         NOT NULL DEFAULT 0,
    title           VARCHAR(255)    NOT NULL,
    description     TEXT,
    evidence_prompt TEXT,
    is_required     BOOLEAN         NOT NULL DEFAULT TRUE,
    status          roadmap_status  NOT NULL DEFAULT 'not_started',
    completed_at    TIMESTAMPTZ,
    completed_by    UUID            REFERENCES users(id) ON DELETE SET NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE task_evidence (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id         UUID            NOT NULL REFERENCES roadmap_tasks(id) ON DELETE CASCADE,
    workspace_id    UUID            NOT NULL REFERENCES founder_workspaces(id) ON DELETE CASCADE,
    uploaded_by     UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    evidence_type   evidence_type   NOT NULL DEFAULT 'note',
    title           VARCHAR(255)    NOT NULL,
    content         TEXT,
    storage_key     VARCHAR(512),
    mime_type       VARCHAR(128),
    is_confidential BOOLEAN         NOT NULL DEFAULT TRUE,
    is_superseded   BOOLEAN         NOT NULL DEFAULT FALSE,
    superseded_by   UUID            REFERENCES task_evidence(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE stage_gates (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id        UUID        NOT NULL REFERENCES founder_workspaces(id) ON DELETE CASCADE,
    from_stage_number   INTEGER     NOT NULL,
    to_stage_number     INTEGER     NOT NULL,
    gate_type           gate_type   NOT NULL DEFAULT 'all_required_tasks',
    is_satisfied        BOOLEAN     NOT NULL DEFAULT FALSE,
    satisfied_at        TIMESTAMPTZ,
    satisfied_by        UUID        REFERENCES users(id) ON DELETE SET NULL,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE workspace_audit_events (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id    UUID        NOT NULL REFERENCES founder_workspaces(id) ON DELETE CASCADE,
    actor_id        UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type      VARCHAR(64) NOT NULL,
    entity_type     VARCHAR(64),
    entity_id       UUID,
    metadata        JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- M. BUSINESSES & PARTNERS
-- ============================================================================

CREATE TABLE business_profiles (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(255)    NOT NULL UNIQUE,
    owner_id            UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    business_name       VARCHAR(255)    NOT NULL,
    business_type       VARCHAR(128),
    description         TEXT,
    county              VARCHAR(100),
    phone               TEXT,
    email               TEXT,
    website             TEXT,
    logo_url            TEXT,
    status              business_status NOT NULL DEFAULT 'pending_verification',
    is_verified         BOOLEAN         NOT NULL DEFAULT FALSE,
    verified_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ     DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     DEFAULT NOW()
);

CREATE TABLE business_service_offerings (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id     UUID        NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE,
    service_name    VARCHAR(255) NOT NULL,
    description     TEXT,
    price_label     VARCHAR(128),
    is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE business_claims (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id     UUID        NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE,
    claimed_by      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    evidence_url    TEXT,
    status          VARCHAR(64) NOT NULL DEFAULT 'pending',
    reviewed_by     UUID        REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE business_feedback (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id     UUID        NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE,
    user_id         UUID        REFERENCES users(id) ON DELETE SET NULL,
    rating          SMALLINT    CHECK (rating BETWEEN 1 AND 5),
    comment         TEXT,
    is_verified     BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE business_moderation_events (
    id              UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id     UUID                        NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE,
    moderator_id    UUID                        REFERENCES users(id) ON DELETE SET NULL,
    action          business_moderation_action  NOT NULL,
    reason          TEXT,
    created_at      TIMESTAMPTZ                 DEFAULT NOW()
);

CREATE TABLE business_responses (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id     UUID        NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE,
    feedback_id     UUID        REFERENCES business_feedback(id) ON DELETE SET NULL,
    response_text   TEXT        NOT NULL,
    responded_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE service_partners (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    name                VARCHAR(255)    NOT NULL,
    slug                VARCHAR(255)    NOT NULL UNIQUE,
    partner_type        partner_type    NOT NULL DEFAULT 'other',
    description         TEXT,
    website_url         VARCHAR(512),
    logo_url            VARCHAR(512),
    is_verified         BOOLEAN         NOT NULL DEFAULT FALSE,
    verification_date   TIMESTAMPTZ,
    created_at          TIMESTAMPTZ     DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     DEFAULT NOW()
);


-- ============================================================================
-- N. CONSULTATIONS & PARTICIPATION
-- ============================================================================

CREATE TABLE consultations (
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug                VARCHAR(255)            NOT NULL UNIQUE,
    title               VARCHAR(512)            NOT NULL,
    description         TEXT,
    jurisdiction_code   VARCHAR(16)             NOT NULL DEFAULT 'KE',
    county              VARCHAR(100),
    status              consultation_status     NOT NULL DEFAULT 'draft',
    opens_at            TIMESTAMPTZ,
    closes_at           TIMESTAMPTZ,
    published_by        UUID                    REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ             DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             DEFAULT NOW()
);

CREATE TABLE consultation_questions (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultation_id     UUID            NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    question_order      INTEGER         NOT NULL DEFAULT 0,
    question_text       TEXT            NOT NULL,
    question_type       question_type   NOT NULL DEFAULT 'text',
    choices             JSONB,
    is_required         BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ     DEFAULT NOW()
);

CREATE TABLE response_answers (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    response_id         UUID        NOT NULL,
    question_id         UUID        NOT NULL REFERENCES consultation_questions(id) ON DELETE CASCADE,
    answer_text         TEXT,
    answer_choices_json JSONB
);

CREATE TABLE response_receipts (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    response_id     UUID        NOT NULL UNIQUE,
    receipt_code    VARCHAR(64) NOT NULL UNIQUE,
    issued_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE offline_response_records (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultation_id UUID        NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    user_id         UUID        REFERENCES users(id) ON DELETE SET NULL,
    answers_json    JSONB       NOT NULL,
    submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    synced_at       TIMESTAMPTZ
);

CREATE TABLE consultation_audit_events (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultation_id     UUID        NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    actor_id            UUID        REFERENCES users(id) ON DELETE SET NULL,
    event_type          VARCHAR(64) NOT NULL,
    metadata            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- O. RESOURCES & KNOWLEDGE LIBRARY
-- ============================================================================

CREATE TABLE resource_categories (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug        VARCHAR(128) NOT NULL UNIQUE,
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    parent_id   UUID        REFERENCES resource_categories(id) ON DELETE SET NULL,
    sort_order  INTEGER     NOT NULL DEFAULT 0,
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE resources (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id     UUID            NOT NULL REFERENCES resource_categories(id) ON DELETE CASCADE,
    title           VARCHAR(512)    NOT NULL,
    slug            VARCHAR(512)    NOT NULL UNIQUE,
    description     TEXT,
    resource_type   resource_type   NOT NULL DEFAULT 'guide',
    content         TEXT,
    file_url        VARCHAR(512),
    file_size       INTEGER,
    file_format     VARCHAR(10),
    is_featured     BOOLEAN         NOT NULL DEFAULT FALSE,
    view_count      INTEGER         NOT NULL DEFAULT 0,
    download_count  INTEGER         NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);

CREATE TABLE resource_tags (
    id      UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    name    VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE resources_to_tags (
    resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES resource_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (resource_id, tag_id)
);


-- ============================================================================
-- P. ACCESSIBILITY & INCLUSION
-- ============================================================================

CREATE TABLE accessibility_reports (
    id              UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    reported_by     UUID                        REFERENCES users(id) ON DELETE SET NULL,
    entity_type     VARCHAR(64),
    entity_id       UUID,
    issue_type      accessibility_issue_type    NOT NULL,
    severity        accessibility_severity      NOT NULL DEFAULT 'medium',
    description     TEXT                        NOT NULL,
    status          accessibility_status        NOT NULL DEFAULT 'open',
    resolved_by     UUID                        REFERENCES users(id) ON DELETE SET NULL,
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ                 NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ                 NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- Q. FEEDBACK, CORRECTIONS & SUPPORT
-- ============================================================================

CREATE TABLE feedback (
    id          UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID            REFERENCES users(id) ON DELETE SET NULL,
    journey_id  UUID            REFERENCES active_journeys(id) ON DELETE SET NULL,
    node_id     UUID            REFERENCES journey_nodes(id) ON DELETE SET NULL,
    type        feedback_type   NOT NULL,
    message     TEXT            NOT NULL,
    status      feedback_status NOT NULL DEFAULT 'open',
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE support_tickets (
    id          UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject     VARCHAR(255)    NOT NULL,
    category    ticket_category NOT NULL DEFAULT 'other',
    priority    ticket_priority NOT NULL DEFAULT 'medium',
    status      ticket_status   NOT NULL DEFAULT 'open',
    created_at  TIMESTAMPTZ     DEFAULT NOW(),
    updated_at  TIMESTAMPTZ     DEFAULT NOW()
);

CREATE TABLE ticket_messages (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id       UUID        NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    sender_id       UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message         TEXT        NOT NULL,
    is_admin_message BOOLEAN    NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);


-- ============================================================================
-- R. OPERATIONAL INTELLIGENCE (OPS)
-- ============================================================================

CREATE TABLE ops_analytics_snapshots (
    id                  UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type         VARCHAR(64)                 NOT NULL,
    entity_id           UUID,
    jurisdiction_code   VARCHAR(16)                 NOT NULL DEFAULT 'KE',
    snapshot_type       VARCHAR(64)                 NOT NULL,
    period_label        VARCHAR(64),
    data                JSONB                       NOT NULL,
    confidence_score    SMALLINT                    DEFAULT 50 CHECK (confidence_score BETWEEN 0 AND 100),
    signal_source       ops_signal_source           NOT NULL,
    verification_level  ops_verification_level      NOT NULL DEFAULT 'unverified',
    reliability         ops_statistical_reliability NOT NULL DEFAULT 'insufficient_data',
    sample_size         INTEGER                     DEFAULT 0,
    freshness_minutes   INTEGER                     DEFAULT 0,
    created_at          TIMESTAMPTZ                 NOT NULL DEFAULT NOW()
);

CREATE TABLE ops_change_intelligence (
    id                  UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type         VARCHAR(64)                 NOT NULL,
    entity_id           UUID                        NOT NULL,
    change_type         VARCHAR(64)                 NOT NULL,
    signal_source       ops_signal_source           NOT NULL,
    description         TEXT                        NOT NULL,
    confidence_score    SMALLINT                    DEFAULT 50 CHECK (confidence_score BETWEEN 0 AND 100),
    verification_level  ops_verification_level      NOT NULL DEFAULT 'unverified',
    is_confirmed        BOOLEAN                     NOT NULL DEFAULT FALSE,
    confirmed_at        TIMESTAMPTZ,
    confirmed_by        UUID                        REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ                 NOT NULL DEFAULT NOW()
);

CREATE TABLE ops_ai_model_performance (
    id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id            VARCHAR(128) NOT NULL,
    task_type           VARCHAR(64) NOT NULL,
    accuracy_score      NUMERIC(5,2),
    precision_score     NUMERIC(5,2),
    recall_score        NUMERIC(5,2),
    f1_score            NUMERIC(5,2),
    sample_size         INTEGER     NOT NULL DEFAULT 0,
    evaluated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes               TEXT
);

CREATE TABLE ops_ai_learning_events (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id        VARCHAR(128) NOT NULL,
    event_type      VARCHAR(64) NOT NULL,
    input_hash      VARCHAR(128),
    outcome         VARCHAR(64),
    confidence      NUMERIC(5,2),
    feedback_signal VARCHAR(64),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- S. PLATFORM CONTROL PLANE (PCP)
-- ============================================================================

CREATE TABLE pcp_feature_flags (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    key             VARCHAR(128)    NOT NULL UNIQUE,
    display_name    VARCHAR(255)    NOT NULL,
    description     TEXT,
    enabled         BOOLEAN         NOT NULL DEFAULT FALSE,
    rollout_mode    pcp_rollout_mode NOT NULL DEFAULT 'global',
    rollout_pct     SMALLINT        NOT NULL DEFAULT 0 CHECK (rollout_pct BETWEEN 0 AND 100),
    target_audience JSONB,
    jurisdiction_code VARCHAR(16),
    county          VARCHAR(100),
    platform        pcp_platform    DEFAULT 'all',
    min_app_version VARCHAR(32),
    max_app_version VARCHAR(32),
    environment     pcp_environment NOT NULL DEFAULT 'production',
    effective_date  TIMESTAMPTZ,
    expiry_date     TIMESTAMPTZ,
    dependencies    JSONB,
    owner           VARCHAR(128),
    tags            JSONB,
    metadata        JSONB,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE TABLE pcp_remote_config (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    key             VARCHAR(128) NOT NULL UNIQUE,
    value           JSONB       NOT NULL,
    description     TEXT,
    environment     pcp_environment NOT NULL DEFAULT 'production',
    jurisdiction_code VARCHAR(16),
    updated_by      UUID        REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pcp_announcements (
    id                  UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    title               VARCHAR(512)                NOT NULL,
    body                TEXT                        NOT NULL,
    announcement_type   pcp_announcement_type       NOT NULL DEFAULT 'general',
    severity            pcp_announcement_severity   NOT NULL DEFAULT 'info',
    target_audience     JSONB,
    jurisdiction_code   VARCHAR(16),
    county              VARCHAR(100),
    starts_at           TIMESTAMPTZ,
    ends_at             TIMESTAMPTZ,
    is_active           BOOLEAN                     NOT NULL DEFAULT TRUE,
    created_by          UUID                        REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ                 NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ                 NOT NULL DEFAULT NOW()
);

CREATE TABLE pcp_experiments (
    id              UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    key             VARCHAR(128)            NOT NULL UNIQUE,
    display_name    VARCHAR(255)            NOT NULL,
    description     TEXT,
    status          pcp_experiment_status   NOT NULL DEFAULT 'draft',
    variants        JSONB                   NOT NULL,
    traffic_split   JSONB                   NOT NULL,
    started_at      TIMESTAMPTZ,
    ended_at        TIMESTAMPTZ,
    created_by      UUID                    REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

CREATE TABLE pcp_kill_switches (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    key             VARCHAR(128) NOT NULL UNIQUE,
    display_name    VARCHAR(255) NOT NULL,
    is_active       BOOLEAN     NOT NULL DEFAULT FALSE,
    reason          TEXT,
    activated_by    UUID        REFERENCES users(id) ON DELETE SET NULL,
    activated_at    TIMESTAMPTZ,
    deactivated_at  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- T. CONVERSATIONS & AI LAYER
-- ============================================================================

CREATE TABLE conversation_messages (
    id              UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID                REFERENCES users(id) ON DELETE SET NULL,
    session_id      VARCHAR(64)         NOT NULL,
    role            conversation_role   NOT NULL,
    content         TEXT                NOT NULL,
    turn_type       VARCHAR(32),
    grounding_ref   TEXT,
    journey_id      UUID                REFERENCES active_journeys(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- U. OFFLINE & SYNC
-- ============================================================================

CREATE TABLE offline_sync_log (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID        REFERENCES users(id) ON DELETE SET NULL,
    device_id       VARCHAR(128),
    pack_id         UUID        REFERENCES ckm_offline_packs(id) ON DELETE SET NULL,
    sync_type       VARCHAR(64) NOT NULL,
    status          VARCHAR(64) NOT NULL DEFAULT 'pending',
    records_synced  INTEGER     DEFAULT 0,
    error_log       JSONB,
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);


-- ============================================================================
-- V. INDEXES
-- ============================================================================

-- Users
CREATE INDEX idx_users_open_id         ON users(open_id);
CREATE INDEX idx_users_email           ON users(email);
CREATE INDEX idx_users_role            ON users(role);
CREATE INDEX idx_users_county          ON users(county);

-- Household
CREATE INDEX idx_household_owner       ON household_members(owner_id);

-- Delegations
CREATE INDEX idx_delegations_delegator ON delegations(delegator_id);
CREATE INDEX idx_delegations_delegate  ON delegations(delegate_id);

-- Journey Templates
CREATE INDEX idx_jt_slug               ON journey_templates(slug);
CREATE INDEX idx_jt_domain             ON journey_templates(domain);
CREATE INDEX idx_jt_jurisdiction       ON journey_templates(jurisdiction);
CREATE INDEX idx_jt_is_active          ON journey_templates(is_active);

-- Journey Nodes
CREATE INDEX idx_jn_template           ON journey_nodes(template_id);
CREATE INDEX idx_jn_step               ON journey_nodes(template_id, step_number);

-- Active Journeys
CREATE INDEX idx_aj_user               ON active_journeys(user_id);
CREATE INDEX idx_aj_template           ON active_journeys(template_id);
CREATE INDEX idx_aj_resume_code        ON active_journeys(resume_code);
CREATE INDEX idx_aj_state              ON active_journeys(state);
CREATE INDEX idx_aj_is_active          ON active_journeys(is_active);

-- Action Completions
CREATE INDEX idx_ac_journey            ON action_completions(journey_id);
CREATE INDEX idx_ac_user               ON action_completions(user_id);
CREATE INDEX idx_ac_node               ON action_completions(node_id);

-- CKM Organisations
CREATE INDEX idx_ckm_org_slug          ON ckm_organisations(slug);
CREATE INDEX idx_ckm_org_jurisdiction  ON ckm_organisations(jurisdiction_code);
CREATE INDEX idx_ckm_org_type          ON ckm_organisations(org_type);
CREATE INDEX idx_ckm_org_status        ON ckm_organisations(status);

-- CKM Locations
CREATE INDEX idx_ckm_loc_slug          ON ckm_locations(slug);
CREATE INDEX idx_ckm_loc_org           ON ckm_locations(organisation_id);
CREATE INDEX idx_ckm_loc_county        ON ckm_locations(county);
CREATE INDEX idx_ckm_loc_geo           ON ckm_locations USING GIST(coordinates);

-- CKM Workflows
CREATE INDEX idx_ckm_wf_slug           ON ckm_workflows(slug);
CREATE INDEX idx_ckm_wf_jurisdiction   ON ckm_workflows(jurisdiction_code);
CREATE INDEX idx_ckm_wf_domain         ON ckm_workflows(domain);

-- CKM Knowledge Articles
CREATE INDEX idx_ckm_ka_slug           ON ckm_knowledge_articles(slug);
CREATE INDEX idx_ckm_ka_jurisdiction   ON ckm_knowledge_articles(jurisdiction_code);
CREATE INDEX idx_ckm_ka_vstatus        ON ckm_knowledge_articles(verification_status);

-- CKM Cases
CREATE INDEX idx_ckm_case_user         ON ckm_cases(user_id);
CREATE INDEX idx_ckm_case_status       ON ckm_cases(status);

-- CKM Notifications
CREATE INDEX idx_ckm_notif_user        ON ckm_notifications(user_id);
CREATE INDEX idx_ckm_notif_is_read     ON ckm_notifications(is_read);

-- CKM Analytics
CREATE INDEX idx_ckm_analytics_event   ON ckm_analytics_records(event_type);
CREATE INDEX idx_ckm_analytics_entity  ON ckm_analytics_records(entity_type, entity_id);
CREATE INDEX idx_ckm_analytics_created ON ckm_analytics_records(created_at DESC);

-- Notices
CREATE INDEX idx_notices_slug          ON notices(slug);
CREATE INDEX idx_notices_published     ON notices(is_published, published_at DESC);
CREATE INDEX idx_notices_category      ON notices(category);
CREATE INDEX idx_notices_deadline      ON notices(deadline_date);

-- Opportunities
CREATE INDEX idx_opp_type              ON opportunities(type);
CREATE INDEX idx_opp_county            ON opportunities(county);
CREATE INDEX idx_opp_is_active         ON opportunities(is_active);
CREATE INDEX idx_opp_deadline          ON opportunities(deadline);

-- Taxonomy
CREATE INDEX idx_tax_cat_slug          ON taxonomy_categories(slug);
CREATE INDEX idx_tax_cat_parent        ON taxonomy_categories(parent_slug);
CREATE INDEX idx_tax_cat_jurisdiction  ON taxonomy_categories(jurisdiction);
CREATE INDEX idx_tax_pins_user         ON taxonomy_user_pins(user_id);
CREATE INDEX idx_tax_recents_user      ON taxonomy_user_recents(user_id, accessed_at DESC);

-- Founder Workspace
CREATE INDEX idx_fw_owner              ON founder_workspaces(owner_id);
CREATE INDEX idx_fw_slug               ON founder_workspaces(slug);
CREATE INDEX idx_wm_workspace          ON workspace_members(workspace_id);
CREATE INDEX idx_wm_user               ON workspace_members(user_id);
CREATE INDEX idx_rs_workspace          ON roadmap_stages(workspace_id);
CREATE INDEX idx_rt_stage              ON roadmap_tasks(stage_id);
CREATE INDEX idx_rt_workspace          ON roadmap_tasks(workspace_id);

-- Businesses
CREATE INDEX idx_bp_slug               ON business_profiles(slug);
CREATE INDEX idx_bp_owner              ON business_profiles(owner_id);
CREATE INDEX idx_bp_county             ON business_profiles(county);
CREATE INDEX idx_bp_status             ON business_profiles(status);

-- Consultations
CREATE INDEX idx_cons_slug             ON consultations(slug);
CREATE INDEX idx_cons_status           ON consultations(status);
CREATE INDEX idx_cons_jurisdiction     ON consultations(jurisdiction_code);

-- Conversations
CREATE INDEX idx_conv_session          ON conversation_messages(session_id);
CREATE INDEX idx_conv_user             ON conversation_messages(user_id);
CREATE INDEX idx_conv_journey          ON conversation_messages(journey_id);
CREATE INDEX idx_conv_created          ON conversation_messages(created_at DESC);

-- Feedback
CREATE INDEX idx_feedback_user         ON feedback(user_id);
CREATE INDEX idx_feedback_status       ON feedback(status);

-- Support Tickets
CREATE INDEX idx_ticket_user           ON support_tickets(user_id);
CREATE INDEX idx_ticket_status         ON support_tickets(status);

-- GOV
CREATE INDEX idx_gov_versions_entity   ON gov_versions(entity_type, entity_id);
CREATE INDEX idx_gov_cf_entity         ON gov_change_flags(entity_type, entity_id);
CREATE INDEX idx_gov_et_entity         ON gov_editorial_tasks(entity_type, entity_id);
CREATE INDEX idx_gov_et_status         ON gov_editorial_tasks(status);
CREATE INDEX idx_gov_ke_from           ON gov_knowledge_edges(from_type, from_id);
CREATE INDEX idx_gov_ke_to             ON gov_knowledge_edges(to_type, to_id);
CREATE INDEX idx_gov_qs_entity         ON gov_quality_scores(entity_type, entity_id);
CREATE INDEX idx_gov_audit_actor       ON gov_audit_trail(actor_id);
CREATE INDEX idx_gov_audit_entity      ON gov_audit_trail(entity_type, entity_id);
CREATE INDEX idx_gov_audit_created     ON gov_audit_trail(created_at DESC);

-- OPS
CREATE INDEX idx_ops_snap_entity       ON ops_analytics_snapshots(entity_type, entity_id);
CREATE INDEX idx_ops_snap_created      ON ops_analytics_snapshots(created_at DESC);
CREATE INDEX idx_ops_ci_entity         ON ops_change_intelligence(entity_type, entity_id);

-- PCP
CREATE INDEX idx_pcp_ff_key            ON pcp_feature_flags(key);
CREATE INDEX idx_pcp_ff_env            ON pcp_feature_flags(environment);
CREATE INDEX idx_pcp_rc_key            ON pcp_remote_config(key);
CREATE INDEX idx_pcp_ann_active        ON pcp_announcements(is_active, starts_at, ends_at);

-- Full-text search (pg_trgm)
CREATE INDEX idx_jt_title_trgm         ON journey_templates USING GIN(title gin_trgm_ops);
CREATE INDEX idx_ckm_org_name_trgm     ON ckm_organisations USING GIN(name gin_trgm_ops);
CREATE INDEX idx_ckm_ka_title_trgm     ON ckm_knowledge_articles USING GIN(title gin_trgm_ops);
CREATE INDEX idx_notices_title_trgm    ON notices USING GIN(title gin_trgm_ops);
CREATE INDEX idx_opp_title_trgm        ON opportunities USING GIN(title gin_trgm_ops);


-- ============================================================================
-- W. TRIGGERS (auto-updated_at on all mutable tables)
-- ============================================================================

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_inclusion_profiles_updated_at
    BEFORE UPDATE ON inclusion_profiles FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_inclusive_content_updated_at
    BEFORE UPDATE ON inclusive_content_variants FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_journey_templates_updated_at
    BEFORE UPDATE ON journey_templates FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_journey_nodes_updated_at
    BEFORE UPDATE ON journey_nodes FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_active_journeys_updated_at
    BEFORE UPDATE ON active_journeys FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_jurisdictions_updated_at
    BEFORE UPDATE ON ckm_jurisdictions FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_organisations_updated_at
    BEFORE UPDATE ON ckm_organisations FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_locations_updated_at
    BEFORE UPDATE ON ckm_locations FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_contacts_updated_at
    BEFORE UPDATE ON ckm_contacts FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_laws_updated_at
    BEFORE UPDATE ON ckm_laws FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_workflows_updated_at
    BEFORE UPDATE ON ckm_workflows FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_workflow_steps_updated_at
    BEFORE UPDATE ON ckm_workflow_steps FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_services_updated_at
    BEFORE UPDATE ON ckm_services FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_life_events_updated_at
    BEFORE UPDATE ON ckm_life_events FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_knowledge_articles_updated_at
    BEFORE UPDATE ON ckm_knowledge_articles FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_offline_packs_updated_at
    BEFORE UPDATE ON ckm_offline_packs FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_administrative_areas_updated_at
    BEFORE UPDATE ON ckm_administrative_areas FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_cases_updated_at
    BEFORE UPDATE ON ckm_cases FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_complaints_updated_at
    BEFORE UPDATE ON ckm_complaints FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_ckm_appeals_updated_at
    BEFORE UPDATE ON ckm_appeals FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_gov_sources_updated_at
    BEFORE UPDATE ON gov_sources FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_gov_editorial_tasks_updated_at
    BEFORE UPDATE ON gov_editorial_tasks FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_gov_verification_metadata_updated_at
    BEFORE UPDATE ON gov_verification_metadata FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_correction_requests_updated_at
    BEFORE UPDATE ON correction_requests FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_verification_requests_updated_at
    BEFORE UPDATE ON verification_requests FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_service_catalogue_updated_at
    BEFORE UPDATE ON service_catalogue FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_institution_county_offices_updated_at
    BEFORE UPDATE ON institution_county_offices FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_notices_updated_at
    BEFORE UPDATE ON notices FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_opportunities_updated_at
    BEFORE UPDATE ON opportunities FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_taxonomy_categories_updated_at
    BEFORE UPDATE ON taxonomy_categories FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_founder_workspaces_updated_at
    BEFORE UPDATE ON founder_workspaces FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_roadmap_stages_updated_at
    BEFORE UPDATE ON roadmap_stages FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_roadmap_tasks_updated_at
    BEFORE UPDATE ON roadmap_tasks FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_business_profiles_updated_at
    BEFORE UPDATE ON business_profiles FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_service_partners_updated_at
    BEFORE UPDATE ON service_partners FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_consultations_updated_at
    BEFORE UPDATE ON consultations FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_resources_updated_at
    BEFORE UPDATE ON resources FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_accessibility_reports_updated_at
    BEFORE UPDATE ON accessibility_reports FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_support_tickets_updated_at
    BEFORE UPDATE ON support_tickets FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_pcp_feature_flags_updated_at
    BEFORE UPDATE ON pcp_feature_flags FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_pcp_remote_config_updated_at
    BEFORE UPDATE ON pcp_remote_config FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_pcp_announcements_updated_at
    BEFORE UPDATE ON pcp_announcements FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();

CREATE TRIGGER trg_pcp_experiments_updated_at
    BEFORE UPDATE ON pcp_experiments FOR EACH ROW EXECUTE PROCEDURE fn_set_updated_at();


-- ============================================================================
-- X. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all user-data tables
ALTER TABLE users                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE household_members       ENABLE ROW LEVEL SECURITY;
ALTER TABLE delegations             ENABLE ROW LEVEL SECURITY;
ALTER TABLE inclusion_profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_journeys         ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_completions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm_cases               ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm_complaints          ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm_appeals             ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm_notifications       ENABLE ROW LEVEL SECURITY;
ALTER TABLE founder_workspaces      ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members       ENABLE ROW LEVEL SECURITY;
ALTER TABLE roadmap_tasks           ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_evidence           ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets         ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_messages         ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy_user_pins      ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy_user_recents   ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_messages   ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback                ENABLE ROW LEVEL SECURITY;

-- Users: self-access only
CREATE POLICY "users_self_select"   ON users FOR SELECT  USING (auth.uid()::text = open_id);
CREATE POLICY "users_self_update"   ON users FOR UPDATE  USING (auth.uid()::text = open_id);

-- Household Members: owner only
CREATE POLICY "hm_owner_all"        ON household_members FOR ALL USING (
    owner_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- Delegations: delegator or delegate
CREATE POLICY "del_parties_select"  ON delegations FOR SELECT USING (
    delegator_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
    OR delegate_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- Inclusion Profiles: self only
CREATE POLICY "ip_self_all"         ON inclusion_profiles FOR ALL USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- Active Journeys: owner only
CREATE POLICY "aj_owner_select"     ON active_journeys FOR SELECT USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);
CREATE POLICY "aj_owner_insert"     ON active_journeys FOR INSERT WITH CHECK (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);
CREATE POLICY "aj_owner_update"     ON active_journeys FOR UPDATE USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- CKM Cases: owner only
CREATE POLICY "ckm_case_owner_all"  ON ckm_cases FOR ALL USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- CKM Complaints: owner only
CREATE POLICY "ckm_comp_owner_all"  ON ckm_complaints FOR ALL USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- CKM Notifications: recipient only
CREATE POLICY "ckm_notif_owner_all" ON ckm_notifications FOR ALL USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- Founder Workspaces: owner or member
CREATE POLICY "fw_member_select"    ON founder_workspaces FOR SELECT USING (
    owner_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
    OR id IN (
        SELECT workspace_id FROM workspace_members wm
        JOIN users u ON u.id = wm.user_id
        WHERE u.open_id = auth.uid()::text
    )
);
CREATE POLICY "fw_owner_mutate"     ON founder_workspaces FOR ALL USING (
    owner_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- Support Tickets: owner only
CREATE POLICY "ticket_owner_all"    ON support_tickets FOR ALL USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
);

-- Conversation Messages: session owner only
CREATE POLICY "conv_owner_select"   ON conversation_messages FOR SELECT USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
    OR user_id IS NULL -- anonymous sessions visible to themselves via session_id (handled at app layer)
);

-- Feedback: owner only
CREATE POLICY "feedback_owner_all"  ON feedback FOR ALL USING (
    user_id IN (SELECT id FROM users WHERE open_id = auth.uid()::text)
    OR user_id IS NULL
);

-- Admin bypass policy (service role bypasses all RLS)
-- Note: In Supabase, the service_role key bypasses RLS automatically.
-- No explicit policy needed; the above policies apply to authenticated and anon roles only.

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
