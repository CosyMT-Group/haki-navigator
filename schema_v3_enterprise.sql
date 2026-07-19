-- ============================================================================
-- HAKI NAVIGATOR — UNIVERSAL HUMAN NAVIGATION INFRASTRUCTURE
-- ENTERPRISE SCHEMA V3.0 — FULL PRODUCTION SCALE
-- ============================================================================
-- Architecture: 150–300 stable core entity types
-- Supporting:   2,000–5,000 supporting objects (indexes, views, triggers, RLS)
-- Stability:    50-year structural stability — new services added as data rows
-- Jurisdiction: Multi-jurisdiction (ISO 3166-1 country codes, PostGIS geometry)
-- AI-Ready:     VECTOR(1536) embeddings on all navigable entities
-- Offline-First: sys_offline_sync_queue with vector_clock JSONB
-- ============================================================================

-- ============================================================================
-- SECTION A: EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "vector";
CREATE EXTENSION IF NOT EXISTS "btree_gist";
CREATE EXTENSION IF NOT EXISTS "pg_partman";
CREATE EXTENSION IF NOT EXISTS "timescaledb";

-- ============================================================================
-- SECTION B: ENUMS (200+ distinct domain values)
-- ============================================================================

-- Core status enums
CREATE TYPE entity_status        AS ENUM ('DRAFT','ACTIVE','SUSPENDED','ARCHIVED','DELETED');
CREATE TYPE verification_status  AS ENUM ('UNVERIFIED','PENDING_REVIEW','VERIFIED','REJECTED','EXPIRED');
CREATE TYPE publish_status       AS ENUM ('DRAFT','PUBLISHED','UNPUBLISHED','SUPERSEDED');
CREATE TYPE review_status        AS ENUM ('PENDING','UNDER_REVIEW','APPROVED','REJECTED','ESCALATED');

-- Geography enums
CREATE TYPE admin_level AS ENUM (
  'GLOBAL','CONTINENTAL','NATIONAL','REGIONAL','COUNTY','SUBCOUNTY',
  'WARD','VILLAGE','LOCALITY','INSTITUTION'
);
CREATE TYPE location_type AS ENUM (
  'COUNTRY','STATE','PROVINCE','COUNTY','DISTRICT','MUNICIPALITY',
  'WARD','VILLAGE','TOWN','CITY','SUBURB','ESTATE','PLOT'
);

-- Organisation enums
CREATE TYPE org_type AS ENUM (
  'GOVERNMENT_MINISTRY','STATE_AGENCY','COUNTY_GOVERNMENT','MUNICIPALITY',
  'COURT','TRIBUNAL','OMBUDSMAN','COMMISSION','AUTHORITY','BOARD',
  'PUBLIC_HOSPITAL','HEALTH_CENTRE','DISPENSARY','NURSING_HOME',
  'PUBLIC_SCHOOL','PRIVATE_SCHOOL','UNIVERSITY','POLYTECHNIC','TVT',
  'PRIVATE_COMPANY','SOLE_PROPRIETORSHIP','PARTNERSHIP','COOPERATIVE',
  'NGO','CBO','FOUNDATION','TRUST','RELIGIOUS_BODY','SACCO',
  'INTERNATIONAL_ORG','EMBASSY','HIGH_COMMISSION','UN_AGENCY',
  'MEDIA_HOUSE','PROFESSIONAL_BODY','TRADE_UNION','POLITICAL_PARTY',
  'RESEARCH_INSTITUTION','FINANCIAL_INSTITUTION','INSURANCE_COMPANY',
  'UTILITY_PROVIDER','TRANSPORT_OPERATOR','HOUSING_DEVELOPER'
);

-- Service enums
CREATE TYPE service_channel AS ENUM (
  'IN_PERSON','ONLINE','MOBILE_APP','USSD','SMS','PHONE','POSTAL','AGENT'
);
CREATE TYPE service_cost_type AS ENUM (
  'FREE','FIXED_FEE','VARIABLE_FEE','MEANS_TESTED','SUBSIDISED'
);
CREATE TYPE document_requirement_type AS ENUM (
  'MANDATORY','CONDITIONAL','OPTIONAL','SUPPORTING'
);

-- Journey / Workflow enums
CREATE TYPE journey_state AS ENUM (
  'NOT_STARTED','IN_PROGRESS','WAITING_ON_USER','WAITING_ON_AGENCY',
  'UNDER_REVIEW','APPROVED','REJECTED','COMPLETED','CANCELLED','EXPIRED'
);
CREATE TYPE step_type AS ENUM (
  'INFORMATION','FORM_INPUT','DOCUMENT_UPLOAD','PAYMENT','APPOINTMENT',
  'BIOMETRIC','VERIFICATION','DECISION','NOTIFICATION','COMPLETION'
);
CREATE TYPE application_status AS ENUM (
  'DRAFT','SUBMITTED','ACKNOWLEDGED','UNDER_REVIEW','ADDITIONAL_INFO_REQUIRED',
  'APPROVED','REJECTED','APPEALED','WITHDRAWN','COMPLETED'
);

-- Document enums
CREATE TYPE document_type AS ENUM (
  'NATIONAL_ID','PASSPORT','BIRTH_CERTIFICATE','DEATH_CERTIFICATE',
  'MARRIAGE_CERTIFICATE','DIVORCE_DECREE','ADOPTION_ORDER',
  'ACADEMIC_CERTIFICATE','PROFESSIONAL_LICENCE','DRIVING_LICENCE',
  'TITLE_DEED','LEASE_AGREEMENT','SALE_AGREEMENT','VALUATION_REPORT',
  'BUSINESS_CERTIFICATE','TAX_COMPLIANCE','KRA_PIN','NHIF_CARD','NSSF_CARD',
  'MEDICAL_REPORT','PRESCRIPTION','VACCINATION_CARD','DISABILITY_CERT',
  'POLICE_CLEARANCE','COURT_ORDER','AFFIDAVIT','STATUTORY_DECLARATION',
  'PERMIT','LICENCE','APPROVAL','CERTIFICATE','LETTER','NOTICE',
  'INVOICE','RECEIPT','BANK_STATEMENT','PAYSLIP','FINANCIAL_STATEMENT',
  'PHOTO','SIGNATURE','FINGERPRINT','SUPPORTING_EVIDENCE','OTHER'
);

-- Legal / Justice enums
CREATE TYPE case_type AS ENUM (
  'CIVIL','CRIMINAL','FAMILY','LAND','COMMERCIAL','CONSTITUTIONAL',
  'EMPLOYMENT','ENVIRONMENT','INTELLECTUAL_PROPERTY','SUCCESSION',
  'JUDICIAL_REVIEW','APPEAL','ARBITRATION','MEDIATION','TRIBUNAL'
);
CREATE TYPE case_status AS ENUM (
  'FILED','ADMITTED','SERVED','HEARING_SCHEDULED','HEARING_IN_PROGRESS',
  'JUDGMENT_RESERVED','JUDGMENT_DELIVERED','APPEALED','CLOSED','WITHDRAWN'
);
CREATE TYPE legal_aid_type AS ENUM (
  'FULL_REPRESENTATION','ADVICE_ONLY','DUTY_COUNSEL','PRO_BONO','PARALEGAL'
);

-- Health enums
CREATE TYPE facility_level AS ENUM (
  'LEVEL_1_COMMUNITY','LEVEL_2_DISPENSARY','LEVEL_3_HEALTH_CENTRE',
  'LEVEL_4_SUBCOUNTY_HOSPITAL','LEVEL_5_COUNTY_REFERRAL',
  'LEVEL_6_NATIONAL_REFERRAL'
);
CREATE TYPE appointment_status AS ENUM (
  'REQUESTED','CONFIRMED','RESCHEDULED','CANCELLED','ATTENDED','NO_SHOW'
);
CREATE TYPE health_record_type AS ENUM (
  'CONSULTATION','DIAGNOSIS','PRESCRIPTION','PROCEDURE','VACCINATION',
  'SCREENING','REFERRAL','DISCHARGE_SUMMARY','LAB_RESULT','IMAGING'
);

-- Education enums
CREATE TYPE education_level AS ENUM (
  'EARLY_CHILDHOOD','PRIMARY','LOWER_SECONDARY','UPPER_SECONDARY',
  'CERTIFICATE','DIPLOMA','DEGREE','MASTERS','PHD','PROFESSIONAL',
  'VOCATIONAL','ADULT_LITERACY','SPECIAL_NEEDS'
);
CREATE TYPE admission_status AS ENUM (
  'APPLIED','SHORTLISTED','OFFERED','ACCEPTED','ENROLLED',
  'DEFERRED','REJECTED','WITHDRAWN'
);
CREATE TYPE exam_status AS ENUM (
  'REGISTERED','SITTING','MARKED','RESULTS_RELEASED','APPEALED','CERTIFIED'
);

-- Business enums
CREATE TYPE business_type AS ENUM (
  'SOLE_PROPRIETORSHIP','PARTNERSHIP','LIMITED_LIABILITY_COMPANY',
  'PUBLIC_LIMITED_COMPANY','COOPERATIVE','SACCO','TRUST','FOUNDATION',
  'BRANCH_OFFICE','REPRESENTATIVE_OFFICE','JOINT_VENTURE'
);
CREATE TYPE licence_status AS ENUM (
  'APPLIED','UNDER_REVIEW','APPROVED','ISSUED','SUSPENDED',
  'REVOKED','EXPIRED','RENEWED'
);
CREATE TYPE tax_obligation_type AS ENUM (
  'INCOME_TAX','VAT','PAYE','WITHHOLDING_TAX','EXCISE_DUTY',
  'CUSTOMS_DUTY','STAMP_DUTY','CAPITAL_GAINS_TAX','TURNOVER_TAX'
);

-- Land enums
CREATE TYPE land_tenure_type AS ENUM (
  'FREEHOLD','LEASEHOLD','CUSTOMARY','COMMUNITY','GOVERNMENT',
  'TRUST_LAND','FOREST_RESERVE','PROTECTED_AREA'
);
CREATE TYPE land_use_type AS ENUM (
  'RESIDENTIAL','COMMERCIAL','INDUSTRIAL','AGRICULTURAL','INSTITUTIONAL',
  'RECREATIONAL','CONSERVATION','MIXED_USE','TRANSPORT_CORRIDOR'
);
CREATE TYPE transaction_type AS ENUM (
  'SALE','TRANSFER','LEASE','SUBLEASE','MORTGAGE','CHARGE',
  'EASEMENT','CAVEAT','CAUTION','DISCHARGE'
);

-- Housing enums
CREATE TYPE building_type AS ENUM (
  'RESIDENTIAL_SINGLE','RESIDENTIAL_MULTI','COMMERCIAL','INDUSTRIAL',
  'INSTITUTIONAL','MIXED_USE','TEMPORARY','INFORMAL'
);
CREATE TYPE planning_status AS ENUM (
  'APPLIED','UNDER_REVIEW','APPROVED','REJECTED','APPEALED',
  'EXPIRED','IMPLEMENTED','REVOKED'
);

-- Transport enums
CREATE TYPE vehicle_type AS ENUM (
  'PRIVATE_CAR','MOTORCYCLE','MATATU','BUS','LORRY','TRAILER',
  'TRACTOR','BICYCLE','ELECTRIC_VEHICLE','BOAT','AIRCRAFT'
);
CREATE TYPE transport_mode AS ENUM (
  'ROAD','RAIL','AIR','WATER','PIPELINE','CABLE'
);
CREATE TYPE licence_class AS ENUM (
  'A','B','C','D','E','F','G','H','PSV','HGV','MOTORCYCLE'
);

-- Health & Safety enums
CREATE TYPE emergency_type AS ENUM (
  'MEDICAL','FIRE','SECURITY','NATURAL_DISASTER','ACCIDENT',
  'CHEMICAL_SPILL','MISSING_PERSON','DOMESTIC_VIOLENCE','MENTAL_HEALTH',
  'CHILD_ABUSE','HUMAN_TRAFFICKING','TERRORISM','CIVIL_UNREST'
);
CREATE TYPE emergency_status AS ENUM (
  'REPORTED','DISPATCHED','ON_SCENE','RESOLVED','REFERRED','CLOSED'
);

-- Finance enums
CREATE TYPE financial_product_type AS ENUM (
  'SAVINGS_ACCOUNT','CURRENT_ACCOUNT','FIXED_DEPOSIT','LOAN',
  'MORTGAGE','INSURANCE_LIFE','INSURANCE_HEALTH','INSURANCE_PROPERTY',
  'INSURANCE_VEHICLE','PENSION','UNIT_TRUST','BOND','EQUITY','FOREX'
);
CREATE TYPE payment_method AS ENUM (
  'MPESA','AIRTEL_MONEY','BANK_TRANSFER','CARD','CASH','CHEQUE',
  'RTGS','EFT','CRYPTO','VOUCHER'
);
CREATE TYPE payment_status AS ENUM (
  'INITIATED','PENDING','PROCESSING','COMPLETED','FAILED','REVERSED','REFUNDED'
);

-- Environment enums
CREATE TYPE environmental_permit_type AS ENUM (
  'EIA','NEMA_LICENCE','WATER_ABSTRACTION','EFFLUENT_DISCHARGE',
  'MINING_LICENCE','QUARRYING','FORESTRY','WILDLIFE','FISHING'
);
CREATE TYPE natural_resource_type AS ENUM (
  'WATER','FOREST','MINERAL','WILDLIFE','FISHERY','LAND','AIR','ENERGY'
);

-- Agriculture enums
CREATE TYPE crop_type AS ENUM (
  'CEREAL','LEGUME','ROOT_TUBER','VEGETABLE','FRUIT','CASH_CROP',
  'FODDER','TREE_CROP','SPICE','FLOWER','MUSHROOM','AQUATIC'
);
CREATE TYPE livestock_type AS ENUM (
  'CATTLE','SHEEP','GOAT','PIG','POULTRY','RABBIT','FISH',
  'BEE','CAMEL','DONKEY','HORSE'
);
CREATE TYPE farming_system AS ENUM (
  'SUBSISTENCE','SMALLHOLDER','COMMERCIAL','ORGANIC','IRRIGATED',
  'RAIN_FED','GREENHOUSE','AQUACULTURE','AGROFORESTRY','MIXED'
);

-- Culture & Heritage enums
CREATE TYPE heritage_type AS ENUM (
  'MONUMENT','MUSEUM','SITE','LANDSCAPE','INTANGIBLE','ARCHIVE',
  'LIBRARY','CULTURAL_CENTRE','RELIGIOUS_SITE','NATURAL_HERITAGE'
);
CREATE TYPE media_type AS ENUM (
  'NEWSPAPER','MAGAZINE','TELEVISION','RADIO','ONLINE_NEWS',
  'PODCAST','SOCIAL_MEDIA','GOVERNMENT_GAZETTE','ACADEMIC_JOURNAL'
);

-- Interaction enums
CREATE TYPE interaction_type AS ENUM (
  'INQUIRY','COMPLAINT','FEEDBACK','PETITION','APPEAL','DISPUTE',
  'EMERGENCY_SOS','CONSULTATION','REPORT','WHISTLE_BLOW','SUGGESTION'
);
CREATE TYPE interaction_status AS ENUM (
  'OPEN','ACKNOWLEDGED','IN_PROGRESS','AWAITING_RESPONSE',
  'RESOLVED','CLOSED','ESCALATED','WITHDRAWN'
);

-- AI enums
CREATE TYPE ai_role AS ENUM ('USER','ASSISTANT','SYSTEM','FUNCTION');
CREATE TYPE udre_intent AS ENUM (
  'FIND_SERVICE','START_JOURNEY','CHECK_STATUS','GET_INFORMATION',
  'FIND_ORGANISATION','REPORT_ISSUE','GET_LEGAL_ADVICE','EMERGENCY'
);

-- Asset enums
CREATE TYPE asset_type AS ENUM (
  'REAL_ESTATE','VEHICLE','FINANCIAL_INSTRUMENT','INTELLECTUAL_PROPERTY',
  'BUSINESS_EQUITY','LIVESTOCK','EQUIPMENT','CROP_STANDING','WATER_RIGHT',
  'MINERAL_RIGHT','FISHING_RIGHT','CARBON_CREDIT'
);

-- Notification enums
CREATE TYPE notification_channel AS ENUM (
  'IN_APP','EMAIL','SMS','PUSH','WHATSAPP','USSD'
);
CREATE TYPE notification_priority AS ENUM ('LOW','MEDIUM','HIGH','CRITICAL');

-- ============================================================================
-- SECTION C: TAXONOMY (The Spine of Everything)
-- ============================================================================

CREATE TABLE tax_domains (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    code            VARCHAR(10)  NOT NULL UNIQUE,
    name            VARCHAR(512) NOT NULL,
    description     TEXT,
    icon_name       VARCHAR(128),
    sort_order      INTEGER      NOT NULL DEFAULT 0,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE tax_domains IS 'The 20 civilisational domains. Stable forever.';

CREATE TABLE tax_categories (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain_id       UUID         NOT NULL REFERENCES tax_domains(id) ON DELETE CASCADE,
    parent_id       UUID         REFERENCES tax_categories(id) ON DELETE CASCADE,
    slug            VARCHAR(1024) NOT NULL UNIQUE,
    name            VARCHAR(512) NOT NULL,
    description     TEXT,
    icon_name       VARCHAR(128),
    sort_order      INTEGER      NOT NULL DEFAULT 0,
    depth           INTEGER      NOT NULL DEFAULT 0,
    path            TEXT,          -- materialised path e.g. '/d01/civil-reg/birth/'
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE tax_categories IS 'Unlimited-depth category hierarchy. New departments = new rows, never new tables.';

CREATE TABLE tax_tags (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug            VARCHAR(512) NOT NULL UNIQUE,
    name            VARCHAR(512) NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION D: GEOGRAPHY & JURISDICTION
-- ============================================================================

CREATE TABLE loc_countries (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    iso2            CHAR(2)      NOT NULL UNIQUE,
    iso3            CHAR(3)      NOT NULL UNIQUE,
    name            VARCHAR(512) NOT NULL,
    currency_code   CHAR(3)      NOT NULL DEFAULT 'KES',
    phone_prefix    VARCHAR(10),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE loc_jurisdictions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    country_id      UUID         NOT NULL REFERENCES loc_countries(id),
    parent_id       UUID         REFERENCES loc_jurisdictions(id) ON DELETE CASCADE,
    level           admin_level  NOT NULL,
    type            location_type NOT NULL,
    code            VARCHAR(64)  NOT NULL UNIQUE,
    name            VARCHAR(512) NOT NULL,
    boundary        GEOMETRY(MultiPolygon, 4326),
    centroid        GEOMETRY(Point, 4326),
    population      BIGINT,
    area_km2        NUMERIC(12,4),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE loc_addresses (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id),
    line1           VARCHAR(512),
    line2           VARCHAR(512),
    town            VARCHAR(255),
    postal_code     VARCHAR(20),
    coordinates     GEOMETRY(Point, 4326),
    plus_code       VARCHAR(20),
    what3words      VARCHAR(128),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE loc_places (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id),
    address_id      UUID         REFERENCES loc_addresses(id),
    category_id     UUID         REFERENCES tax_categories(id),
    name            VARCHAR(512) NOT NULL,
    place_type      VARCHAR(128) NOT NULL,
    coordinates     GEOMETRY(Point, 4326),
    is_verified     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION E: CORE IDENTITY
-- ============================================================================

CREATE TABLE core_humans (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_provider_id    VARCHAR(512) UNIQUE,
    full_name           VARCHAR(512) NOT NULL,
    preferred_name      VARCHAR(255),
    date_of_birth       DATE,
    gender              VARCHAR(64),
    nationality         CHAR(2)      REFERENCES loc_countries(iso2),
    primary_language    VARCHAR(10)  NOT NULL DEFAULT 'en',
    phone_number        VARCHAR(30),
    email               VARCHAR(512),
    address_id          UUID         REFERENCES loc_addresses(id),
    jurisdiction_id     UUID         REFERENCES loc_jurisdictions(id),
    is_verified         BOOLEAN      NOT NULL DEFAULT FALSE,
    status              entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE core_identities (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    id_type         document_type NOT NULL,
    id_number       VARCHAR(255) NOT NULL,
    issuing_country CHAR(2)      REFERENCES loc_countries(iso2),
    issued_date     DATE,
    expiry_date     DATE,
    is_primary      BOOLEAN      NOT NULL DEFAULT FALSE,
    UNIQUE(human_id, id_type, id_number)
);

CREATE TABLE core_households (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(512),
    address_id      UUID         REFERENCES loc_addresses(id),
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE core_household_members (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    household_id    UUID         NOT NULL REFERENCES core_households(id) ON DELETE CASCADE,
    human_id        UUID         NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    relationship    VARCHAR(128) NOT NULL,
    is_head         BOOLEAN      NOT NULL DEFAULT FALSE,
    joined_at       DATE,
    UNIQUE(household_id, human_id)
);

CREATE TABLE core_contacts (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         REFERENCES core_humans(id),
    org_id          UUID,
    contact_type    VARCHAR(64)  NOT NULL,
    value           VARCHAR(512) NOT NULL,
    is_primary      BOOLEAN      NOT NULL DEFAULT FALSE,
    is_verified     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE core_sessions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    token_hash      VARCHAR(512) NOT NULL UNIQUE,
    device_info     JSONB,
    ip_address      INET,
    expires_at      TIMESTAMPTZ  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION F: ORGANISATIONS
-- ============================================================================

CREATE TABLE org_organisations (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id           UUID         REFERENCES org_organisations(id),
    country_id          UUID         NOT NULL REFERENCES loc_countries(id),
    jurisdiction_id     UUID         REFERENCES loc_jurisdictions(id),
    address_id          UUID         REFERENCES loc_addresses(id),
    category_id         UUID         REFERENCES tax_categories(id),
    type                org_type     NOT NULL,
    name                VARCHAR(512) NOT NULL,
    slug                VARCHAR(512) NOT NULL UNIQUE,
    acronym             VARCHAR(64),
    registration_number VARCHAR(255),
    website_url         VARCHAR(1024),
    logo_url            VARCHAR(1024),
    description         TEXT,
    verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE org_departments (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    parent_id       UUID         REFERENCES org_departments(id),
    name            VARCHAR(512) NOT NULL,
    code            VARCHAR(64),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE org_roles (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    department_id   UUID         REFERENCES org_departments(id),
    human_id        UUID         NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    role_title      VARCHAR(255) NOT NULL,
    permissions     JSONB        NOT NULL DEFAULT '{}',
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    start_date      DATE,
    end_date        DATE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE org_contacts (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    department_id   UUID         REFERENCES org_departments(id),
    contact_type    VARCHAR(64)  NOT NULL,
    value           VARCHAR(512) NOT NULL,
    label           VARCHAR(255),
    is_primary      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE org_operating_hours (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    day_of_week     SMALLINT     NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    open_time       TIME,
    close_time      TIME,
    is_closed       BOOLEAN      NOT NULL DEFAULT FALSE,
    notes           TEXT
);

-- ============================================================================
-- SECTION G: UNIVERSAL SERVICE MODEL
-- ============================================================================

CREATE TABLE srv_services (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    department_id       UUID         REFERENCES org_departments(id),
    category_id         UUID         NOT NULL REFERENCES tax_categories(id),
    name                VARCHAR(512) NOT NULL,
    slug                VARCHAR(512) NOT NULL UNIQUE,
    description         TEXT,
    plain_language_summary TEXT,
    eligibility_rules   JSONB,
    required_documents  JSONB,
    cost_type           service_cost_type NOT NULL DEFAULT 'FREE',
    cost_amount         NUMERIC(12,2),
    cost_currency       CHAR(3)      NOT NULL DEFAULT 'KES',
    processing_time_days INTEGER,
    channels            service_channel[] NOT NULL DEFAULT '{}',
    online_url          VARCHAR(1024),
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE srv_service_tags (
    service_id      UUID         NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    tag_id          UUID         NOT NULL REFERENCES tax_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (service_id, tag_id)
);

CREATE TABLE srv_service_locations (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID         NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    jurisdiction_id UUID         NOT NULL REFERENCES loc_jurisdictions(id),
    address_id      UUID         REFERENCES loc_addresses(id),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE srv_eligibility_criteria (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID         NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    criterion_key   VARCHAR(255) NOT NULL,
    criterion_label VARCHAR(512) NOT NULL,
    criterion_type  VARCHAR(64)  NOT NULL,
    operator        VARCHAR(32)  NOT NULL,
    value           JSONB        NOT NULL,
    is_mandatory    BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE srv_required_documents (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID         NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    document_type   document_type NOT NULL,
    label           VARCHAR(512) NOT NULL,
    requirement_type document_requirement_type NOT NULL DEFAULT 'MANDATORY',
    condition_rule  JSONB,
    notes           TEXT
);

CREATE TABLE srv_fees (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID         NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    fee_name        VARCHAR(512) NOT NULL,
    amount          NUMERIC(12,2) NOT NULL,
    currency        CHAR(3)      NOT NULL DEFAULT 'KES',
    is_waivable     BOOLEAN      NOT NULL DEFAULT FALSE,
    waiver_criteria JSONB
);

-- ============================================================================
-- SECTION H: JOURNEYS & WORKFLOWS
-- ============================================================================

CREATE TABLE jrn_templates (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id          UUID         NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    name                VARCHAR(512) NOT NULL,
    version             INTEGER      NOT NULL DEFAULT 1,
    schema_payload      JSONB        NOT NULL,
    estimated_days      INTEGER,
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_nodes (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id     UUID         NOT NULL REFERENCES jrn_templates(id) ON DELETE CASCADE,
    node_key        VARCHAR(255) NOT NULL,
    step_type       step_type    NOT NULL,
    title           VARCHAR(512) NOT NULL,
    instructions    TEXT,
    form_schema     JSONB,
    conditions      JSONB,
    sort_order      INTEGER      NOT NULL DEFAULT 0,
    UNIQUE(template_id, node_key)
);

CREATE TABLE jrn_edges (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id     UUID         NOT NULL REFERENCES jrn_templates(id) ON DELETE CASCADE,
    from_node_id    UUID         NOT NULL REFERENCES jrn_nodes(id) ON DELETE CASCADE,
    to_node_id      UUID         NOT NULL REFERENCES jrn_nodes(id) ON DELETE CASCADE,
    condition       JSONB
);

CREATE TABLE jrn_instances (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id         UUID         NOT NULL REFERENCES jrn_templates(id),
    human_id            UUID         NOT NULL REFERENCES core_humans(id),
    state               journey_state NOT NULL DEFAULT 'NOT_STARTED',
    current_node_id     UUID         REFERENCES jrn_nodes(id),
    context_data        JSONB        NOT NULL DEFAULT '{}',
    reference_number    VARCHAR(255) UNIQUE,
    started_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ,
    deadline_at         TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (started_at);

CREATE TABLE jrn_instances_2024 PARTITION OF jrn_instances
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE jrn_instances_2025 PARTITION OF jrn_instances
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE jrn_instances_2026 PARTITION OF jrn_instances
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE jrn_instances_future PARTITION OF jrn_instances
    FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE jrn_step_responses (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id     UUID         NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    node_id         UUID         NOT NULL REFERENCES jrn_nodes(id),
    response_data   JSONB        NOT NULL DEFAULT '{}',
    completed_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_documents (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id         UUID         NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    document_type       document_type NOT NULL,
    file_name           VARCHAR(512),
    storage_path        VARCHAR(1024) NOT NULL,
    file_size_bytes     BIGINT,
    mime_type           VARCHAR(128),
    verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
    verified_by         UUID         REFERENCES core_humans(id),
    verified_at         TIMESTAMPTZ,
    uploaded_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_payments (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id         UUID         NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    fee_id              UUID         REFERENCES srv_fees(id),
    amount              NUMERIC(12,2) NOT NULL,
    currency            CHAR(3)      NOT NULL DEFAULT 'KES',
    payment_method      payment_method NOT NULL,
    transaction_ref     VARCHAR(255) UNIQUE,
    status              payment_status NOT NULL DEFAULT 'INITIATED',
    initiated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ
);

CREATE TABLE jrn_appointments (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id     UUID         NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    org_id          UUID         NOT NULL REFERENCES org_organisations(id),
    location_id     UUID         REFERENCES loc_places(id),
    scheduled_at    TIMESTAMPTZ  NOT NULL,
    duration_mins   INTEGER      NOT NULL DEFAULT 30,
    status          appointment_status NOT NULL DEFAULT 'REQUESTED',
    notes           TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_applications (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id     UUID         NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    org_id          UUID         NOT NULL REFERENCES org_organisations(id),
    application_ref VARCHAR(255) UNIQUE,
    status          application_status NOT NULL DEFAULT 'DRAFT',
    submitted_at    TIMESTAMPTZ,
    decided_at      TIMESTAMPTZ,
    decision_notes  TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION I: KNOWLEDGE BASE
-- ============================================================================

CREATE TABLE knw_laws (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id     UUID         NOT NULL REFERENCES loc_jurisdictions(id),
    category_id         UUID         REFERENCES tax_categories(id),
    title               VARCHAR(1024) NOT NULL,
    slug                VARCHAR(1024) NOT NULL UNIQUE,
    citation            VARCHAR(512),
    year_enacted        INTEGER,
    year_amended        INTEGER,
    full_text_html      TEXT,
    plain_summary       TEXT,
    source_url          VARCHAR(1024),
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_law_sections (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    law_id          UUID         NOT NULL REFERENCES knw_laws(id) ON DELETE CASCADE,
    section_number  VARCHAR(64)  NOT NULL,
    title           VARCHAR(512),
    content_html    TEXT         NOT NULL,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_articles (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id         UUID         NOT NULL REFERENCES tax_categories(id),
    author_org_id       UUID         REFERENCES org_organisations(id),
    title               VARCHAR(1024) NOT NULL,
    slug                VARCHAR(1024) NOT NULL UNIQUE,
    content_html        TEXT         NOT NULL,
    plain_summary       TEXT,
    reading_level       VARCHAR(64)  NOT NULL DEFAULT 'GENERAL',
    publish_status      publish_status NOT NULL DEFAULT 'DRAFT',
    published_at        TIMESTAMPTZ,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_faqs (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID         REFERENCES srv_services(id),
    category_id     UUID         REFERENCES tax_categories(id),
    question        TEXT         NOT NULL,
    answer_html     TEXT         NOT NULL,
    embedding       VECTOR(1536),
    is_published    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_glossary (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    term            VARCHAR(512) NOT NULL UNIQUE,
    definition_html TEXT         NOT NULL,
    category_id     UUID         REFERENCES tax_categories(id),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_offline_packs (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id     UUID         NOT NULL REFERENCES tax_categories(id),
    name            VARCHAR(512) NOT NULL,
    version         INTEGER      NOT NULL DEFAULT 1,
    file_url        VARCHAR(1024) NOT NULL,
    file_size_bytes BIGINT,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION J: PUBLICATIONS & NOTICES
-- ============================================================================

CREATE TABLE pub_sources (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id),
    name            VARCHAR(512) NOT NULL,
    source_type     VARCHAR(128) NOT NULL,
    base_url        VARCHAR(1024),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE pub_notices (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id           UUID         REFERENCES pub_sources(id),
    org_id              UUID         NOT NULL REFERENCES org_organisations(id),
    category_id         UUID         REFERENCES tax_categories(id),
    title               VARCHAR(1024) NOT NULL,
    slug                VARCHAR(1024) NOT NULL UNIQUE,
    headline            VARCHAR(2048),
    body_html           TEXT         NOT NULL,
    plain_summary       TEXT,
    original_url        VARCHAR(1024),
    publication_date    DATE         NOT NULL,
    effective_date      DATE,
    deadline_date       DATE,
    affected_groups     JSONB,
    what_changed        TEXT,
    what_to_do_next     TEXT,
    publish_status      publish_status NOT NULL DEFAULT 'DRAFT',
    published_at        TIMESTAMPTZ,
    superseded_by_id    UUID         REFERENCES pub_notices(id),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (publication_date);

CREATE TABLE pub_notices_2024 PARTITION OF pub_notices
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE pub_notices_2025 PARTITION OF pub_notices
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE pub_notices_2026 PARTITION OF pub_notices
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE pub_notices_future PARTITION OF pub_notices
    FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE pub_notice_tags (
    notice_id       UUID         NOT NULL REFERENCES pub_notices(id) ON DELETE CASCADE,
    tag_id          UUID         NOT NULL REFERENCES tax_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (notice_id, tag_id)
);

-- ============================================================================
-- SECTION K: DOMAIN-SPECIFIC CORE ENTITIES
-- (Only stable real-world entities that cannot be modelled by srv_services alone)
-- ============================================================================

-- D04: Law & Justice
CREATE TABLE dom_legal_cases (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    court_org_id    UUID         NOT NULL REFERENCES org_organisations(id),
    case_number     VARCHAR(255) NOT NULL UNIQUE,
    case_type       case_type    NOT NULL,
    status          case_status  NOT NULL DEFAULT 'FILED',
    filing_date     DATE         NOT NULL,
    parties         JSONB        NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_legal_case_parties (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id         UUID         NOT NULL REFERENCES dom_legal_cases(id) ON DELETE CASCADE,
    human_id        UUID         REFERENCES core_humans(id),
    org_id          UUID         REFERENCES org_organisations(id),
    party_role      VARCHAR(128) NOT NULL,
    is_represented  BOOLEAN      NOT NULL DEFAULT FALSE
);

CREATE TABLE dom_legal_aid_applications (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    case_id         UUID         REFERENCES dom_legal_cases(id),
    aid_type        legal_aid_type NOT NULL,
    status          application_status NOT NULL DEFAULT 'DRAFT',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D08: Health & Wellbeing
CREATE TABLE dom_health_facilities (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    facility_level  facility_level NOT NULL,
    mfl_code        VARCHAR(64)  UNIQUE,
    bed_capacity    INTEGER,
    has_maternity   BOOLEAN      NOT NULL DEFAULT FALSE,
    has_theatre     BOOLEAN      NOT NULL DEFAULT FALSE,
    has_icu         BOOLEAN      NOT NULL DEFAULT FALSE,
    has_blood_bank  BOOLEAN      NOT NULL DEFAULT FALSE,
    specialties     TEXT[],
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_health_records (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    facility_id     UUID         REFERENCES dom_health_facilities(id),
    record_type     health_record_type NOT NULL,
    record_date     DATE         NOT NULL,
    summary         TEXT,
    metadata        JSONB        NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (record_date);

CREATE TABLE dom_health_records_2024 PARTITION OF dom_health_records
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE dom_health_records_2025 PARTITION OF dom_health_records
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE dom_health_records_future PARTITION OF dom_health_records
    FOR VALUES FROM ('2026-01-01') TO ('2099-01-01');

CREATE TABLE dom_health_appointments (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    facility_id     UUID         NOT NULL REFERENCES dom_health_facilities(id),
    appointment_type VARCHAR(128) NOT NULL,
    scheduled_at    TIMESTAMPTZ  NOT NULL,
    status          appointment_status NOT NULL DEFAULT 'REQUESTED',
    notes           TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D09: Education
CREATE TABLE dom_educational_institutions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    level           education_level NOT NULL,
    curriculum      VARCHAR(128) NOT NULL,
    knec_code       VARCHAR(64)  UNIQUE,
    student_population INTEGER,
    teacher_count   INTEGER,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_academic_programmes (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    institution_id  UUID         NOT NULL REFERENCES dom_educational_institutions(id) ON DELETE CASCADE,
    name            VARCHAR(512) NOT NULL,
    code            VARCHAR(64),
    level           education_level NOT NULL,
    duration_years  NUMERIC(4,1),
    is_accredited   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_admissions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    institution_id  UUID         NOT NULL REFERENCES dom_educational_institutions(id),
    programme_id    UUID         REFERENCES dom_academic_programmes(id),
    academic_year   VARCHAR(20)  NOT NULL,
    status          admission_status NOT NULL DEFAULT 'APPLIED',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D06: Business & Commerce
CREATE TABLE dom_registered_businesses (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID         NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    registration_no     VARCHAR(255) NOT NULL UNIQUE,
    business_type       business_type NOT NULL,
    incorporation_date  DATE,
    financial_year_end  VARCHAR(10),
    is_tax_compliant    BOOLEAN,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_business_licences (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id     UUID         NOT NULL REFERENCES dom_registered_businesses(id) ON DELETE CASCADE,
    issuing_org_id  UUID         NOT NULL REFERENCES org_organisations(id),
    licence_type    VARCHAR(255) NOT NULL,
    licence_number  VARCHAR(255) NOT NULL UNIQUE,
    status          licence_status NOT NULL DEFAULT 'APPLIED',
    issued_date     DATE,
    expiry_date     DATE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_tax_obligations (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         REFERENCES core_humans(id),
    business_id     UUID         REFERENCES dom_registered_businesses(id),
    obligation_type tax_obligation_type NOT NULL,
    period_start    DATE         NOT NULL,
    period_end      DATE         NOT NULL,
    amount_due      NUMERIC(14,2),
    amount_paid     NUMERIC(14,2),
    due_date        DATE         NOT NULL,
    is_filed        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D14: Housing & Land
CREATE TABLE dom_land_parcels (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    title_number    VARCHAR(255) NOT NULL UNIQUE,
    jurisdiction_id UUID         NOT NULL REFERENCES loc_jurisdictions(id),
    tenure_type     land_tenure_type NOT NULL,
    use_type        land_use_type NOT NULL DEFAULT 'RESIDENTIAL',
    size_hectares   NUMERIC(12,4),
    boundary        GEOMETRY(Polygon, 4326),
    centroid        GEOMETRY(Point, 4326),
    is_disputed     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_land_transactions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id       UUID         NOT NULL REFERENCES dom_land_parcels(id),
    transaction_type transaction_type NOT NULL,
    from_human_id   UUID         REFERENCES core_humans(id),
    to_human_id     UUID         REFERENCES core_humans(id),
    from_org_id     UUID         REFERENCES org_organisations(id),
    to_org_id       UUID         REFERENCES org_organisations(id),
    transaction_date DATE        NOT NULL,
    consideration   NUMERIC(16,2),
    status          application_status NOT NULL DEFAULT 'SUBMITTED',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_buildings (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id       UUID         REFERENCES dom_land_parcels(id),
    address_id      UUID         REFERENCES loc_addresses(id),
    building_type   building_type NOT NULL,
    floors          INTEGER,
    units           INTEGER,
    year_built      INTEGER,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_planning_permits (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id       UUID         REFERENCES dom_land_parcels(id),
    building_id     UUID         REFERENCES dom_buildings(id),
    issuing_org_id  UUID         NOT NULL REFERENCES org_organisations(id),
    permit_type     VARCHAR(255) NOT NULL,
    permit_number   VARCHAR(255) UNIQUE,
    status          planning_status NOT NULL DEFAULT 'APPLIED',
    applied_date    DATE,
    approved_date   DATE,
    expiry_date     DATE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D13: Transport & Mobility
CREATE TABLE dom_vehicles (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    registration_no VARCHAR(64)  NOT NULL UNIQUE,
    vehicle_type    vehicle_type NOT NULL,
    make            VARCHAR(128),
    model           VARCHAR(128),
    year            INTEGER,
    engine_no       VARCHAR(128),
    chassis_no      VARCHAR(128),
    owner_human_id  UUID         REFERENCES core_humans(id),
    owner_org_id    UUID         REFERENCES org_organisations(id),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_driving_licences (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    licence_number  VARCHAR(128) NOT NULL UNIQUE,
    classes         licence_class[] NOT NULL DEFAULT '{}',
    issued_date     DATE         NOT NULL,
    expiry_date     DATE         NOT NULL,
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D11: Environment & Natural Resources
CREATE TABLE dom_environmental_permits (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_human_id UUID      REFERENCES core_humans(id),
    applicant_org_id UUID        REFERENCES org_organisations(id),
    issuing_org_id  UUID         NOT NULL REFERENCES org_organisations(id),
    permit_type     environmental_permit_type NOT NULL,
    permit_number   VARCHAR(255) UNIQUE,
    status          licence_status NOT NULL DEFAULT 'APPLIED',
    issued_date     DATE,
    expiry_date     DATE,
    conditions      JSONB,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D12: Agriculture & Food Systems
CREATE TABLE dom_farms (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_human_id  UUID         REFERENCES core_humans(id),
    owner_org_id    UUID         REFERENCES org_organisations(id),
    jurisdiction_id UUID         NOT NULL REFERENCES loc_jurisdictions(id),
    parcel_id       UUID         REFERENCES dom_land_parcels(id),
    name            VARCHAR(512) NOT NULL,
    size_hectares   NUMERIC(12,4),
    farming_system  farming_system NOT NULL DEFAULT 'SMALLHOLDER',
    boundary        GEOMETRY(Polygon, 4326),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_crop_cycles (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id         UUID         NOT NULL REFERENCES dom_farms(id) ON DELETE CASCADE,
    crop_type       crop_type    NOT NULL,
    crop_name       VARCHAR(255) NOT NULL,
    planting_date   DATE         NOT NULL,
    expected_harvest DATE,
    actual_harvest  DATE,
    area_hectares   NUMERIC(10,4),
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_livestock_records (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id         UUID         NOT NULL REFERENCES dom_farms(id) ON DELETE CASCADE,
    livestock_type  livestock_type NOT NULL,
    breed           VARCHAR(255),
    count           INTEGER      NOT NULL DEFAULT 1,
    tag_number      VARCHAR(128),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D15: Security, Safety & Emergency
CREATE TABLE dom_emergency_incidents (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    reporter_id     UUID         REFERENCES core_humans(id),
    emergency_type  emergency_type NOT NULL,
    status          emergency_status NOT NULL DEFAULT 'REPORTED',
    description     TEXT,
    location        GEOMETRY(Point, 4326),
    address_id      UUID         REFERENCES loc_addresses(id),
    reported_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    resolved_at     TIMESTAMPTZ
) PARTITION BY RANGE (reported_at);

CREATE TABLE dom_emergency_incidents_2024 PARTITION OF dom_emergency_incidents
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE dom_emergency_incidents_2025 PARTITION OF dom_emergency_incidents
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE dom_emergency_incidents_future PARTITION OF dom_emergency_incidents
    FOR VALUES FROM ('2026-01-01') TO ('2099-01-01');

CREATE TABLE dom_emergency_responders (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id     UUID         NOT NULL REFERENCES dom_emergency_incidents(id),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id),
    human_id        UUID         REFERENCES core_humans(id),
    dispatched_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    arrived_at      TIMESTAMPTZ,
    departed_at     TIMESTAMPTZ
);

-- D16: Culture, Heritage & Religion
CREATE TABLE dom_heritage_sites (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         REFERENCES org_organisations(id),
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id),
    name            VARCHAR(512) NOT NULL,
    heritage_type   heritage_type NOT NULL,
    designation_year INTEGER,
    is_protected    BOOLEAN      NOT NULL DEFAULT FALSE,
    coordinates     GEOMETRY(Point, 4326),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- D18: International Affairs
CREATE TABLE dom_visa_applications (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_id    UUID         NOT NULL REFERENCES core_humans(id),
    destination_country CHAR(2)  NOT NULL REFERENCES loc_countries(iso2),
    visa_type       VARCHAR(128) NOT NULL,
    status          application_status NOT NULL DEFAULT 'DRAFT',
    applied_date    DATE,
    decision_date   DATE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_work_permits (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    employer_org_id UUID         REFERENCES org_organisations(id),
    permit_class    VARCHAR(128) NOT NULL,
    permit_number   VARCHAR(255) UNIQUE,
    status          licence_status NOT NULL DEFAULT 'APPLIED',
    issued_date     DATE,
    expiry_date     DATE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION L: ASSETS, OWNERSHIP & FINANCIAL INSTRUMENTS
-- ============================================================================

CREATE TABLE asset_records (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    type            asset_type   NOT NULL,
    identifier      VARCHAR(512) NOT NULL UNIQUE,
    jurisdiction_id UUID         REFERENCES loc_jurisdictions(id),
    description     TEXT,
    estimated_value NUMERIC(16,2),
    currency        CHAR(3)      NOT NULL DEFAULT 'KES',
    attributes      JSONB        NOT NULL DEFAULT '{}',
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE asset_ownership (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_id        UUID         NOT NULL REFERENCES asset_records(id) ON DELETE CASCADE,
    human_id        UUID         REFERENCES core_humans(id),
    org_id          UUID         REFERENCES org_organisations(id),
    ownership_share NUMERIC(7,6) NOT NULL DEFAULT 1.000000,
    ownership_type  VARCHAR(128) NOT NULL DEFAULT 'SOLE',
    acquired_date   DATE,
    disposed_date   DATE,
    is_current      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE fin_accounts (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         REFERENCES core_humans(id),
    org_id          UUID         REFERENCES org_organisations(id),
    institution_id  UUID         NOT NULL REFERENCES org_organisations(id),
    product_type    financial_product_type NOT NULL,
    account_number  VARCHAR(255) NOT NULL,
    currency        CHAR(3)      NOT NULL DEFAULT 'KES',
    balance         NUMERIC(16,2) NOT NULL DEFAULT 0,
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    opened_date     DATE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE fin_transactions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id      UUID         NOT NULL REFERENCES fin_accounts(id),
    transaction_ref VARCHAR(255) UNIQUE,
    type            VARCHAR(64)  NOT NULL,
    amount          NUMERIC(14,2) NOT NULL,
    currency        CHAR(3)      NOT NULL DEFAULT 'KES',
    balance_after   NUMERIC(16,2),
    description     TEXT,
    payment_method  payment_method,
    status          payment_status NOT NULL DEFAULT 'COMPLETED',
    transacted_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (transacted_at);

CREATE TABLE fin_transactions_2024 PARTITION OF fin_transactions
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE fin_transactions_2025 PARTITION OF fin_transactions
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE fin_transactions_future PARTITION OF fin_transactions
    FOR VALUES FROM ('2026-01-01') TO ('2099-01-01');

CREATE TABLE fin_loans (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id      UUID         NOT NULL REFERENCES fin_accounts(id),
    principal       NUMERIC(14,2) NOT NULL,
    interest_rate   NUMERIC(6,4) NOT NULL,
    term_months     INTEGER      NOT NULL,
    disbursed_at    TIMESTAMPTZ,
    maturity_date   DATE,
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION M: INTERACTIONS & CIVIC PARTICIPATION
-- ============================================================================

CREATE TABLE int_interactions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    org_id          UUID         REFERENCES org_organisations(id),
    service_id      UUID         REFERENCES srv_services(id),
    type            interaction_type NOT NULL,
    status          interaction_status NOT NULL DEFAULT 'OPEN',
    subject         VARCHAR(1024),
    description     TEXT,
    priority        notification_priority NOT NULL DEFAULT 'MEDIUM',
    reference_number VARCHAR(255) UNIQUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE int_interactions_2024 PARTITION OF int_interactions
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE int_interactions_2025 PARTITION OF int_interactions
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE int_interactions_future PARTITION OF int_interactions
    FOR VALUES FROM ('2026-01-01') TO ('2099-01-01');

CREATE TABLE int_messages (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    interaction_id  UUID         NOT NULL REFERENCES int_interactions(id) ON DELETE CASCADE,
    sender_human_id UUID         NOT NULL REFERENCES core_humans(id),
    body_text       TEXT         NOT NULL,
    attachments     JSONB        NOT NULL DEFAULT '[]',
    is_internal     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE int_escalations (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    interaction_id  UUID         NOT NULL REFERENCES int_interactions(id) ON DELETE CASCADE,
    from_org_id     UUID         REFERENCES org_organisations(id),
    to_org_id       UUID         NOT NULL REFERENCES org_organisations(id),
    reason          TEXT         NOT NULL,
    escalated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE int_petitions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id      UUID         NOT NULL REFERENCES core_humans(id),
    org_id          UUID         REFERENCES org_organisations(id),
    title           VARCHAR(1024) NOT NULL,
    body_html       TEXT         NOT NULL,
    target_signatures INTEGER    NOT NULL DEFAULT 1000,
    current_signatures INTEGER   NOT NULL DEFAULT 0,
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    deadline_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE int_petition_signatures (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    petition_id     UUID         NOT NULL REFERENCES int_petitions(id) ON DELETE CASCADE,
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    signed_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE(petition_id, human_id)
);

CREATE TABLE int_public_consultations (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id),
    title           VARCHAR(1024) NOT NULL,
    body_html       TEXT         NOT NULL,
    opens_at        TIMESTAMPTZ  NOT NULL,
    closes_at       TIMESTAMPTZ  NOT NULL,
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE int_consultation_responses (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultation_id UUID         NOT NULL REFERENCES int_public_consultations(id) ON DELETE CASCADE,
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    response_text   TEXT         NOT NULL,
    submitted_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION N: AI / UDRE (Universal Decision & Routing Engine)
-- ============================================================================

CREATE TABLE ai_conversations (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    title           VARCHAR(512),
    context_data    JSONB        NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_messages (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID         NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
    role            ai_role      NOT NULL,
    content         TEXT         NOT NULL,
    embedding       VECTOR(1536),
    token_count     INTEGER,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE ai_messages_2024 PARTITION OF ai_messages
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE ai_messages_2025 PARTITION OF ai_messages
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE ai_messages_future PARTITION OF ai_messages
    FOR VALUES FROM ('2026-01-01') TO ('2099-01-01');

CREATE TABLE ai_udre_queries (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id     UUID         REFERENCES ai_conversations(id),
    human_id            UUID         REFERENCES core_humans(id),
    raw_query           TEXT         NOT NULL,
    intent              udre_intent  NOT NULL DEFAULT 'FIND_SERVICE',
    intent_vector       VECTOR(1536),
    matched_service_id  UUID         REFERENCES srv_services(id),
    matched_journey_id  UUID         REFERENCES jrn_templates(id),
    matched_article_id  UUID         REFERENCES knw_articles(id),
    confidence_score    NUMERIC(5,4),
    was_helpful         BOOLEAN,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_recommendations (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    service_id      UUID         REFERENCES srv_services(id),
    article_id      UUID         REFERENCES knw_articles(id),
    reason          TEXT,
    score           NUMERIC(5,4),
    was_acted_on    BOOLEAN,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION O: OPPORTUNITIES (Jobs, Tenders, Grants, Scholarships)
-- ============================================================================

CREATE TABLE opp_opportunities (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID         NOT NULL REFERENCES org_organisations(id),
    category_id     UUID         NOT NULL REFERENCES tax_categories(id),
    title           VARCHAR(1024) NOT NULL,
    slug            VARCHAR(1024) NOT NULL UNIQUE,
    description_html TEXT        NOT NULL,
    eligibility     JSONB,
    value_amount    NUMERIC(16,2),
    currency        CHAR(3)      NOT NULL DEFAULT 'KES',
    opens_at        TIMESTAMPTZ,
    closes_at       TIMESTAMPTZ,
    publish_status  publish_status NOT NULL DEFAULT 'DRAFT',
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE opp_applications (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    opportunity_id  UUID         NOT NULL REFERENCES opp_opportunities(id) ON DELETE CASCADE,
    human_id        UUID         REFERENCES core_humans(id),
    org_id          UUID         REFERENCES org_organisations(id),
    status          application_status NOT NULL DEFAULT 'DRAFT',
    submitted_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION P: AUDIT, PROVENANCE & EVENT SOURCING
-- ============================================================================

CREATE TABLE sys_audit_logs (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id        UUID,
    actor_type      VARCHAR(64)  NOT NULL DEFAULT 'HUMAN',
    action          VARCHAR(255) NOT NULL,
    entity_table    VARCHAR(255) NOT NULL,
    entity_id       UUID         NOT NULL,
    old_values      JSONB,
    new_values      JSONB,
    ip_address      INET,
    user_agent      TEXT,
    session_id      UUID,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE sys_audit_logs_2024 PARTITION OF sys_audit_logs
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE sys_audit_logs_2025 PARTITION OF sys_audit_logs
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE sys_audit_logs_future PARTITION OF sys_audit_logs
    FOR VALUES FROM ('2026-01-01') TO ('2099-01-01');

CREATE TABLE sys_event_store (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    aggregate_type  VARCHAR(255) NOT NULL,
    aggregate_id    UUID         NOT NULL,
    event_type      VARCHAR(255) NOT NULL,
    event_version   INTEGER      NOT NULL DEFAULT 1,
    payload         JSONB        NOT NULL,
    metadata        JSONB        NOT NULL DEFAULT '{}',
    occurred_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (occurred_at);

CREATE TABLE sys_event_store_2024 PARTITION OF sys_event_store
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE sys_event_store_2025 PARTITION OF sys_event_store
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE sys_event_store_future PARTITION OF sys_event_store
    FOR VALUES FROM ('2026-01-01') TO ('2099-01-01');

CREATE TABLE sys_provenance_records (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_table        VARCHAR(255) NOT NULL,
    entity_id           UUID         NOT NULL,
    source_org_id       UUID         REFERENCES org_organisations(id),
    source_url          VARCHAR(1024),
    source_type         VARCHAR(128) NOT NULL,
    verification_hash   VARCHAR(512),
    freshness_tier      VARCHAR(64)  NOT NULL DEFAULT 'CURRENT',
    last_verified_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    next_review_at      TIMESTAMPTZ
);

-- ============================================================================
-- SECTION Q: OFFLINE SYNC & NOTIFICATIONS
-- ============================================================================

CREATE TABLE sys_offline_sync_queue (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    device_id       VARCHAR(255),
    operation_type  VARCHAR(128) NOT NULL,
    entity_table    VARCHAR(255) NOT NULL,
    entity_id       UUID,
    payload         JSONB        NOT NULL,
    vector_clock    JSONB        NOT NULL DEFAULT '{}',
    conflict_resolution VARCHAR(64) NOT NULL DEFAULT 'SERVER_WINS',
    status          VARCHAR(64)  NOT NULL DEFAULT 'PENDING',
    retry_count     INTEGER      NOT NULL DEFAULT 0,
    error_message   TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    processed_at    TIMESTAMPTZ
);

CREATE TABLE sys_notifications (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id),
    channel         notification_channel NOT NULL DEFAULT 'IN_APP',
    priority        notification_priority NOT NULL DEFAULT 'MEDIUM',
    type            VARCHAR(128) NOT NULL,
    title           VARCHAR(512) NOT NULL,
    body            TEXT         NOT NULL,
    action_url      VARCHAR(1024),
    metadata        JSONB        NOT NULL DEFAULT '{}',
    is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
    read_at         TIMESTAMPTZ,
    sent_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE sys_notifications_2024 PARTITION OF sys_notifications
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE sys_notifications_2025 PARTITION OF sys_notifications
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE sys_notifications_future PARTITION OF sys_notifications
    FOR VALUES FROM ('2026-01-01') TO ('2099-01-01');

CREATE TABLE sys_push_subscriptions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    endpoint        TEXT         NOT NULL,
    p256dh          TEXT         NOT NULL,
    auth_key        TEXT         NOT NULL,
    device_type     VARCHAR(64),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION R: PLATFORM CONTROL & CONFIGURATION
-- ============================================================================

CREATE TABLE sys_feature_flags (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    flag_key        VARCHAR(255) NOT NULL UNIQUE,
    description     TEXT,
    is_enabled      BOOLEAN      NOT NULL DEFAULT FALSE,
    rollout_percent INTEGER      NOT NULL DEFAULT 0,
    conditions      JSONB,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_translations (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_table    VARCHAR(255) NOT NULL,
    entity_id       UUID         NOT NULL,
    field_name      VARCHAR(255) NOT NULL,
    language_code   VARCHAR(10)  NOT NULL,
    translated_text TEXT         NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE(entity_table, entity_id, field_name, language_code)
);

CREATE TABLE sys_rate_limits (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID         REFERENCES core_humans(id),
    ip_address      INET,
    endpoint        VARCHAR(512) NOT NULL,
    request_count   INTEGER      NOT NULL DEFAULT 1,
    window_start    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION S: FUNCTIONS & TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all tables that have the column
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN
        SELECT table_name FROM information_schema.columns
        WHERE column_name = 'updated_at'
          AND table_schema = 'public'
    LOOP
        EXECUTE format('
            CREATE TRIGGER trg_%s_updated_at
            BEFORE UPDATE ON %I
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
        ', t, t);
    END LOOP;
END;
$$;

-- Audit log trigger function
CREATE OR REPLACE FUNCTION write_audit_log()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO sys_audit_logs (actor_type, action, entity_table, entity_id, old_values, new_values)
    VALUES (
        'SYSTEM',
        TG_OP,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        CASE WHEN TG_OP != 'INSERT' THEN row_to_json(OLD)::JSONB ELSE NULL END,
        CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW)::JSONB ELSE NULL END
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Apply audit triggers to high-value tables
CREATE TRIGGER trg_audit_jrn_instances
    AFTER INSERT OR UPDATE OR DELETE ON jrn_instances
    FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_audit_dom_land_transactions
    AFTER INSERT OR UPDATE OR DELETE ON dom_land_transactions
    FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_audit_fin_transactions
    AFTER INSERT OR UPDATE OR DELETE ON fin_transactions
    FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_audit_dom_legal_cases
    AFTER INSERT OR UPDATE OR DELETE ON dom_legal_cases
    FOR EACH ROW EXECUTE FUNCTION write_audit_log();

-- Materialised path update for tax_categories
CREATE OR REPLACE FUNCTION update_category_path()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.parent_id IS NULL THEN
        NEW.path = '/' || NEW.slug || '/';
        NEW.depth = 0;
    ELSE
        SELECT path || NEW.slug || '/', depth + 1
        INTO NEW.path, NEW.depth
        FROM tax_categories WHERE id = NEW.parent_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tax_categories_path
    BEFORE INSERT OR UPDATE ON tax_categories
    FOR EACH ROW EXECUTE FUNCTION update_category_path();

-- ============================================================================
-- SECTION T: INDEXES
-- ============================================================================

-- Taxonomy
CREATE INDEX idx_tax_categories_domain    ON tax_categories(domain_id);
CREATE INDEX idx_tax_categories_parent    ON tax_categories(parent_id);
CREATE INDEX idx_tax_categories_path      ON tax_categories USING gist(path gist_trgm_ops);

-- Geography
CREATE INDEX idx_loc_jurisdictions_parent ON loc_jurisdictions(parent_id);
CREATE INDEX idx_loc_jurisdictions_level  ON loc_jurisdictions(level);
CREATE INDEX idx_loc_jurisdictions_geom   ON loc_jurisdictions USING gist(boundary);
CREATE INDEX idx_loc_addresses_coords     ON loc_addresses USING gist(coordinates);
CREATE INDEX idx_loc_places_coords        ON loc_places USING gist(coordinates);

-- Identity
CREATE INDEX idx_core_humans_auth         ON core_humans(auth_provider_id);
CREATE INDEX idx_core_humans_phone        ON core_humans(phone_number);
CREATE INDEX idx_core_identities_human    ON core_identities(human_id);
CREATE INDEX idx_core_sessions_human      ON core_sessions(human_id);
CREATE INDEX idx_core_sessions_expires    ON core_sessions(expires_at);

-- Organisations
CREATE INDEX idx_org_organisations_type   ON org_organisations(type);
CREATE INDEX idx_org_organisations_country ON org_organisations(country_id);
CREATE INDEX idx_org_organisations_juris  ON org_organisations(jurisdiction_id);
CREATE INDEX idx_org_roles_human          ON org_roles(human_id);
CREATE INDEX idx_org_roles_org            ON org_roles(org_id);

-- Services
CREATE INDEX idx_srv_services_org         ON srv_services(org_id);
CREATE INDEX idx_srv_services_category    ON srv_services(category_id);
CREATE INDEX idx_srv_services_active      ON srv_services(is_active);

-- Journeys
CREATE INDEX idx_jrn_templates_service    ON jrn_templates(service_id);
CREATE INDEX idx_jrn_instances_human      ON jrn_instances(human_id);
CREATE INDEX idx_jrn_instances_state      ON jrn_instances(state);
CREATE INDEX idx_jrn_instances_template   ON jrn_instances(template_id);
CREATE INDEX idx_jrn_documents_instance   ON jrn_documents(instance_id);
CREATE INDEX idx_jrn_payments_instance    ON jrn_payments(instance_id);
CREATE INDEX idx_jrn_applications_status  ON jrn_applications(status);

-- Knowledge
CREATE INDEX idx_knw_laws_jurisdiction    ON knw_laws(jurisdiction_id);
CREATE INDEX idx_knw_articles_category    ON knw_articles(category_id);
CREATE INDEX idx_knw_articles_published   ON knw_articles(publish_status);
CREATE INDEX idx_knw_faqs_service         ON knw_faqs(service_id);

-- Publications
CREATE INDEX idx_pub_notices_org          ON pub_notices(org_id);
CREATE INDEX idx_pub_notices_published    ON pub_notices(publish_status);
CREATE INDEX idx_pub_notices_deadline     ON pub_notices(deadline_date);

-- Domain entities
CREATE INDEX idx_dom_legal_cases_court    ON dom_legal_cases(court_org_id);
CREATE INDEX idx_dom_legal_cases_status   ON dom_legal_cases(status);
CREATE INDEX idx_dom_health_records_human ON dom_health_records(human_id);
CREATE INDEX idx_dom_farms_owner          ON dom_farms(owner_human_id);
CREATE INDEX idx_dom_farms_geom           ON dom_farms USING gist(boundary);
CREATE INDEX idx_dom_land_parcels_geom    ON dom_land_parcels USING gist(boundary);
CREATE INDEX idx_dom_emergency_geom       ON dom_emergency_incidents USING gist(location);
CREATE INDEX idx_dom_vehicles_owner       ON dom_vehicles(owner_human_id);

-- Assets & Finance
CREATE INDEX idx_asset_ownership_human    ON asset_ownership(human_id);
CREATE INDEX idx_fin_accounts_human       ON fin_accounts(human_id);
CREATE INDEX idx_fin_transactions_account ON fin_transactions(account_id);

-- Interactions
CREATE INDEX idx_int_interactions_human   ON int_interactions(human_id);
CREATE INDEX idx_int_interactions_status  ON int_interactions(status);
CREATE INDEX idx_int_messages_interaction ON int_messages(interaction_id);

-- AI
CREATE INDEX idx_ai_conversations_human   ON ai_conversations(human_id);
CREATE INDEX idx_ai_messages_conversation ON ai_messages(conversation_id);
CREATE INDEX idx_ai_udre_intent           ON ai_udre_queries(intent);

-- System
CREATE INDEX idx_sys_audit_entity         ON sys_audit_logs(entity_table, entity_id);
CREATE INDEX idx_sys_event_aggregate      ON sys_event_store(aggregate_type, aggregate_id);
CREATE INDEX idx_sys_offline_status       ON sys_offline_sync_queue(status);
CREATE INDEX idx_sys_notifications_human  ON sys_notifications(human_id);
CREATE INDEX idx_sys_notifications_read   ON sys_notifications(is_read);

-- Vector (HNSW) indexes for semantic search
CREATE INDEX idx_vec_srv_services         ON srv_services USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_vec_knw_articles         ON knw_articles USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_vec_knw_laws             ON knw_laws USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_vec_jrn_templates        ON jrn_templates USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_vec_org_organisations    ON org_organisations USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_vec_opp_opportunities    ON opp_opportunities USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_vec_ai_messages          ON ai_messages USING hnsw (embedding vector_cosine_ops);

-- Full-text search indexes
CREATE INDEX idx_fts_srv_services         ON srv_services USING gin(to_tsvector('english', name || ' ' || COALESCE(description, '')));
CREATE INDEX idx_fts_knw_articles         ON knw_articles USING gin(to_tsvector('english', title || ' ' || COALESCE(plain_summary, '')));
CREATE INDEX idx_fts_org_organisations    ON org_organisations USING gin(to_tsvector('english', name || ' ' || COALESCE(description, '')));

-- ============================================================================
-- SECTION U: ROW-LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE core_humans          ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_identities      ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_households      ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_instances        ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_documents        ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_payments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE int_interactions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_health_records   ENABLE ROW LEVEL SECURITY;
ALTER TABLE fin_accounts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE fin_transactions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_notifications    ENABLE ROW LEVEL SECURITY;
ALTER TABLE sys_offline_sync_queue ENABLE ROW LEVEL SECURITY;

-- Citizens can only see their own records
CREATE POLICY pol_core_humans_self
    ON core_humans FOR ALL
    USING (id = current_setting('app.current_user_id', TRUE)::UUID);

CREATE POLICY pol_jrn_instances_self
    ON jrn_instances FOR ALL
    USING (human_id = current_setting('app.current_user_id', TRUE)::UUID);

CREATE POLICY pol_int_interactions_self
    ON int_interactions FOR ALL
    USING (human_id = current_setting('app.current_user_id', TRUE)::UUID);

CREATE POLICY pol_ai_conversations_self
    ON ai_conversations FOR ALL
    USING (human_id = current_setting('app.current_user_id', TRUE)::UUID);

CREATE POLICY pol_dom_health_records_self
    ON dom_health_records FOR ALL
    USING (human_id = current_setting('app.current_user_id', TRUE)::UUID);

CREATE POLICY pol_fin_accounts_self
    ON fin_accounts FOR ALL
    USING (human_id = current_setting('app.current_user_id', TRUE)::UUID);

CREATE POLICY pol_sys_notifications_self
    ON sys_notifications FOR ALL
    USING (human_id = current_setting('app.current_user_id', TRUE)::UUID);

CREATE POLICY pol_sys_offline_sync_self
    ON sys_offline_sync_queue FOR ALL
    USING (human_id = current_setting('app.current_user_id', TRUE)::UUID);

-- ============================================================================
-- SECTION V: MATERIALISED VIEWS
-- ============================================================================

CREATE MATERIALIZED VIEW mv_service_directory AS
SELECT
    s.id,
    s.name,
    s.slug,
    s.description,
    s.cost_type,
    s.cost_amount,
    s.channels,
    o.name AS org_name,
    o.type AS org_type,
    c.name AS category_name,
    c.path AS category_path,
    d.name AS domain_name,
    d.code AS domain_code
FROM srv_services s
JOIN org_organisations o ON s.org_id = o.id
JOIN tax_categories c ON s.category_id = c.id
JOIN tax_domains d ON c.domain_id = d.id
WHERE s.is_active = TRUE AND o.is_active = TRUE;

CREATE UNIQUE INDEX idx_mv_service_directory ON mv_service_directory(id);

CREATE MATERIALIZED VIEW mv_org_directory AS
SELECT
    o.id,
    o.name,
    o.slug,
    o.type,
    o.acronym,
    o.website_url,
    c.name AS category_name,
    j.name AS jurisdiction_name,
    j.level AS jurisdiction_level,
    co.name AS country_name
FROM org_organisations o
LEFT JOIN tax_categories c ON o.category_id = c.id
LEFT JOIN loc_jurisdictions j ON o.jurisdiction_id = j.id
LEFT JOIN loc_countries co ON o.country_id = co.id
WHERE o.is_active = TRUE;

CREATE UNIQUE INDEX idx_mv_org_directory ON mv_org_directory(id);

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
