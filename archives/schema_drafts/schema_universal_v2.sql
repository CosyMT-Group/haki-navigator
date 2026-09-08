-- ============================================================================
-- HAKI NAVIGATOR: UNIVERSAL HUMAN NAVIGATION INFRASTRUCTURE
-- ============================================================================
-- Designed for 50-year stability. Covers all 20 civilisational domains.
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
-- B. UNIVERSAL TAXONOMY (The 20 Domains)
-- ============================================================================
CREATE TABLE tax_domains (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code        VARCHAR(10) NOT NULL UNIQUE, -- e.g., 'D01', 'D20'
    name        VARCHAR(255) NOT NULL,       -- e.g., 'Human Civilization'
    description TEXT,
    icon        VARCHAR(128),
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE tax_categories (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain_id   UUID NOT NULL REFERENCES tax_domains(id) ON DELETE CASCADE,
    parent_id   UUID REFERENCES tax_categories(id) ON DELETE CASCADE,
    slug        VARCHAR(255) NOT NULL UNIQUE,
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- C. CORE IDENTITY (Humans)
-- ============================================================================
CREATE TABLE core_humans (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_provider_id    VARCHAR(255) UNIQUE,
    full_name           VARCHAR(255) NOT NULL,
    date_of_birth       DATE,
    gender              VARCHAR(64),
    primary_language    VARCHAR(10) DEFAULT 'en',
    contact_email       VARCHAR(255),
    contact_phone       VARCHAR(64),
    is_verified         BOOLEAN DEFAULT FALSE,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE core_households (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(255) NOT NULL,
    head_id     UUID REFERENCES core_humans(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE core_household_members (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    household_id    UUID NOT NULL REFERENCES core_households(id) ON DELETE CASCADE,
    human_id        UUID NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    relationship    VARCHAR(128) NOT NULL,
    joined_at       TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(household_id, human_id)
);

-- ============================================================================
-- D. ORGANISATIONS (Providers)
-- ============================================================================
CREATE TABLE org_organisations (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id           UUID REFERENCES org_organisations(id) ON DELETE CASCADE,
    type                VARCHAR(128) NOT NULL, -- Government, NGO, Corporate, etc.
    jurisdiction_code   VARCHAR(10) DEFAULT 'KE',
    name                VARCHAR(512) NOT NULL,
    slug                VARCHAR(512) NOT NULL UNIQUE,
    description         TEXT,
    website_url         TEXT,
    is_verified         BOOLEAN DEFAULT FALSE,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE org_locations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    name            VARCHAR(255) NOT NULL,
    type            VARCHAR(128), -- HQ, Branch, Clinic, Court
    address_text    TEXT,
    coordinates     GEOMETRY(Point, 4326),
    operating_hours JSONB,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- E. UNIVERSAL SERVICE MODEL
-- ============================================================================
CREATE TABLE srv_services (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    category_id         UUID NOT NULL REFERENCES tax_categories(id),
    name                VARCHAR(512) NOT NULL,
    slug                VARCHAR(512) NOT NULL UNIQUE,
    description         TEXT,
    eligibility_rules   JSONB,
    cost_structure      JSONB,
    estimated_duration  VARCHAR(128),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- F. JOURNEY ENGINE (Workflows)
-- ============================================================================
CREATE TABLE jrn_templates (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID REFERENCES srv_services(id) ON DELETE CASCADE,
    name            VARCHAR(255) NOT NULL,
    version         INTEGER NOT NULL DEFAULT 1,
    schema_payload  JSONB NOT NULL, -- Defines the state machine
    is_published    BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE jrn_active_journeys (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id     UUID NOT NULL REFERENCES jrn_templates(id),
    human_id        UUID NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    current_state   VARCHAR(128) NOT NULL,
    context_data    JSONB DEFAULT '{}',
    status          VARCHAR(64) DEFAULT 'IN_PROGRESS',
    started_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);

-- ============================================================================
-- G. ASSET REGISTRY (Property, Vehicles, IP, Digital Assets)
-- ============================================================================
CREATE TABLE asset_records (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id     UUID NOT NULL REFERENCES tax_categories(id),
    identifier      VARCHAR(255) NOT NULL, -- e.g., Title Deed No, License Plate
    name            VARCHAR(512),
    attributes      JSONB DEFAULT '{}', -- Domain-specific data (e.g., land size, engine capacity)
    status          VARCHAR(128) DEFAULT 'ACTIVE',
    registered_at   TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE asset_ownership (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_id        UUID NOT NULL REFERENCES asset_records(id) ON DELETE CASCADE,
    human_owner_id  UUID REFERENCES core_humans(id) ON DELETE CASCADE,
    org_owner_id    UUID REFERENCES org_organisations(id) ON DELETE CASCADE,
    ownership_type  VARCHAR(128) NOT NULL, -- Sole, Joint, Leasehold, Corporate
    share_percent   NUMERIC(5,2),
    acquired_at     TIMESTAMPTZ DEFAULT NOW(),
    relinquished_at TIMESTAMPTZ,
    CHECK (human_owner_id IS NOT NULL OR org_owner_id IS NOT NULL)
);

-- ============================================================================
-- H. KNOWLEDGE & LAW (Context for the 20 Domains)
-- ============================================================================
CREATE TABLE knw_laws (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_code   VARCHAR(10) DEFAULT 'KE',
    title               VARCHAR(512) NOT NULL,
    citation            VARCHAR(255) UNIQUE, -- e.g., 'Constitution of Kenya, 2010'
    enacted_date        DATE,
    full_text           TEXT,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE knw_articles (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id     UUID REFERENCES tax_categories(id),
    title           VARCHAR(512) NOT NULL,
    slug            VARCHAR(512) NOT NULL UNIQUE,
    content_html    TEXT NOT NULL,
    embedding       VECTOR(1536),
    is_published    BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- I. UNIVERSAL INTERACTIONS (Feedback, Disputes, Consultations)
-- ============================================================================
CREATE TABLE int_interactions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type            VARCHAR(128) NOT NULL, -- FEEDBACK, DISPUTE, EMERGENCY, CONSULTATION
    category_id     UUID REFERENCES tax_categories(id),
    human_id        UUID REFERENCES core_humans(id) ON DELETE SET NULL,
    target_org_id   UUID REFERENCES org_organisations(id) ON DELETE SET NULL,
    target_srv_id   UUID REFERENCES srv_services(id) ON DELETE SET NULL,
    payload         JSONB NOT NULL, -- The actual feedback text, dispute details, etc.
    status          VARCHAR(128) DEFAULT 'OPEN',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- J. AI & UDRE (Universal Decision & Routing Engine)
-- ============================================================================
CREATE TABLE sys_udre_queries (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID REFERENCES core_humans(id) ON DELETE SET NULL,
    raw_query       TEXT NOT NULL,
    inferred_intent VARCHAR(255),
    ai_context      JSONB DEFAULT '{}',
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- K. PROVENANCE & GOVERNANCE (PCP)
-- ============================================================================
CREATE TABLE sys_provenance_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    table_name      VARCHAR(128) NOT NULL,
    record_id       UUID NOT NULL,
    actor_id        UUID REFERENCES core_humans(id),
    action          VARCHAR(64) NOT NULL, -- INSERT, UPDATE, DELETE, VERIFY
    changes         JSONB,
    reason          TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- L. OFFLINE & SYNC
-- ============================================================================
CREATE TABLE sys_offline_sync_queue (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id            UUID REFERENCES core_humans(id) ON DELETE CASCADE,
    operation_type      VARCHAR(128) NOT NULL,
    payload             JSONB NOT NULL,
    vector_clock        JSONB,
    status              VARCHAR(64) DEFAULT 'PENDING',
    retry_count         INTEGER DEFAULT 0,
    error_message       TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    processed_at        TIMESTAMPTZ
);

-- ============================================================================
-- M. INDEXES
-- ============================================================================
CREATE INDEX idx_tax_categories_domain ON tax_categories(domain_id);
CREATE INDEX idx_core_humans_auth ON core_humans(auth_provider_id);
CREATE INDEX idx_org_organisations_type ON org_organisations(type);
CREATE INDEX idx_srv_services_category ON srv_services(category_id);
CREATE INDEX idx_jrn_active_journeys_human ON jrn_active_journeys(human_id);
CREATE INDEX idx_asset_records_category ON asset_records(category_id);
CREATE INDEX idx_asset_ownership_human ON asset_ownership(human_owner_id);
CREATE INDEX idx_asset_ownership_org ON asset_ownership(org_owner_id);
CREATE INDEX idx_int_interactions_human ON int_interactions(human_id);
CREATE INDEX idx_sys_provenance_logs_record ON sys_provenance_logs(record_id);

-- GIN Indexes for JSONB
CREATE INDEX idx_jrn_active_journeys_context ON jrn_active_journeys USING GIN (context_data);
CREATE INDEX idx_asset_records_attributes ON asset_records USING GIN (attributes);
CREATE INDEX idx_int_interactions_payload ON int_interactions USING GIN (payload);

-- pg_trgm Indexes for text search
CREATE INDEX idx_org_organisations_name_trgm ON org_organisations USING GIN (name gin_trgm_ops);
CREATE INDEX idx_srv_services_name_trgm ON srv_services USING GIN (name gin_trgm_ops);

-- ============================================================================
-- N. TRIGGERS (Auto updated_at)
-- ============================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tax_domains_updated_at BEFORE UPDATE ON tax_domains FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_tax_categories_updated_at BEFORE UPDATE ON tax_categories FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_core_humans_updated_at BEFORE UPDATE ON core_humans FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_org_organisations_updated_at BEFORE UPDATE ON org_organisations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_srv_services_updated_at BEFORE UPDATE ON srv_services FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_jrn_active_journeys_updated_at BEFORE UPDATE ON jrn_active_journeys FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_asset_records_updated_at BEFORE UPDATE ON asset_records FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_int_interactions_updated_at BEFORE UPDATE ON int_interactions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
