-- ============================================================================
-- HAKI NAVIGATOR — DATABASE ARCHITECTURE CONSTITUTION (DAC)
-- Version 1.0 — Generated from Universal Attribute Catalogue (UAC) v1.0
-- ============================================================================
-- Stability Target : 50+ years
-- Jurisdiction     : Multi-jurisdiction (ISO 3166-1)
-- AI Readiness     : VECTOR(1536) HNSW on all navigable entities
-- Offline-First    : vector_clock JSONB in sys_offline_sync_queue
-- Partitioning     : High-volume tables partitioned by date range
-- RLS              : Row-Level Security on all citizen-sensitive tables
-- ============================================================================

-- ============================================================================
-- PART 1-A: EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";       -- UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";         -- Cryptographic functions
CREATE EXTENSION IF NOT EXISTS "pg_trgm";          -- Trigram similarity for fuzzy search
CREATE EXTENSION IF NOT EXISTS "unaccent";         -- Accent-insensitive search
CREATE EXTENSION IF NOT EXISTS "postgis";          -- Geospatial support
CREATE EXTENSION IF NOT EXISTS "vector";           -- pgvector: VECTOR type + HNSW indexes
CREATE EXTENSION IF NOT EXISTS "btree_gist";       -- GiST index for range exclusion
CREATE EXTENSION IF NOT EXISTS "pg_partman";       -- Partition management
CREATE EXTENSION IF NOT EXISTS "timescaledb";      -- Time-series hypertable support

-- ============================================================================
-- PART 1-B: ENUMS
-- (UAC → DAC: Primitive (Enum) attributes become PostgreSQL TYPE definitions)
-- ============================================================================

-- ── Core / System ────────────────────────────────────────────────────────────
CREATE TYPE entity_status AS ENUM (
  'DRAFT','ACTIVE','SUSPENDED','ARCHIVED','DELETED'
);
CREATE TYPE verification_status AS ENUM (
  'UNVERIFIED','PENDING_REVIEW','VERIFIED','REJECTED','EXPIRED'
);
CREATE TYPE publish_status AS ENUM (
  'DRAFT','PUBLISHED','UNPUBLISHED','SUPERSEDED'
);
CREATE TYPE review_status AS ENUM (
  'PENDING','UNDER_REVIEW','APPROVED','REJECTED','ESCALATED'
);
CREATE TYPE sensitivity_level AS ENUM (
  'PUBLIC','INTERNAL','CONFIDENTIAL','HIGHLY_SENSITIVE'
);
CREATE TYPE data_nature AS ENUM (
  'PRIMITIVE','REFERENCE','COLLECTION','RELATIONSHIP',
  'EVENT','DOCUMENT','MEASUREMENT','OBSERVATION'
);

-- ── Geography ─────────────────────────────────────────────────────────────────
CREATE TYPE admin_level AS ENUM (
  'GLOBAL','CONTINENTAL','NATIONAL','REGIONAL','COUNTY',
  'SUBCOUNTY','WARD','VILLAGE','LOCALITY','INSTITUTION'
);
CREATE TYPE location_type AS ENUM (
  'COUNTRY','STATE','PROVINCE','COUNTY','DISTRICT','MUNICIPALITY',
  'WARD','VILLAGE','TOWN','CITY','SUBURB','ESTATE','PLOT'
);

-- ── Organisation ──────────────────────────────────────────────────────────────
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
  'UTILITY_PROVIDER','TRANSPORT_OPERATOR','HOUSING_DEVELOPER',
  'PENSION_FUND','MICROFINANCE_INSTITUTION','DIGITAL_PLATFORM'
);

-- ── Service ───────────────────────────────────────────────────────────────────
CREATE TYPE service_channel AS ENUM (
  'IN_PERSON','ONLINE','MOBILE_APP','USSD','SMS','PHONE','POSTAL','AGENT','KIOSK'
);
CREATE TYPE service_cost_type AS ENUM (
  'FREE','FIXED_FEE','VARIABLE_FEE','MEANS_TESTED','SUBSIDISED','WAIVABLE'
);
CREATE TYPE document_requirement_type AS ENUM (
  'MANDATORY','CONDITIONAL','OPTIONAL','SUPPORTING'
);

-- ── Document ──────────────────────────────────────────────────────────────────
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
  'PHOTO','SIGNATURE','FINGERPRINT','BIOMETRIC_DATA',
  'SUPPORTING_EVIDENCE','CONTRACT','POWER_OF_ATTORNEY','WILL','OTHER'
);

-- ── Journey / Workflow ────────────────────────────────────────────────────────
CREATE TYPE journey_state AS ENUM (
  'NOT_STARTED','IN_PROGRESS','WAITING_ON_USER','WAITING_ON_AGENCY',
  'UNDER_REVIEW','APPROVED','REJECTED','COMPLETED','CANCELLED','EXPIRED'
);
CREATE TYPE step_type AS ENUM (
  'INFORMATION','FORM_INPUT','DOCUMENT_UPLOAD','PAYMENT','APPOINTMENT',
  'BIOMETRIC','VERIFICATION','DECISION','NOTIFICATION','COMPLETION','CONDITIONAL_BRANCH'
);
CREATE TYPE application_status AS ENUM (
  'DRAFT','SUBMITTED','ACKNOWLEDGED','UNDER_REVIEW','ADDITIONAL_INFO_REQUIRED',
  'APPROVED','REJECTED','APPEALED','WITHDRAWN','COMPLETED','DEFERRED'
);

-- ── Legal / Justice ───────────────────────────────────────────────────────────
CREATE TYPE case_type AS ENUM (
  'CIVIL','CRIMINAL','FAMILY','LAND','COMMERCIAL','CONSTITUTIONAL',
  'EMPLOYMENT','ENVIRONMENT','INTELLECTUAL_PROPERTY','SUCCESSION',
  'JUDICIAL_REVIEW','APPEAL','ARBITRATION','MEDIATION','TRIBUNAL',
  'ADMINISTRATIVE','ANTI_CORRUPTION','HUMAN_RIGHTS'
);
CREATE TYPE case_status AS ENUM (
  'FILED','ADMITTED','SERVED','HEARING_SCHEDULED','HEARING_IN_PROGRESS',
  'JUDGMENT_RESERVED','JUDGMENT_DELIVERED','APPEALED','CLOSED','WITHDRAWN',
  'STAYED','TRANSFERRED'
);
CREATE TYPE legal_aid_type AS ENUM (
  'FULL_REPRESENTATION','ADVICE_ONLY','DUTY_COUNSEL','PRO_BONO',
  'PARALEGAL','LEGAL_CLINIC','REMOTE_ASSISTANCE'
);
CREATE TYPE party_role AS ENUM (
  'PLAINTIFF','DEFENDANT','PETITIONER','RESPONDENT','APPELLANT',
  'APPLICANT','WITNESS','INTERESTED_PARTY','AMICUS_CURIAE','GUARDIAN_AD_LITEM'
);

-- ── Health ────────────────────────────────────────────────────────────────────
CREATE TYPE facility_level AS ENUM (
  'LEVEL_1_COMMUNITY','LEVEL_2_DISPENSARY','LEVEL_3_HEALTH_CENTRE',
  'LEVEL_4_SUBCOUNTY_HOSPITAL','LEVEL_5_COUNTY_REFERRAL',
  'LEVEL_6_NATIONAL_REFERRAL','PRIVATE_CLINIC','SPECIALIST_CENTRE'
);
CREATE TYPE appointment_status AS ENUM (
  'REQUESTED','CONFIRMED','RESCHEDULED','CANCELLED','ATTENDED','NO_SHOW','WAITING'
);
CREATE TYPE health_record_type AS ENUM (
  'CONSULTATION','DIAGNOSIS','PRESCRIPTION','PROCEDURE','VACCINATION',
  'SCREENING','REFERRAL','DISCHARGE_SUMMARY','LAB_RESULT','IMAGING',
  'MENTAL_HEALTH','DENTAL','ANTENATAL','POSTNATAL','NUTRITION'
);
CREATE TYPE insurance_claim_status AS ENUM (
  'SUBMITTED','UNDER_REVIEW','APPROVED','PARTIALLY_APPROVED',
  'REJECTED','APPEALED','PAID','CLOSED'
);

-- ── Education ─────────────────────────────────────────────────────────────────
CREATE TYPE education_level AS ENUM (
  'EARLY_CHILDHOOD','PRIMARY','LOWER_SECONDARY','UPPER_SECONDARY',
  'CERTIFICATE','DIPLOMA','DEGREE','MASTERS','PHD','PROFESSIONAL',
  'VOCATIONAL','ADULT_LITERACY','SPECIAL_NEEDS','CONTINUING_EDUCATION'
);
CREATE TYPE admission_status AS ENUM (
  'APPLIED','SHORTLISTED','OFFERED','ACCEPTED','ENROLLED',
  'DEFERRED','REJECTED','WITHDRAWN','GRADUATED','DISCONTINUED'
);
CREATE TYPE exam_status AS ENUM (
  'REGISTERED','SITTING','MARKED','RESULTS_RELEASED','APPEALED','CERTIFIED','WITHHELD'
);
CREATE TYPE scholarship_status AS ENUM (
  'OPEN','APPLIED','SHORTLISTED','AWARDED','ACTIVE','SUSPENDED','COMPLETED','TERMINATED'
);

-- ── Business ──────────────────────────────────────────────────────────────────
CREATE TYPE business_type AS ENUM (
  'SOLE_PROPRIETORSHIP','PARTNERSHIP','LIMITED_LIABILITY_COMPANY',
  'PUBLIC_LIMITED_COMPANY','COOPERATIVE','SACCO','TRUST','FOUNDATION',
  'BRANCH_OFFICE','REPRESENTATIVE_OFFICE','JOINT_VENTURE','HOLDING_COMPANY'
);
CREATE TYPE licence_status AS ENUM (
  'APPLIED','UNDER_REVIEW','APPROVED','ISSUED','SUSPENDED',
  'REVOKED','EXPIRED','RENEWED','CANCELLED'
);
CREATE TYPE tax_obligation_type AS ENUM (
  'INCOME_TAX','VAT','PAYE','WITHHOLDING_TAX','EXCISE_DUTY',
  'CUSTOMS_DUTY','STAMP_DUTY','CAPITAL_GAINS_TAX','TURNOVER_TAX',
  'DIGITAL_SERVICE_TAX','MINIMUM_TAX','ADVANCE_TAX'
);
CREATE TYPE tender_status AS ENUM (
  'OPEN','CLOSED','EVALUATION','AWARDED','CANCELLED','SUSPENDED','COMPLETED'
);

-- ── Land & Housing ────────────────────────────────────────────────────────────
CREATE TYPE land_tenure_type AS ENUM (
  'FREEHOLD','LEASEHOLD','CUSTOMARY','COMMUNITY','GOVERNMENT',
  'TRUST_LAND','FOREST_RESERVE','PROTECTED_AREA','RIPARIAN','ROAD_RESERVE'
);
CREATE TYPE land_use_type AS ENUM (
  'RESIDENTIAL','COMMERCIAL','INDUSTRIAL','AGRICULTURAL','INSTITUTIONAL',
  'RECREATIONAL','CONSERVATION','MIXED_USE','TRANSPORT_CORRIDOR','UTILITY'
);
CREATE TYPE land_transaction_type AS ENUM (
  'SALE','TRANSFER','LEASE','SUBLEASE','MORTGAGE','CHARGE',
  'EASEMENT','CAVEAT','CAUTION','DISCHARGE','SUBDIVISION','AMALGAMATION'
);
CREATE TYPE building_type AS ENUM (
  'RESIDENTIAL_SINGLE','RESIDENTIAL_MULTI','COMMERCIAL','INDUSTRIAL',
  'INSTITUTIONAL','MIXED_USE','TEMPORARY','INFORMAL','HERITAGE'
);
CREATE TYPE planning_status AS ENUM (
  'APPLIED','UNDER_REVIEW','APPROVED','REJECTED','APPEALED',
  'EXPIRED','IMPLEMENTED','REVOKED','CONDITIONAL_APPROVAL'
);

-- ── Transport ─────────────────────────────────────────────────────────────────
CREATE TYPE vehicle_type AS ENUM (
  'PRIVATE_CAR','MOTORCYCLE','MATATU','BUS','LORRY','TRAILER',
  'TRACTOR','BICYCLE','ELECTRIC_VEHICLE','BOAT','AIRCRAFT',
  'THREE_WHEELER','AMBULANCE','FIRE_ENGINE','POLICE_VEHICLE'
);
CREATE TYPE transport_mode AS ENUM (
  'ROAD','RAIL','AIR','WATER','PIPELINE','CABLE','WALKING'
);
CREATE TYPE licence_class AS ENUM (
  'A','B','C','D','E','F','G','H','PSV','HGV','MOTORCYCLE','SPECIAL'
);
CREATE TYPE vehicle_inspection_status AS ENUM (
  'PASSED','FAILED','CONDITIONAL_PASS','EXPIRED','PENDING'
);

-- ── Environment ───────────────────────────────────────────────────────────────
CREATE TYPE environmental_permit_type AS ENUM (
  'EIA','NEMA_LICENCE','WATER_ABSTRACTION','EFFLUENT_DISCHARGE',
  'MINING_LICENCE','QUARRYING','FORESTRY','WILDLIFE','FISHING',
  'CARBON_CREDIT','AIR_EMISSION','NOISE_PERMIT','WASTE_MANAGEMENT'
);
CREATE TYPE natural_resource_type AS ENUM (
  'WATER','FOREST','MINERAL','WILDLIFE','FISHERY','LAND','AIR',
  'ENERGY','GEOTHERMAL','SOLAR','WIND','TIDAL'
);
CREATE TYPE environmental_compliance_status AS ENUM (
  'COMPLIANT','NON_COMPLIANT','UNDER_INVESTIGATION','REMEDIATION',
  'SUSPENDED','REVOKED','PENDING_REVIEW'
);

-- ── Agriculture ───────────────────────────────────────────────────────────────
CREATE TYPE crop_type AS ENUM (
  'CEREAL','LEGUME','ROOT_TUBER','VEGETABLE','FRUIT','CASH_CROP',
  'FODDER','TREE_CROP','SPICE','FLOWER','MUSHROOM','AQUATIC','INDUSTRIAL'
);
CREATE TYPE livestock_type AS ENUM (
  'CATTLE','SHEEP','GOAT','PIG','POULTRY','RABBIT','FISH',
  'BEE','CAMEL','DONKEY','HORSE','OSTRICH','CROCODILE'
);
CREATE TYPE farming_system AS ENUM (
  'SUBSISTENCE','SMALLHOLDER','COMMERCIAL','ORGANIC','IRRIGATED',
  'RAIN_FED','GREENHOUSE','AQUACULTURE','AGROFORESTRY','MIXED',
  'PRECISION','HYDROPONICS','VERTICAL'
);

-- ── Culture & Heritage ────────────────────────────────────────────────────────
CREATE TYPE heritage_type AS ENUM (
  'MONUMENT','MUSEUM','SITE','LANDSCAPE','INTANGIBLE','ARCHIVE',
  'LIBRARY','CULTURAL_CENTRE','RELIGIOUS_SITE','NATURAL_HERITAGE',
  'UNDERWATER','INDUSTRIAL_HERITAGE'
);
CREATE TYPE media_type AS ENUM (
  'NEWSPAPER','MAGAZINE','TELEVISION','RADIO','ONLINE_NEWS',
  'PODCAST','SOCIAL_MEDIA','GOVERNMENT_GAZETTE','ACADEMIC_JOURNAL',
  'DOCUMENTARY','FILM','MUSIC','BOOK'
);

-- ── Emergency & Safety ────────────────────────────────────────────────────────
CREATE TYPE emergency_type AS ENUM (
  'MEDICAL','FIRE','SECURITY','NATURAL_DISASTER','ACCIDENT',
  'CHEMICAL_SPILL','MISSING_PERSON','DOMESTIC_VIOLENCE','MENTAL_HEALTH',
  'CHILD_ABUSE','HUMAN_TRAFFICKING','TERRORISM','CIVIL_UNREST',
  'FLOOD','DROUGHT','EARTHQUAKE','LANDSLIDE','PANDEMIC'
);
CREATE TYPE emergency_status AS ENUM (
  'REPORTED','DISPATCHED','ON_SCENE','CONTAINED','RESOLVED','REFERRED','CLOSED','ESCALATED'
);
CREATE TYPE severity_level AS ENUM (
  'LOW','MEDIUM','HIGH','CRITICAL','CATASTROPHIC'
);

-- ── International ─────────────────────────────────────────────────────────────
CREATE TYPE visa_type AS ENUM (
  'TOURIST','BUSINESS','STUDENT','WORK','TRANSIT','DIPLOMATIC',
  'REFUGEE','ASYLUM','FAMILY_REUNIFICATION','INVESTOR','RETIREMENT'
);
CREATE TYPE permit_class AS ENUM (
  'CLASS_G','CLASS_I','CLASS_K','CLASS_M','SPECIAL_PASS',
  'STUDENT_PASS','DEPENDENT_PASS','INVESTOR_PERMIT'
);

-- ── Finance ───────────────────────────────────────────────────────────────────
CREATE TYPE financial_product_type AS ENUM (
  'SAVINGS_ACCOUNT','CURRENT_ACCOUNT','FIXED_DEPOSIT','LOAN',
  'MORTGAGE','INSURANCE_LIFE','INSURANCE_HEALTH','INSURANCE_PROPERTY',
  'INSURANCE_VEHICLE','PENSION','UNIT_TRUST','BOND','EQUITY','FOREX',
  'MOBILE_WALLET','SACCO_SHARE','MICROFINANCE_LOAN','OVERDRAFT'
);
CREATE TYPE payment_method AS ENUM (
  'MPESA','AIRTEL_MONEY','T_KASH','BANK_TRANSFER','CARD_DEBIT',
  'CARD_CREDIT','CASH','CHEQUE','RTGS','EFT','CRYPTO','VOUCHER',
  'DIRECT_DEBIT','STANDING_ORDER'
);
CREATE TYPE payment_status AS ENUM (
  'INITIATED','PENDING','PROCESSING','COMPLETED','FAILED',
  'REVERSED','REFUNDED','DISPUTED','EXPIRED'
);

-- ── Asset ─────────────────────────────────────────────────────────────────────
CREATE TYPE asset_type AS ENUM (
  'REAL_ESTATE','VEHICLE','FINANCIAL_INSTRUMENT','INTELLECTUAL_PROPERTY',
  'BUSINESS_EQUITY','LIVESTOCK','EQUIPMENT','CROP_STANDING','WATER_RIGHT',
  'MINERAL_RIGHT','FISHING_RIGHT','CARBON_CREDIT','DIGITAL_ASSET','ART'
);

-- ── Interaction / Civic ───────────────────────────────────────────────────────
CREATE TYPE interaction_type AS ENUM (
  'INQUIRY','COMPLAINT','FEEDBACK','PETITION','APPEAL','DISPUTE',
  'EMERGENCY_SOS','CONSULTATION','REPORT','WHISTLE_BLOW','SUGGESTION',
  'COMPLIMENT','FREEDOM_OF_INFORMATION','OMBUDSMAN_REFERRAL'
);
CREATE TYPE interaction_status AS ENUM (
  'OPEN','ACKNOWLEDGED','IN_PROGRESS','AWAITING_RESPONSE',
  'RESOLVED','CLOSED','ESCALATED','WITHDRAWN','REOPENED'
);

-- ── AI / UDRE ─────────────────────────────────────────────────────────────────
CREATE TYPE ai_role AS ENUM (
  'USER','ASSISTANT','SYSTEM','FUNCTION','TOOL'
);
CREATE TYPE udre_intent AS ENUM (
  'FIND_SERVICE','START_JOURNEY','CHECK_STATUS','GET_INFORMATION',
  'FIND_ORGANISATION','REPORT_ISSUE','GET_LEGAL_ADVICE','EMERGENCY',
  'FIND_OPPORTUNITY','TRACK_PAYMENT','BOOK_APPOINTMENT','GENERAL_QUERY'
);

-- ── Notification ──────────────────────────────────────────────────────────────
CREATE TYPE notification_channel AS ENUM (
  'IN_APP','EMAIL','SMS','PUSH','WHATSAPP','USSD','IVR'
);
CREATE TYPE notification_priority AS ENUM (
  'LOW','MEDIUM','HIGH','CRITICAL','EMERGENCY'
);

-- ============================================================================
-- PART 1-C: TAXONOMY SPINE
-- (UAC-CORE-ID-001 through UAC-CORE-GOV-004 applied to all taxonomy entities)
-- ============================================================================

CREATE TABLE tax_domains (
    id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    code        VARCHAR(10)   NOT NULL UNIQUE,          -- e.g. D01, D02
    name        VARCHAR(512)  NOT NULL,
    description TEXT,
    icon_name   VARCHAR(128),
    sort_order  INTEGER       NOT NULL DEFAULT 0,
    is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE tax_domains IS
  'The 20 civilisational domains. Structurally immutable — new domains are rows, never new tables.';

CREATE TABLE tax_categories (
    id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain_id   UUID          NOT NULL REFERENCES tax_domains(id) ON DELETE CASCADE,
    parent_id   UUID          REFERENCES tax_categories(id) ON DELETE CASCADE,
    slug        VARCHAR(1024) NOT NULL UNIQUE,
    name        VARCHAR(512)  NOT NULL,
    description TEXT,
    icon_name   VARCHAR(128),
    sort_order  INTEGER       NOT NULL DEFAULT 0,
    depth       INTEGER       NOT NULL DEFAULT 0,
    path        TEXT,                                   -- materialised path e.g. '/d01/civil-reg/birth/'
    is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE tax_categories IS
  'Unlimited-depth category hierarchy. New departments, services, or sub-domains = new rows, never new tables.';

CREATE TABLE tax_tags (
    id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug       VARCHAR(512)  NOT NULL UNIQUE,
    name       VARCHAR(512)  NOT NULL,
    created_at TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 1-D: GEOGRAPHY
-- (UAC-GEO-LOC-*, UAC-GEO-JUR-*)
-- ============================================================================

CREATE TABLE loc_countries (
    id             UUID       PRIMARY KEY DEFAULT uuid_generate_v4(),
    iso2           CHAR(2)    NOT NULL UNIQUE,
    iso3           CHAR(3)    NOT NULL UNIQUE,
    name           VARCHAR(512) NOT NULL,
    currency_code  CHAR(3)    NOT NULL DEFAULT 'KES',
    phone_prefix   VARCHAR(10),
    capital_city   VARCHAR(255),
    is_active      BOOLEAN    NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE loc_jurisdictions (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    country_id      UUID          NOT NULL REFERENCES loc_countries(id),
    parent_id       UUID          REFERENCES loc_jurisdictions(id) ON DELETE CASCADE,
    level           admin_level   NOT NULL,
    type            location_type NOT NULL,
    code            VARCHAR(64)   NOT NULL UNIQUE,
    name            VARCHAR(512)  NOT NULL,
    boundary        GEOMETRY(MultiPolygon, 4326),
    centroid        GEOMETRY(Point, 4326),
    population      BIGINT,
    area_km2        NUMERIC(12,4),
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE loc_addresses (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID          REFERENCES loc_jurisdictions(id),
    line1           VARCHAR(512),
    line2           VARCHAR(512),
    town            VARCHAR(255),
    county          VARCHAR(255),
    postal_code     VARCHAR(20),
    country_id      UUID          REFERENCES loc_countries(id),
    coordinates     GEOMETRY(Point, 4326),
    plus_code       VARCHAR(20),
    what3words      VARCHAR(128),
    is_verified     BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE loc_places (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID          REFERENCES loc_jurisdictions(id),
    address_id      UUID          REFERENCES loc_addresses(id),
    category_id     UUID          REFERENCES tax_categories(id),
    name            VARCHAR(512)  NOT NULL,
    place_type      VARCHAR(128)  NOT NULL,
    coordinates     GEOMETRY(Point, 4326),
    is_verified     BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 1-E: CORE IDENTITY
-- (UAC-HUM-PER-*, UAC-HUM-ID-*, UAC-FAM-HOU-*, UAC-FAM-REL-*)
-- ============================================================================

CREATE TABLE core_humans (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_provider_id    VARCHAR(512)  UNIQUE,
    full_legal_name     VARCHAR(512)  NOT NULL,
    preferred_name      VARCHAR(255),
    date_of_birth       DATE,
    place_of_birth_id   UUID          REFERENCES loc_jurisdictions(id),
    gender_identity     VARCHAR(64),
    primary_nationality CHAR(2)       REFERENCES loc_countries(iso2),
    spoken_languages    TEXT[]        NOT NULL DEFAULT '{}',
    date_of_death       DATE,
    phone_number        VARCHAR(30),
    email               VARCHAR(512),
    address_id          UUID          REFERENCES loc_addresses(id),
    jurisdiction_id     UUID          REFERENCES loc_jurisdictions(id),
    is_verified         BOOLEAN       NOT NULL DEFAULT FALSE,
    status              entity_status NOT NULL DEFAULT 'ACTIVE',
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE core_humans IS
  'Every individual navigating the system. The central entity of the entire platform.';

CREATE TABLE core_identities (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    id_type         document_type NOT NULL,
    id_number       VARCHAR(255)  NOT NULL,
    issuing_country CHAR(2)       REFERENCES loc_countries(iso2),
    issuing_org_id  UUID,                               -- FK added after org table
    issued_date     DATE,
    expiry_date     DATE,
    is_primary      BOOLEAN       NOT NULL DEFAULT FALSE,
    UNIQUE(human_id, id_type, id_number)
);

CREATE TABLE core_households (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    designation     VARCHAR(512),
    address_id      UUID          REFERENCES loc_addresses(id),
    jurisdiction_id UUID          REFERENCES loc_jurisdictions(id),
    household_size  INTEGER       NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE core_household_members (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    household_id    UUID          NOT NULL REFERENCES core_households(id) ON DELETE CASCADE,
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    relationship    VARCHAR(128)  NOT NULL,
    is_head         BOOLEAN       NOT NULL DEFAULT FALSE,
    is_legal        BOOLEAN       NOT NULL DEFAULT FALSE,
    joined_at       DATE,
    left_at         DATE,
    UNIQUE(household_id, human_id)
);

CREATE TABLE core_relationships (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_human_id UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    target_human_id UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    relationship_type VARCHAR(128) NOT NULL,
    is_legal        BOOLEAN       NOT NULL DEFAULT FALSE,
    effective_from  DATE,
    effective_to    DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE(source_human_id, target_human_id, relationship_type)
);

CREATE TABLE core_contacts (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          REFERENCES core_humans(id),
    org_id          UUID,                               -- FK added after org table
    contact_type    VARCHAR(64)   NOT NULL,
    value           VARCHAR(512)  NOT NULL,
    label           VARCHAR(255),
    is_primary      BOOLEAN       NOT NULL DEFAULT FALSE,
    is_verified     BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE core_sessions (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    token_hash      VARCHAR(512)  NOT NULL UNIQUE,
    device_info     JSONB,
    ip_address      INET,
    user_agent      TEXT,
    expires_at      TIMESTAMPTZ   NOT NULL,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE core_biometrics (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    biometric_type  VARCHAR(64)   NOT NULL,             -- FINGERPRINT, FACE, IRIS, VOICE
    template_hash   VARCHAR(512)  NOT NULL,             -- Never store raw biometric
    captured_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ
);
COMMENT ON TABLE core_biometrics IS
  'Only hashed templates stored — raw biometric data MUST NOT be persisted.';
-- ============================================================================
-- PART 2-A: ORGANISATIONS
-- (UAC-ORG-COR-*, UAC-ORG-STR-*, UAC-GOV-ENT-*, UAC-GOV-OFF-*)
-- ============================================================================

CREATE TABLE org_organisations (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id           UUID          REFERENCES org_organisations(id),
    ultimate_parent_id  UUID          REFERENCES org_organisations(id),
    country_id          UUID          NOT NULL REFERENCES loc_countries(id),
    jurisdiction_id     UUID          REFERENCES loc_jurisdictions(id),
    address_id          UUID          REFERENCES loc_addresses(id),
    category_id         UUID          REFERENCES tax_categories(id),
    type                org_type      NOT NULL,
    legal_name          VARCHAR(512)  NOT NULL,
    slug                VARCHAR(512)  NOT NULL UNIQUE,
    acronym             VARCHAR(64),
    registration_number VARCHAR(255),
    date_of_incorporation DATE,
    primary_industry    VARCHAR(255),
    operating_status    entity_status NOT NULL DEFAULT 'ACTIVE',
    website_url         VARCHAR(1024),
    logo_url            VARCHAR(1024),
    description         TEXT,
    mandate_description TEXT,                           -- UAC-GOV-ENT-003
    level_of_government VARCHAR(64),                    -- UAC-GOV-ENT-002
    verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE org_organisations IS
  'All organisations of every type — government, private, NGO, hospital, school, court, embassy. One table, typed by org_type.';

-- Deferred FK from core_identities
ALTER TABLE core_identities
    ADD CONSTRAINT fk_core_identities_issuing_org
    FOREIGN KEY (issuing_org_id) REFERENCES org_organisations(id);

-- Deferred FK from core_contacts
ALTER TABLE core_contacts
    ADD CONSTRAINT fk_core_contacts_org
    FOREIGN KEY (org_id) REFERENCES org_organisations(id);

CREATE TABLE org_departments (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    parent_id       UUID          REFERENCES org_departments(id),
    name            VARCHAR(512)  NOT NULL,
    code            VARCHAR(64),
    mandate         TEXT,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE org_roles (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    department_id   UUID          REFERENCES org_departments(id),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    role_title      VARCHAR(255)  NOT NULL,
    permissions     JSONB         NOT NULL DEFAULT '{}',
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    start_date      DATE,
    end_date        DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE org_public_offices (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    office_title    VARCHAR(512)  NOT NULL,
    current_holder  UUID          REFERENCES core_humans(id),
    term_limit_years INTEGER,
    term_start      DATE,
    term_end        DATE,
    enabling_law_id UUID,                               -- FK added after knw_laws
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE org_contacts (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    department_id   UUID          REFERENCES org_departments(id),
    contact_type    VARCHAR(64)   NOT NULL,
    value           VARCHAR(512)  NOT NULL,
    label           VARCHAR(255),
    is_primary      BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE org_operating_hours (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    department_id   UUID          REFERENCES org_departments(id),
    day_of_week     SMALLINT      NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    open_time       TIME,
    close_time      TIME,
    is_closed       BOOLEAN       NOT NULL DEFAULT FALSE,
    notes           TEXT
);

CREATE TABLE org_certifications (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    cert_name       VARCHAR(512)  NOT NULL,
    issuing_body    VARCHAR(512),
    cert_number     VARCHAR(255),
    issued_date     DATE,
    expiry_date     DATE,
    status          licence_status NOT NULL DEFAULT 'ISSUED',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE org_beneficial_owners (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    owner_human_id  UUID          REFERENCES core_humans(id),
    owner_org_id    UUID          REFERENCES org_organisations(id),
    ownership_pct   NUMERIC(7,4)  NOT NULL DEFAULT 0,
    is_ultimate     BOOLEAN       NOT NULL DEFAULT FALSE,
    effective_from  DATE,
    effective_to    DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 2-B: UNIVERSAL SERVICE MODEL
-- (UAC-SRV-DEF-*, UAC-SRV-REQ-*)
-- ============================================================================

CREATE TABLE srv_services (
    id                      UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id                  UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    department_id           UUID          REFERENCES org_departments(id),
    category_id             UUID          NOT NULL REFERENCES tax_categories(id),
    name                    VARCHAR(512)  NOT NULL,
    slug                    VARCHAR(512)  NOT NULL UNIQUE,
    description             TEXT,
    plain_language_summary  TEXT,
    eligibility_rules       JSONB,
    required_documents      JSONB,
    cost_type               service_cost_type NOT NULL DEFAULT 'FREE',
    cost_amount             NUMERIC(12,2),
    cost_currency           CHAR(3)       NOT NULL DEFAULT 'KES',
    processing_time_days    INTEGER,
    channels                service_channel[] NOT NULL DEFAULT '{}',
    online_url              VARCHAR(1024),
    is_active               BOOLEAN       NOT NULL DEFAULT TRUE,
    embedding               VECTOR(1536),
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE srv_services IS
  'Every public and private service. New services = new rows, never new tables.';

CREATE TABLE srv_service_tags (
    service_id  UUID NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES tax_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (service_id, tag_id)
);

CREATE TABLE srv_service_locations (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID          NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    jurisdiction_id UUID          NOT NULL REFERENCES loc_jurisdictions(id),
    address_id      UUID          REFERENCES loc_addresses(id),
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE
);

CREATE TABLE srv_eligibility_criteria (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID          NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    criterion_key   VARCHAR(255)  NOT NULL,
    criterion_label VARCHAR(512)  NOT NULL,
    criterion_type  VARCHAR(64)   NOT NULL,
    operator        VARCHAR(32)   NOT NULL,
    value           JSONB         NOT NULL,
    is_mandatory    BOOLEAN       NOT NULL DEFAULT TRUE
);

CREATE TABLE srv_required_documents (
    id               UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id       UUID          NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    document_type    document_type NOT NULL,
    label            VARCHAR(512)  NOT NULL,
    requirement_type document_requirement_type NOT NULL DEFAULT 'MANDATORY',
    condition_rule   JSONB,
    notes            TEXT
);

CREATE TABLE srv_fees (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID          NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    fee_name        VARCHAR(512)  NOT NULL,
    amount          NUMERIC(12,2) NOT NULL,
    currency        CHAR(3)       NOT NULL DEFAULT 'KES',
    is_waivable     BOOLEAN       NOT NULL DEFAULT FALSE,
    waiver_criteria JSONB
);

CREATE TABLE srv_service_versions (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID          NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    version_number  INTEGER       NOT NULL,
    snapshot        JSONB         NOT NULL,
    changed_by      UUID          REFERENCES core_humans(id),
    changed_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 2-C: JOURNEYS & WORKFLOWS
-- (UAC-WRK-TPL-*, UAC-WRK-INS-*)
-- ============================================================================

CREATE TABLE jrn_templates (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID          NOT NULL REFERENCES srv_services(id) ON DELETE CASCADE,
    name            VARCHAR(512)  NOT NULL,
    version         INTEGER       NOT NULL DEFAULT 1,
    schema_payload  JSONB         NOT NULL,
    estimated_days  INTEGER,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_nodes (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id     UUID          NOT NULL REFERENCES jrn_templates(id) ON DELETE CASCADE,
    node_key        VARCHAR(255)  NOT NULL,
    step_type       step_type     NOT NULL,
    title           VARCHAR(512)  NOT NULL,
    instructions    TEXT,
    form_schema     JSONB,
    conditions      JSONB,
    sort_order      INTEGER       NOT NULL DEFAULT 0,
    UNIQUE(template_id, node_key)
);

CREATE TABLE jrn_edges (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id     UUID          NOT NULL REFERENCES jrn_templates(id) ON DELETE CASCADE,
    from_node_id    UUID          NOT NULL REFERENCES jrn_nodes(id) ON DELETE CASCADE,
    to_node_id      UUID          NOT NULL REFERENCES jrn_nodes(id) ON DELETE CASCADE,
    condition       JSONB
);

CREATE TABLE jrn_instances (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id         UUID          NOT NULL REFERENCES jrn_templates(id),
    human_id            UUID          NOT NULL REFERENCES core_humans(id),
    state               journey_state NOT NULL DEFAULT 'NOT_STARTED',
    current_node_id     UUID          REFERENCES jrn_nodes(id),
    context_data        JSONB         NOT NULL DEFAULT '{}',
    reference_number    VARCHAR(255)  UNIQUE,
    started_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ,
    deadline_at         TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (started_at);

CREATE TABLE jrn_instances_2024 PARTITION OF jrn_instances FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE jrn_instances_2025 PARTITION OF jrn_instances FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE jrn_instances_2026 PARTITION OF jrn_instances FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE jrn_instances_2027 PARTITION OF jrn_instances FOR VALUES FROM ('2027-01-01') TO ('2028-01-01');
CREATE TABLE jrn_instances_future PARTITION OF jrn_instances FOR VALUES FROM ('2028-01-01') TO ('2099-01-01');

CREATE TABLE jrn_step_responses (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id     UUID          NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    node_id         UUID          NOT NULL REFERENCES jrn_nodes(id),
    response_data   JSONB         NOT NULL DEFAULT '{}',
    completed_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_documents (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id         UUID          NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    document_type       document_type NOT NULL,
    file_name           VARCHAR(512),
    storage_path        VARCHAR(1024) NOT NULL,
    file_size_bytes     BIGINT,
    mime_type           VARCHAR(128),
    verification_status verification_status NOT NULL DEFAULT 'UNVERIFIED',
    verified_by         UUID          REFERENCES core_humans(id),
    verified_at         TIMESTAMPTZ,
    uploaded_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_payments (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id         UUID          NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    fee_id              UUID          REFERENCES srv_fees(id),
    amount              NUMERIC(12,2) NOT NULL,
    currency            CHAR(3)       NOT NULL DEFAULT 'KES',
    payment_method      payment_method NOT NULL,
    transaction_ref     VARCHAR(255)  UNIQUE,
    status              payment_status NOT NULL DEFAULT 'INITIATED',
    initiated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ
);

CREATE TABLE jrn_appointments (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id     UUID          NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    location_id     UUID          REFERENCES loc_places(id),
    scheduled_at    TIMESTAMPTZ   NOT NULL,
    duration_mins   INTEGER       NOT NULL DEFAULT 30,
    status          appointment_status NOT NULL DEFAULT 'REQUESTED',
    notes           TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_applications (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id     UUID          NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    application_ref VARCHAR(255)  UNIQUE,
    status          application_status NOT NULL DEFAULT 'DRAFT',
    submitted_at    TIMESTAMPTZ,
    decided_at      TIMESTAMPTZ,
    decision_notes  TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE jrn_reminders (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_id     UUID          NOT NULL REFERENCES jrn_instances(id) ON DELETE CASCADE,
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    remind_at       TIMESTAMPTZ   NOT NULL,
    channel         notification_channel NOT NULL DEFAULT 'IN_APP',
    message         TEXT,
    is_sent         BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 2-D: KNOWLEDGE BASE
-- (UAC-KNW-DOC-*)
-- ============================================================================

CREATE TABLE knw_laws (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id     UUID          NOT NULL REFERENCES loc_jurisdictions(id),
    category_id         UUID          REFERENCES tax_categories(id),
    title               VARCHAR(1024) NOT NULL,
    slug                VARCHAR(1024) NOT NULL UNIQUE,
    citation            VARCHAR(512),
    year_enacted        INTEGER,
    year_amended        INTEGER,
    full_text_html      TEXT,
    plain_summary       TEXT,
    source_url          VARCHAR(1024),
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Deferred FK from org_public_offices
ALTER TABLE org_public_offices
    ADD CONSTRAINT fk_org_public_offices_law
    FOREIGN KEY (enabling_law_id) REFERENCES knw_laws(id);

CREATE TABLE knw_law_sections (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    law_id          UUID          NOT NULL REFERENCES knw_laws(id) ON DELETE CASCADE,
    section_number  VARCHAR(64)   NOT NULL,
    title           VARCHAR(512),
    content_html    TEXT          NOT NULL,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_regulations (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_law_id   UUID          REFERENCES knw_laws(id),
    jurisdiction_id UUID          NOT NULL REFERENCES loc_jurisdictions(id),
    title           VARCHAR(1024) NOT NULL,
    slug            VARCHAR(1024) NOT NULL UNIQUE,
    citation        VARCHAR(512),
    year_enacted    INTEGER,
    full_text_html  TEXT,
    plain_summary   TEXT,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_articles (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id         UUID          NOT NULL REFERENCES tax_categories(id),
    author_org_id       UUID          REFERENCES org_organisations(id),
    author_human_id     UUID          REFERENCES core_humans(id),
    title               VARCHAR(1024) NOT NULL,
    slug                VARCHAR(1024) NOT NULL UNIQUE,
    content_html        TEXT          NOT NULL,
    plain_summary       TEXT,
    reading_level       VARCHAR(64)   NOT NULL DEFAULT 'GENERAL',
    version_number      INTEGER       NOT NULL DEFAULT 1,
    publish_status      publish_status NOT NULL DEFAULT 'DRAFT',
    published_at        TIMESTAMPTZ,
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_faqs (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id      UUID          REFERENCES srv_services(id),
    category_id     UUID          REFERENCES tax_categories(id),
    question        TEXT          NOT NULL,
    answer_html     TEXT          NOT NULL,
    embedding       VECTOR(1536),
    is_published    BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_glossary (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    term            VARCHAR(512)  NOT NULL UNIQUE,
    definition_html TEXT          NOT NULL,
    category_id     UUID          REFERENCES tax_categories(id),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_offline_packs (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id     UUID          NOT NULL REFERENCES tax_categories(id),
    jurisdiction_id UUID          REFERENCES loc_jurisdictions(id),
    name            VARCHAR(512)  NOT NULL,
    version         INTEGER       NOT NULL DEFAULT 1,
    file_url        VARCHAR(1024) NOT NULL,
    file_size_bytes BIGINT,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE knw_article_tags (
    article_id  UUID NOT NULL REFERENCES knw_articles(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES tax_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (article_id, tag_id)
);
-- ============================================================================
-- PART 3-A: PUBLICATIONS & NOTICES
-- ============================================================================

CREATE TABLE pub_sources (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    name            VARCHAR(512)  NOT NULL,
    source_type     VARCHAR(128)  NOT NULL,
    base_url        VARCHAR(1024),
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE pub_notices (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id           UUID          REFERENCES pub_sources(id),
    org_id              UUID          NOT NULL REFERENCES org_organisations(id),
    category_id         UUID          REFERENCES tax_categories(id),
    title               VARCHAR(1024) NOT NULL,
    slug                VARCHAR(1024) NOT NULL UNIQUE,
    headline            VARCHAR(2048),
    body_html           TEXT          NOT NULL,
    plain_summary       TEXT,
    original_url        VARCHAR(1024),
    publication_date    DATE          NOT NULL,
    effective_date      DATE,
    deadline_date       DATE,
    affected_groups     JSONB,
    what_changed        TEXT,
    what_to_do_next     TEXT,
    publish_status      publish_status NOT NULL DEFAULT 'DRAFT',
    published_at        TIMESTAMPTZ,
    superseded_by_id    UUID          REFERENCES pub_notices(id),
    embedding           VECTOR(1536),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (publication_date);

CREATE TABLE pub_notices_2024 PARTITION OF pub_notices FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE pub_notices_2025 PARTITION OF pub_notices FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE pub_notices_2026 PARTITION OF pub_notices FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE pub_notices_future PARTITION OF pub_notices FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE pub_notice_tags (
    notice_id   UUID NOT NULL REFERENCES pub_notices(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES tax_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (notice_id, tag_id)
);

CREATE TABLE pub_gazette_entries (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    gazette_number  VARCHAR(128)  NOT NULL,
    gazette_date    DATE          NOT NULL,
    title           VARCHAR(1024) NOT NULL,
    content_html    TEXT          NOT NULL,
    pdf_url         VARCHAR(1024),
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 3-B: LEGAL & JUSTICE DOMAIN
-- (UAC-LEG-LAW-*, UAC-LEG-CAS-*)
-- ============================================================================

CREATE TABLE dom_legal_cases (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    court_org_id    UUID          NOT NULL REFERENCES org_organisations(id),
    case_number     VARCHAR(255)  NOT NULL UNIQUE,
    case_type       case_type     NOT NULL,
    status          case_status   NOT NULL DEFAULT 'FILED',
    filing_date     DATE          NOT NULL,
    hearing_date    DATE,
    judgment_date   DATE,
    judgment_summary TEXT,
    is_public       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_legal_case_parties (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id         UUID          NOT NULL REFERENCES dom_legal_cases(id) ON DELETE CASCADE,
    human_id        UUID          REFERENCES core_humans(id),
    org_id          UUID          REFERENCES org_organisations(id),
    party_role      party_role    NOT NULL,
    is_represented  BOOLEAN       NOT NULL DEFAULT FALSE,
    advocate_name   VARCHAR(512)
);

CREATE TABLE dom_legal_case_hearings (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id         UUID          NOT NULL REFERENCES dom_legal_cases(id) ON DELETE CASCADE,
    scheduled_at    TIMESTAMPTZ   NOT NULL,
    location        VARCHAR(512),
    outcome         TEXT,
    adjourned_to    DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_legal_aid_applications (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    case_id         UUID          REFERENCES dom_legal_cases(id),
    aid_type        legal_aid_type NOT NULL,
    status          application_status NOT NULL DEFAULT 'DRAFT',
    assigned_org_id UUID          REFERENCES org_organisations(id),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_legal_documents (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id         UUID          NOT NULL REFERENCES dom_legal_cases(id) ON DELETE CASCADE,
    document_type   document_type NOT NULL,
    title           VARCHAR(512)  NOT NULL,
    storage_path    VARCHAR(1024) NOT NULL,
    filed_by        UUID          REFERENCES core_humans(id),
    filed_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 3-C: HEALTH & WELLBEING DOMAIN
-- (UAC-HLT-FAC-*, UAC-HLT-REC-*)
-- ============================================================================

CREATE TABLE dom_health_facilities (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    facility_level  facility_level NOT NULL,
    mfl_code        VARCHAR(64)   UNIQUE,
    bed_capacity    INTEGER,
    has_maternity   BOOLEAN       NOT NULL DEFAULT FALSE,
    has_theatre     BOOLEAN       NOT NULL DEFAULT FALSE,
    has_icu         BOOLEAN       NOT NULL DEFAULT FALSE,
    has_blood_bank  BOOLEAN       NOT NULL DEFAULT FALSE,
    has_pharmacy    BOOLEAN       NOT NULL DEFAULT FALSE,
    has_lab         BOOLEAN       NOT NULL DEFAULT FALSE,
    specialties     TEXT[]        NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_health_records (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    facility_id     UUID          REFERENCES dom_health_facilities(id),
    attending_practitioner_id UUID REFERENCES core_humans(id),
    record_type     health_record_type NOT NULL,
    record_date     DATE          NOT NULL,
    clinical_summary TEXT,
    metadata        JSONB         NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (record_date);

CREATE TABLE dom_health_records_2024 PARTITION OF dom_health_records FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE dom_health_records_2025 PARTITION OF dom_health_records FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE dom_health_records_2026 PARTITION OF dom_health_records FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE dom_health_records_future PARTITION OF dom_health_records FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE dom_health_appointments (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    facility_id     UUID          NOT NULL REFERENCES dom_health_facilities(id),
    appointment_type VARCHAR(128) NOT NULL,
    scheduled_at    TIMESTAMPTZ   NOT NULL,
    status          appointment_status NOT NULL DEFAULT 'REQUESTED',
    notes           TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_health_prescriptions (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id       UUID          NOT NULL REFERENCES dom_health_records(id) ON DELETE CASCADE,
    drug_name       VARCHAR(512)  NOT NULL,
    dosage          VARCHAR(255),
    frequency       VARCHAR(255),
    duration_days   INTEGER,
    is_dispensed    BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_health_insurance (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    insurer_org_id  UUID          NOT NULL REFERENCES org_organisations(id),
    policy_number   VARCHAR(255)  NOT NULL UNIQUE,
    scheme_name     VARCHAR(512),
    effective_from  DATE          NOT NULL,
    effective_to    DATE,
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_health_insurance_claims (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    insurance_id    UUID          NOT NULL REFERENCES dom_health_insurance(id),
    record_id       UUID          REFERENCES dom_health_records(id),
    claim_ref       VARCHAR(255)  UNIQUE,
    amount_claimed  NUMERIC(12,2) NOT NULL,
    amount_approved NUMERIC(12,2),
    status          insurance_claim_status NOT NULL DEFAULT 'SUBMITTED',
    submitted_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    decided_at      TIMESTAMPTZ
);

-- ============================================================================
-- PART 3-D: EDUCATION DOMAIN
-- (UAC-EDU-INS-*, UAC-EDU-PRO-*)
-- ============================================================================

CREATE TABLE dom_educational_institutions (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    level           education_level NOT NULL,
    curriculum      VARCHAR(128)  NOT NULL,
    knec_code       VARCHAR(64)   UNIQUE,
    accreditation_status BOOLEAN  NOT NULL DEFAULT FALSE,
    student_population INTEGER,
    teacher_count   INTEGER,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_academic_programmes (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    institution_id  UUID          NOT NULL REFERENCES dom_educational_institutions(id) ON DELETE CASCADE,
    name            VARCHAR(512)  NOT NULL,
    code            VARCHAR(64),
    level           education_level NOT NULL,
    duration_years  NUMERIC(4,1),
    is_accredited   BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_admissions (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    institution_id  UUID          NOT NULL REFERENCES dom_educational_institutions(id),
    programme_id    UUID          REFERENCES dom_academic_programmes(id),
    academic_year   VARCHAR(20)   NOT NULL,
    status          admission_status NOT NULL DEFAULT 'APPLIED',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_exam_registrations (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    institution_id  UUID          REFERENCES dom_educational_institutions(id),
    exam_body_id    UUID          NOT NULL REFERENCES org_organisations(id),
    exam_name       VARCHAR(512)  NOT NULL,
    exam_year       INTEGER       NOT NULL,
    index_number    VARCHAR(128)  UNIQUE,
    status          exam_status   NOT NULL DEFAULT 'REGISTERED',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_scholarships (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    category_id     UUID          REFERENCES tax_categories(id),
    name            VARCHAR(512)  NOT NULL,
    description     TEXT,
    value_amount    NUMERIC(14,2),
    currency        CHAR(3)       NOT NULL DEFAULT 'KES',
    eligibility     JSONB,
    opens_at        DATE,
    closes_at       DATE,
    status          scholarship_status NOT NULL DEFAULT 'OPEN',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_scholarship_applications (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    scholarship_id  UUID          NOT NULL REFERENCES dom_scholarships(id) ON DELETE CASCADE,
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    status          application_status NOT NULL DEFAULT 'DRAFT',
    submitted_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 3-E: BUSINESS & COMMERCE DOMAIN
-- (UAC-ECO-COM-*, UAC-ECO-TRX-*)
-- ============================================================================

CREATE TABLE dom_registered_businesses (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID          NOT NULL REFERENCES org_organisations(id) ON DELETE CASCADE,
    registration_no     VARCHAR(255)  NOT NULL UNIQUE,
    business_type       business_type NOT NULL,
    incorporation_date  DATE,
    financial_year_end  VARCHAR(10),
    business_tax_id     VARCHAR(128),
    is_tax_compliant    BOOLEAN,
    annual_revenue_band VARCHAR(64),
    employee_count_band VARCHAR(64),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_business_licences (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id     UUID          NOT NULL REFERENCES dom_registered_businesses(id) ON DELETE CASCADE,
    issuing_org_id  UUID          NOT NULL REFERENCES org_organisations(id),
    licence_type    VARCHAR(255)  NOT NULL,
    licence_number  VARCHAR(255)  NOT NULL UNIQUE,
    status          licence_status NOT NULL DEFAULT 'APPLIED',
    issued_date     DATE,
    expiry_date     DATE,
    conditions      TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_tax_obligations (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          REFERENCES core_humans(id),
    business_id     UUID          REFERENCES dom_registered_businesses(id),
    obligation_type tax_obligation_type NOT NULL,
    period_start    DATE          NOT NULL,
    period_end      DATE          NOT NULL,
    amount_due      NUMERIC(14,2),
    amount_paid     NUMERIC(14,2),
    due_date        DATE          NOT NULL,
    is_filed        BOOLEAN       NOT NULL DEFAULT FALSE,
    is_paid         BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_tenders (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    category_id     UUID          REFERENCES tax_categories(id),
    tender_number   VARCHAR(255)  NOT NULL UNIQUE,
    title           VARCHAR(1024) NOT NULL,
    description_html TEXT,
    estimated_value NUMERIC(16,2),
    currency        CHAR(3)       NOT NULL DEFAULT 'KES',
    opens_at        TIMESTAMPTZ,
    closes_at       TIMESTAMPTZ,
    status          tender_status NOT NULL DEFAULT 'OPEN',
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_tender_bids (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    tender_id       UUID          NOT NULL REFERENCES dom_tenders(id) ON DELETE CASCADE,
    bidder_org_id   UUID          NOT NULL REFERENCES org_organisations(id),
    bid_amount      NUMERIC(16,2) NOT NULL,
    currency        CHAR(3)       NOT NULL DEFAULT 'KES',
    status          application_status NOT NULL DEFAULT 'SUBMITTED',
    submitted_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_intellectual_property (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_human_id  UUID          REFERENCES core_humans(id),
    owner_org_id    UUID          REFERENCES org_organisations(id),
    ip_type         VARCHAR(128)  NOT NULL,             -- PATENT, TRADEMARK, COPYRIGHT, DESIGN
    title           VARCHAR(1024) NOT NULL,
    registration_no VARCHAR(255)  UNIQUE,
    filing_date     DATE,
    grant_date      DATE,
    expiry_date     DATE,
    status          licence_status NOT NULL DEFAULT 'APPLIED',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
-- ============================================================================
-- PART 4-A: LAND & HOUSING DOMAIN
-- (UAC-LND-PAR-*, UAC-LND-BLD-*)
-- ============================================================================

CREATE TABLE dom_land_parcels (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id     UUID          NOT NULL REFERENCES loc_jurisdictions(id),
    title_number        VARCHAR(255)  NOT NULL UNIQUE,
    tenure_type         land_tenure_type NOT NULL,
    land_use            land_use_type NOT NULL,
    area_hectares       NUMERIC(14,6),
    boundary            GEOMETRY(MultiPolygon, 4326),
    centroid            GEOMETRY(Point, 4326),
    valuation_amount    NUMERIC(16,2),
    valuation_date      DATE,
    is_encumbered       BOOLEAN       NOT NULL DEFAULT FALSE,
    status              entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_land_ownership (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id       UUID          NOT NULL REFERENCES dom_land_parcels(id) ON DELETE CASCADE,
    owner_human_id  UUID          REFERENCES core_humans(id),
    owner_org_id    UUID          REFERENCES org_organisations(id),
    ownership_share NUMERIC(7,4)  NOT NULL DEFAULT 100.0,
    effective_from  DATE          NOT NULL,
    effective_to    DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_land_transactions (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id           UUID          NOT NULL REFERENCES dom_land_parcels(id),
    transaction_type    land_transaction_type NOT NULL,
    grantor_human_id    UUID          REFERENCES core_humans(id),
    grantor_org_id      UUID          REFERENCES org_organisations(id),
    grantee_human_id    UUID          REFERENCES core_humans(id),
    grantee_org_id      UUID          REFERENCES org_organisations(id),
    consideration       NUMERIC(16,2),
    currency            CHAR(3)       NOT NULL DEFAULT 'KES',
    transaction_date    DATE          NOT NULL,
    registration_date   DATE,
    instrument_number   VARCHAR(255),
    status              application_status NOT NULL DEFAULT 'SUBMITTED',
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_land_encumbrances (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id       UUID          NOT NULL REFERENCES dom_land_parcels(id) ON DELETE CASCADE,
    encumbrance_type VARCHAR(128) NOT NULL,             -- MORTGAGE, CAVEAT, CHARGE, EASEMENT
    holder_human_id UUID          REFERENCES core_humans(id),
    holder_org_id   UUID          REFERENCES org_organisations(id),
    amount          NUMERIC(16,2),
    registered_at   DATE,
    discharged_at   DATE,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_buildings (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id       UUID          REFERENCES dom_land_parcels(id),
    address_id      UUID          REFERENCES loc_addresses(id),
    building_type   building_type NOT NULL,
    year_built      INTEGER,
    floor_count     INTEGER,
    unit_count      INTEGER,
    gross_floor_area_m2 NUMERIC(12,2),
    coordinates     GEOMETRY(Point, 4326),
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_planning_permits (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id       UUID          REFERENCES dom_land_parcels(id),
    building_id     UUID          REFERENCES dom_buildings(id),
    applicant_human_id UUID       REFERENCES core_humans(id),
    applicant_org_id UUID         REFERENCES org_organisations(id),
    issuing_org_id  UUID          NOT NULL REFERENCES org_organisations(id),
    permit_type     VARCHAR(255)  NOT NULL,
    permit_number   VARCHAR(255)  UNIQUE,
    status          planning_status NOT NULL DEFAULT 'APPLIED',
    applied_at      DATE,
    approved_at     DATE,
    expires_at      DATE,
    conditions      TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 4-B: TRANSPORT DOMAIN
-- (UAC-TRA-VEH-*, UAC-TRA-LIC-*)
-- ============================================================================

CREATE TABLE dom_vehicles (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    registration_number VARCHAR(64)   NOT NULL UNIQUE,
    vin                 VARCHAR(64)   UNIQUE,
    vehicle_type        vehicle_type  NOT NULL,
    make                VARCHAR(255),
    model               VARCHAR(255),
    year_of_manufacture INTEGER,
    engine_capacity_cc  INTEGER,
    fuel_type           VARCHAR(64),
    color               VARCHAR(128),
    is_electric         BOOLEAN       NOT NULL DEFAULT FALSE,
    status              entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_vehicle_ownership (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id      UUID          NOT NULL REFERENCES dom_vehicles(id) ON DELETE CASCADE,
    owner_human_id  UUID          REFERENCES core_humans(id),
    owner_org_id    UUID          REFERENCES org_organisations(id),
    effective_from  DATE          NOT NULL,
    effective_to    DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_driving_licences (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    licence_number  VARCHAR(128)  NOT NULL UNIQUE,
    classes         licence_class[] NOT NULL DEFAULT '{}',
    endorsements    TEXT[]        NOT NULL DEFAULT '{}',
    issued_date     DATE          NOT NULL,
    expiry_date     DATE          NOT NULL,
    issuing_org_id  UUID          NOT NULL REFERENCES org_organisations(id),
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_vehicle_inspections (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id      UUID          NOT NULL REFERENCES dom_vehicles(id) ON DELETE CASCADE,
    inspection_date DATE          NOT NULL,
    inspector_org_id UUID         NOT NULL REFERENCES org_organisations(id),
    status          vehicle_inspection_status NOT NULL,
    certificate_number VARCHAR(128) UNIQUE,
    valid_until     DATE,
    notes           TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_transport_routes (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    operator_org_id UUID          NOT NULL REFERENCES org_organisations(id),
    route_code      VARCHAR(128)  NOT NULL UNIQUE,
    name            VARCHAR(512)  NOT NULL,
    mode            transport_mode NOT NULL,
    origin_id       UUID          REFERENCES loc_places(id),
    destination_id  UUID          REFERENCES loc_places(id),
    route_geometry  GEOMETRY(LineString, 4326),
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 4-C: ENVIRONMENT DOMAIN
-- (UAC-ENV-RES-*)
-- ============================================================================

CREATE TABLE dom_environmental_permits (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    holder_human_id     UUID          REFERENCES core_humans(id),
    holder_org_id       UUID          REFERENCES org_organisations(id),
    issuing_org_id      UUID          NOT NULL REFERENCES org_organisations(id),
    permit_type         environmental_permit_type NOT NULL,
    permit_number       VARCHAR(255)  NOT NULL UNIQUE,
    resource_type       natural_resource_type,
    jurisdiction_id     UUID          REFERENCES loc_jurisdictions(id),
    status              licence_status NOT NULL DEFAULT 'APPLIED',
    issued_date         DATE,
    expiry_date         DATE,
    conditions          TEXT,
    compliance_status   environmental_compliance_status NOT NULL DEFAULT 'PENDING_REVIEW',
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_natural_resources (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID          NOT NULL REFERENCES loc_jurisdictions(id),
    resource_type   natural_resource_type NOT NULL,
    name            VARCHAR(512)  NOT NULL,
    area_km2        NUMERIC(12,4),
    boundary        GEOMETRY(MultiPolygon, 4326),
    protection_status VARCHAR(128) NOT NULL DEFAULT 'UNPROTECTED',
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_environmental_incidents (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID          REFERENCES loc_jurisdictions(id),
    location        GEOMETRY(Point, 4326),
    incident_type   VARCHAR(255)  NOT NULL,
    severity        severity_level NOT NULL DEFAULT 'MEDIUM',
    description     TEXT,
    reported_by     UUID          REFERENCES core_humans(id),
    reported_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    resolved_at     TIMESTAMPTZ,
    status          emergency_status NOT NULL DEFAULT 'REPORTED'
);

-- ============================================================================
-- PART 4-D: AGRICULTURE DOMAIN
-- (UAC-AGR-FRM-*)
-- ============================================================================

CREATE TABLE dom_farms (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id       UUID          REFERENCES dom_land_parcels(id),
    owner_human_id  UUID          REFERENCES core_humans(id),
    owner_org_id    UUID          REFERENCES org_organisations(id),
    jurisdiction_id UUID          NOT NULL REFERENCES loc_jurisdictions(id),
    farm_name       VARCHAR(512),
    farming_system  farming_system NOT NULL DEFAULT 'SMALLHOLDER',
    area_hectares   NUMERIC(12,4),
    coordinates     GEOMETRY(Point, 4326),
    is_registered   BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_crop_cycles (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id         UUID          NOT NULL REFERENCES dom_farms(id) ON DELETE CASCADE,
    crop_type       crop_type     NOT NULL,
    crop_name       VARCHAR(255),
    season          VARCHAR(64),
    planted_date    DATE,
    harvested_date  DATE,
    area_planted_ha NUMERIC(10,4),
    yield_kg        NUMERIC(12,2),
    status          entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_livestock_inventory (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id         UUID          NOT NULL REFERENCES dom_farms(id) ON DELETE CASCADE,
    livestock_type  livestock_type NOT NULL,
    breed           VARCHAR(255),
    count           INTEGER       NOT NULL DEFAULT 0,
    recorded_at     DATE          NOT NULL DEFAULT CURRENT_DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_agri_inputs (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id         UUID          NOT NULL REFERENCES dom_farms(id) ON DELETE CASCADE,
    input_type      VARCHAR(128)  NOT NULL,             -- SEED, FERTILIZER, PESTICIDE, EQUIPMENT
    product_name    VARCHAR(512),
    quantity        NUMERIC(12,4),
    unit            VARCHAR(64),
    cost            NUMERIC(12,2),
    applied_date    DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 4-E: CULTURE & HERITAGE DOMAIN
-- (UAC-CUL-HER-*)
-- ============================================================================

CREATE TABLE dom_heritage_sites (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID          NOT NULL REFERENCES loc_jurisdictions(id),
    heritage_type   heritage_type NOT NULL,
    name            VARCHAR(512)  NOT NULL,
    description     TEXT,
    designation_year INTEGER,
    coordinates     GEOMETRY(Point, 4326),
    boundary        GEOMETRY(MultiPolygon, 4326),
    managing_org_id UUID          REFERENCES org_organisations(id),
    is_protected    BOOLEAN       NOT NULL DEFAULT TRUE,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_cultural_events (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          REFERENCES org_organisations(id),
    jurisdiction_id UUID          REFERENCES loc_jurisdictions(id),
    heritage_site_id UUID         REFERENCES dom_heritage_sites(id),
    name            VARCHAR(512)  NOT NULL,
    event_type      VARCHAR(128)  NOT NULL,
    description     TEXT,
    starts_at       TIMESTAMPTZ,
    ends_at         TIMESTAMPTZ,
    location        GEOMETRY(Point, 4326),
    is_public       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_media_licences (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    issuing_org_id  UUID          NOT NULL REFERENCES org_organisations(id),
    media_type      media_type    NOT NULL,
    licence_number  VARCHAR(255)  NOT NULL UNIQUE,
    status          licence_status NOT NULL DEFAULT 'APPLIED',
    issued_date     DATE,
    expiry_date     DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 4-F: EMERGENCY & SAFETY DOMAIN
-- (UAC-EMG-INC-*)
-- ============================================================================

CREATE TABLE dom_emergency_incidents (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    jurisdiction_id UUID          REFERENCES loc_jurisdictions(id),
    emergency_type  emergency_type NOT NULL,
    severity        severity_level NOT NULL DEFAULT 'MEDIUM',
    status          emergency_status NOT NULL DEFAULT 'REPORTED',
    description     TEXT,
    location        GEOMETRY(Point, 4326),
    address_id      UUID          REFERENCES loc_addresses(id),
    reported_by     UUID          REFERENCES core_humans(id),
    reported_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    dispatched_at   TIMESTAMPTZ,
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (reported_at);

CREATE TABLE dom_emergency_incidents_2024 PARTITION OF dom_emergency_incidents FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE dom_emergency_incidents_2025 PARTITION OF dom_emergency_incidents FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE dom_emergency_incidents_2026 PARTITION OF dom_emergency_incidents FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE dom_emergency_incidents_future PARTITION OF dom_emergency_incidents FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE dom_emergency_responders (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id     UUID          NOT NULL REFERENCES dom_emergency_incidents(id) ON DELETE CASCADE,
    responder_org_id UUID         NOT NULL REFERENCES org_organisations(id),
    responder_human_id UUID       REFERENCES core_humans(id),
    dispatched_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    arrived_at      TIMESTAMPTZ,
    departed_at     TIMESTAMPTZ
);

CREATE TABLE dom_emergency_contacts (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    contact_name    VARCHAR(512)  NOT NULL,
    relationship    VARCHAR(128)  NOT NULL,
    phone_number    VARCHAR(30)   NOT NULL,
    is_primary      BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 4-G: INTERNATIONAL & DIASPORA DOMAIN
-- (UAC-INT-VIS-*, UAC-INT-PER-*)
-- ============================================================================

CREATE TABLE dom_visa_applications (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_human_id  UUID          NOT NULL REFERENCES core_humans(id),
    destination_country CHAR(2)       NOT NULL REFERENCES loc_countries(iso2),
    visa_type           visa_type     NOT NULL,
    application_ref     VARCHAR(255)  UNIQUE,
    status              application_status NOT NULL DEFAULT 'DRAFT',
    applied_at          TIMESTAMPTZ,
    decided_at          TIMESTAMPTZ,
    valid_from          DATE,
    valid_to            DATE,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_work_permits (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id            UUID          NOT NULL REFERENCES core_humans(id),
    employer_org_id     UUID          NOT NULL REFERENCES org_organisations(id),
    issuing_org_id      UUID          NOT NULL REFERENCES org_organisations(id),
    permit_class        permit_class  NOT NULL,
    permit_number       VARCHAR(255)  NOT NULL UNIQUE,
    status              licence_status NOT NULL DEFAULT 'APPLIED',
    issued_date         DATE,
    expiry_date         DATE,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_diaspora_registrations (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    country_of_residence CHAR(2)  NOT NULL REFERENCES loc_countries(iso2),
    city_of_residence VARCHAR(255),
    registered_at   DATE          NOT NULL DEFAULT CURRENT_DATE,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_treaties (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    title           VARCHAR(1024) NOT NULL,
    treaty_type     VARCHAR(255)  NOT NULL,
    signed_date     DATE,
    effective_date  DATE,
    description     TEXT,
    full_text_url   VARCHAR(1024),
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE dom_treaty_parties (
    treaty_id   UUID NOT NULL REFERENCES dom_treaties(id) ON DELETE CASCADE,
    country_id  UUID NOT NULL REFERENCES loc_countries(id) ON DELETE CASCADE,
    signed_at   DATE,
    ratified_at DATE,
    PRIMARY KEY (treaty_id, country_id)
);
-- ============================================================================
-- PART 5-A: ASSETS
-- (UAC-ASSET-*)
-- ============================================================================

CREATE TABLE asset_registry (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_human_id      UUID          REFERENCES core_humans(id),
    owner_org_id        UUID          REFERENCES org_organisations(id),
    asset_type          asset_type    NOT NULL,
    name                VARCHAR(512)  NOT NULL,
    description         TEXT,
    estimated_value     NUMERIC(16,2),
    currency            CHAR(3)       NOT NULL DEFAULT 'KES',
    acquisition_date    DATE,
    reference_id        UUID,                           -- polymorphic: parcel, vehicle, etc.
    reference_table     VARCHAR(128),
    status              entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE asset_valuations (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_id        UUID          NOT NULL REFERENCES asset_registry(id) ON DELETE CASCADE,
    valuation_date  DATE          NOT NULL,
    amount          NUMERIC(16,2) NOT NULL,
    currency        CHAR(3)       NOT NULL DEFAULT 'KES',
    method          VARCHAR(128),
    valuer_org_id   UUID          REFERENCES org_organisations(id),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 5-B: FINANCE
-- (UAC-FIN-ACC-*, UAC-FIN-CRE-*, UAC-ECO-TRX-*)
-- ============================================================================

CREATE TABLE fin_accounts (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id            UUID          REFERENCES core_humans(id),
    org_id              UUID          REFERENCES org_organisations(id),
    institution_org_id  UUID          NOT NULL REFERENCES org_organisations(id),
    product_type        financial_product_type NOT NULL,
    account_number      VARCHAR(255)  NOT NULL,
    currency            CHAR(3)       NOT NULL DEFAULT 'KES',
    current_balance     NUMERIC(16,2) NOT NULL DEFAULT 0,
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    opened_at           DATE,
    closed_at           DATE,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE fin_transactions (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id          UUID          NOT NULL REFERENCES fin_accounts(id),
    transaction_ref     VARCHAR(255)  NOT NULL UNIQUE,
    transaction_type    VARCHAR(128)  NOT NULL,
    amount              NUMERIC(16,2) NOT NULL,
    currency            CHAR(3)       NOT NULL DEFAULT 'KES',
    payment_method      payment_method NOT NULL,
    status              payment_status NOT NULL DEFAULT 'INITIATED',
    description         TEXT,
    metadata            JSONB         NOT NULL DEFAULT '{}',
    initiated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ
) PARTITION BY RANGE (initiated_at);

CREATE TABLE fin_transactions_2024 PARTITION OF fin_transactions FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE fin_transactions_2025 PARTITION OF fin_transactions FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE fin_transactions_2026 PARTITION OF fin_transactions FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE fin_transactions_future PARTITION OF fin_transactions FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE fin_loans (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id          UUID          NOT NULL REFERENCES fin_accounts(id),
    principal_amount    NUMERIC(16,2) NOT NULL,
    interest_rate       NUMERIC(7,4)  NOT NULL,
    interest_type       VARCHAR(64)   NOT NULL DEFAULT 'REDUCING_BALANCE',
    term_months         INTEGER       NOT NULL,
    disbursed_at        DATE,
    maturity_date       DATE,
    outstanding_balance NUMERIC(16,2),
    status              entity_status NOT NULL DEFAULT 'ACTIVE',
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE fin_loan_repayments (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_id         UUID          NOT NULL REFERENCES fin_loans(id) ON DELETE CASCADE,
    transaction_id  UUID          REFERENCES fin_transactions(id),
    amount          NUMERIC(16,2) NOT NULL,
    principal_portion NUMERIC(16,2),
    interest_portion  NUMERIC(16,2),
    due_date        DATE          NOT NULL,
    paid_at         TIMESTAMPTZ,
    is_paid         BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE fin_budgets (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    category_id     UUID          REFERENCES tax_categories(id),
    fiscal_year     VARCHAR(20)   NOT NULL,
    allocated_amount NUMERIC(16,2) NOT NULL,
    spent_amount    NUMERIC(16,2) NOT NULL DEFAULT 0,
    currency        CHAR(3)       NOT NULL DEFAULT 'KES',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PART 5-C: INTERACTIONS & CIVIC ENGAGEMENT
-- (UAC-INT-*, UAC-TRU-REP-*)
-- ============================================================================

CREATE TABLE int_interactions (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id            UUID          NOT NULL REFERENCES core_humans(id),
    org_id              UUID          REFERENCES org_organisations(id),
    service_id          UUID          REFERENCES srv_services(id),
    interaction_type    interaction_type NOT NULL,
    status              interaction_status NOT NULL DEFAULT 'OPEN',
    subject             VARCHAR(1024),
    body                TEXT,
    channel             notification_channel NOT NULL DEFAULT 'IN_APP',
    reference_number    VARCHAR(255)  UNIQUE,
    resolved_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE int_interactions_2024 PARTITION OF int_interactions FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE int_interactions_2025 PARTITION OF int_interactions FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE int_interactions_2026 PARTITION OF int_interactions FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE int_interactions_future PARTITION OF int_interactions FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE int_interaction_messages (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    interaction_id  UUID          NOT NULL REFERENCES int_interactions(id) ON DELETE CASCADE,
    sender_human_id UUID          REFERENCES core_humans(id),
    sender_org_id   UUID          REFERENCES org_organisations(id),
    body            TEXT          NOT NULL,
    attachments     JSONB         NOT NULL DEFAULT '[]',
    sent_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE int_ratings (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    org_id          UUID          REFERENCES org_organisations(id),
    service_id      UUID          REFERENCES srv_services(id),
    interaction_id  UUID          REFERENCES int_interactions(id),
    score           SMALLINT      NOT NULL CHECK (score BETWEEN 1 AND 5),
    comment         TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE int_notifications (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    title           VARCHAR(512)  NOT NULL,
    body            TEXT          NOT NULL,
    channel         notification_channel NOT NULL DEFAULT 'IN_APP',
    priority        notification_priority NOT NULL DEFAULT 'MEDIUM',
    reference_type  VARCHAR(128),
    reference_id    UUID,
    is_read         BOOLEAN       NOT NULL DEFAULT FALSE,
    sent_at         TIMESTAMPTZ,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE int_notifications_2024 PARTITION OF int_notifications FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE int_notifications_2025 PARTITION OF int_notifications FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE int_notifications_2026 PARTITION OF int_notifications FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE int_notifications_future PARTITION OF int_notifications FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

-- ============================================================================
-- PART 5-D: AI / UDRE (Universal Digital Rights Engine)
-- (UAC-AI-INT-*, UAC-OPI-MET-*)
-- ============================================================================

CREATE TABLE ai_conversations (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    session_id      UUID          REFERENCES core_sessions(id),
    title           VARCHAR(512),
    context_data    JSONB         NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_messages (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID          NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
    role            ai_role       NOT NULL,
    content         TEXT          NOT NULL,
    intent          udre_intent,
    intent_vector   VECTOR(1536),
    tool_calls      JSONB,
    tool_results    JSONB,
    tokens_used     INTEGER,
    model_id        VARCHAR(128),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE ai_messages_2024 PARTITION OF ai_messages FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE ai_messages_2025 PARTITION OF ai_messages FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE ai_messages_2026 PARTITION OF ai_messages FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE ai_messages_future PARTITION OF ai_messages FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE ai_recommendations (
    id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id            UUID          NOT NULL REFERENCES core_humans(id),
    conversation_id     UUID          REFERENCES ai_conversations(id),
    recommendation_type VARCHAR(128)  NOT NULL,
    reference_type      VARCHAR(128),
    reference_id        UUID,
    confidence_score    NUMERIC(5,4)  NOT NULL CHECK (confidence_score BETWEEN 0 AND 1),
    reasoning           TEXT,
    was_accepted        BOOLEAN,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_search_logs (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          REFERENCES core_humans(id),
    query_text      TEXT          NOT NULL,
    query_vector    VECTOR(1536),
    intent          udre_intent,
    results_count   INTEGER,
    top_result_id   UUID,
    top_result_type VARCHAR(128),
    latency_ms      INTEGER,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE ai_search_logs_2024 PARTITION OF ai_search_logs FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE ai_search_logs_2025 PARTITION OF ai_search_logs FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE ai_search_logs_2026 PARTITION OF ai_search_logs FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE ai_search_logs_future PARTITION OF ai_search_logs FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

-- ============================================================================
-- PART 5-E: OPPORTUNITIES
-- (Jobs, Grants, Tenders, Scholarships — unified discovery layer)
-- ============================================================================

CREATE TABLE opp_opportunities (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    category_id     UUID          NOT NULL REFERENCES tax_categories(id),
    jurisdiction_id UUID          REFERENCES loc_jurisdictions(id),
    opp_type        VARCHAR(128)  NOT NULL,             -- JOB, GRANT, TENDER, SCHOLARSHIP, BURSARY, INTERNSHIP
    title           VARCHAR(1024) NOT NULL,
    description_html TEXT,
    plain_summary   TEXT,
    value_amount    NUMERIC(16,2),
    currency        CHAR(3)       NOT NULL DEFAULT 'KES',
    eligibility     JSONB,
    opens_at        TIMESTAMPTZ,
    closes_at       TIMESTAMPTZ,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE opp_applications (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    opportunity_id  UUID          NOT NULL REFERENCES opp_opportunities(id) ON DELETE CASCADE,
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    status          application_status NOT NULL DEFAULT 'DRAFT',
    cover_note      TEXT,
    submitted_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE(opportunity_id, human_id)
);

CREATE TABLE opp_bookmarks (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id) ON DELETE CASCADE,
    reference_type  VARCHAR(128)  NOT NULL,
    reference_id    UUID          NOT NULL,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE(human_id, reference_type, reference_id)
);

-- ============================================================================
-- PART 5-F: AUDIT & SYSTEM INFRASTRUCTURE
-- (UAC-CORE-GOV-*, UAC-OPI-MET-*)
-- ============================================================================

CREATE TABLE sys_audit_log (
    id              BIGSERIAL     PRIMARY KEY,
    table_name      VARCHAR(255)  NOT NULL,
    record_id       UUID          NOT NULL,
    action          VARCHAR(16)   NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE')),
    old_data        JSONB,
    new_data        JSONB,
    changed_by      UUID          REFERENCES core_humans(id),
    changed_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    ip_address      INET,
    session_id      UUID          REFERENCES core_sessions(id)
) PARTITION BY RANGE (changed_at);

CREATE TABLE sys_audit_log_2024 PARTITION OF sys_audit_log FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE sys_audit_log_2025 PARTITION OF sys_audit_log FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE sys_audit_log_2026 PARTITION OF sys_audit_log FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE sys_audit_log_future PARTITION OF sys_audit_log FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');

CREATE TABLE sys_configuration (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    config_key      VARCHAR(512)  NOT NULL UNIQUE,
    config_value    JSONB         NOT NULL,
    description     TEXT,
    is_secret       BOOLEAN       NOT NULL DEFAULT FALSE,
    updated_by      UUID          REFERENCES core_humans(id),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_feature_flags (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    flag_key        VARCHAR(255)  NOT NULL UNIQUE,
    is_enabled      BOOLEAN       NOT NULL DEFAULT FALSE,
    rollout_pct     SMALLINT      NOT NULL DEFAULT 0 CHECK (rollout_pct BETWEEN 0 AND 100),
    target_orgs     UUID[]        NOT NULL DEFAULT '{}',
    description     TEXT,
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_api_keys (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    human_id        UUID          REFERENCES core_humans(id),
    key_hash        VARCHAR(512)  NOT NULL UNIQUE,
    name            VARCHAR(255)  NOT NULL,
    permissions     JSONB         NOT NULL DEFAULT '{}',
    rate_limit_rpm  INTEGER       NOT NULL DEFAULT 60,
    last_used_at    TIMESTAMPTZ,
    expires_at      TIMESTAMPTZ,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_webhooks (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID          NOT NULL REFERENCES org_organisations(id),
    endpoint_url    VARCHAR(1024) NOT NULL,
    events          TEXT[]        NOT NULL DEFAULT '{}',
    secret_hash     VARCHAR(512),
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    last_triggered  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE sys_offline_sync_queue (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    human_id        UUID          NOT NULL REFERENCES core_humans(id),
    device_id       VARCHAR(255)  NOT NULL,
    operation       VARCHAR(16)   NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
    table_name      VARCHAR(255)  NOT NULL,
    record_id       UUID          NOT NULL,
    payload         JSONB         NOT NULL,
    vector_clock    JSONB         NOT NULL DEFAULT '{}',
    is_synced       BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    synced_at       TIMESTAMPTZ
);

CREATE TABLE sys_localization (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(255)  NOT NULL,
    entity_id       UUID          NOT NULL,
    language_code   CHAR(5)       NOT NULL,
    field_name      VARCHAR(255)  NOT NULL,
    translated_text TEXT          NOT NULL,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE(entity_type, entity_id, language_code, field_name)
);

CREATE TABLE sys_health_metrics (
    id              BIGSERIAL     PRIMARY KEY,
    service_name    VARCHAR(255)  NOT NULL,
    metric_name     VARCHAR(255)  NOT NULL,
    metric_value    NUMERIC(14,4) NOT NULL,
    unit            VARCHAR(64),
    recorded_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (recorded_at);

CREATE TABLE sys_health_metrics_2024 PARTITION OF sys_health_metrics FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE sys_health_metrics_2025 PARTITION OF sys_health_metrics FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE sys_health_metrics_2026 PARTITION OF sys_health_metrics FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE sys_health_metrics_future PARTITION OF sys_health_metrics FOR VALUES FROM ('2027-01-01') TO ('2099-01-01');
-- ============================================================================
-- PART 6-A: B-TREE INDEXES (Lookup, FK, Sort)
-- ============================================================================

-- Taxonomy
CREATE INDEX idx_tax_domains_code ON tax_domains(code);
CREATE INDEX idx_tax_categories_domain ON tax_categories(domain_id);
CREATE INDEX idx_tax_categories_parent ON tax_categories(parent_id);
CREATE INDEX idx_tax_categories_slug ON tax_categories(slug);

-- Geography
CREATE INDEX idx_loc_jurisdictions_country ON loc_jurisdictions(country_id);
CREATE INDEX idx_loc_jurisdictions_parent ON loc_jurisdictions(parent_id);
CREATE INDEX idx_loc_jurisdictions_level ON loc_jurisdictions(level);
CREATE INDEX idx_loc_jurisdictions_code ON loc_jurisdictions(code);
CREATE INDEX idx_loc_addresses_jurisdiction ON loc_addresses(jurisdiction_id);
CREATE INDEX idx_loc_places_jurisdiction ON loc_places(jurisdiction_id);

-- Core Identity
CREATE INDEX idx_core_humans_jurisdiction ON core_humans(jurisdiction_id);
CREATE INDEX idx_core_humans_status ON core_humans(status);
CREATE INDEX idx_core_humans_nationality ON core_humans(primary_nationality);
CREATE INDEX idx_core_humans_dob ON core_humans(date_of_birth);
CREATE INDEX idx_core_humans_phone ON core_humans(phone_number);
CREATE INDEX idx_core_humans_email ON core_humans(email);
CREATE INDEX idx_core_identities_human ON core_identities(human_id);
CREATE INDEX idx_core_identities_number ON core_identities(id_number);
CREATE INDEX idx_core_household_members_human ON core_household_members(human_id);
CREATE INDEX idx_core_household_members_household ON core_household_members(household_id);
CREATE INDEX idx_core_sessions_human ON core_sessions(human_id);
CREATE INDEX idx_core_sessions_expires ON core_sessions(expires_at);

-- Organisations
CREATE INDEX idx_org_organisations_country ON org_organisations(country_id);
CREATE INDEX idx_org_organisations_type ON org_organisations(type);
CREATE INDEX idx_org_organisations_parent ON org_organisations(parent_id);
CREATE INDEX idx_org_organisations_status ON org_organisations(operating_status);
CREATE INDEX idx_org_roles_human ON org_roles(human_id);
CREATE INDEX idx_org_roles_org ON org_roles(org_id);

-- Services
CREATE INDEX idx_srv_services_org ON srv_services(org_id);
CREATE INDEX idx_srv_services_category ON srv_services(category_id);
CREATE INDEX idx_srv_services_active ON srv_services(is_active);
CREATE INDEX idx_srv_service_locations_jurisdiction ON srv_service_locations(jurisdiction_id);

-- Journeys
CREATE INDEX idx_jrn_instances_human ON jrn_instances(human_id);
CREATE INDEX idx_jrn_instances_state ON jrn_instances(state);
CREATE INDEX idx_jrn_instances_template ON jrn_instances(template_id);
CREATE INDEX idx_jrn_instances_deadline ON jrn_instances(deadline_at);
CREATE INDEX idx_jrn_applications_status ON jrn_applications(status);
CREATE INDEX idx_jrn_payments_status ON jrn_payments(status);
CREATE INDEX idx_jrn_appointments_scheduled ON jrn_appointments(scheduled_at);

-- Knowledge
CREATE INDEX idx_knw_laws_jurisdiction ON knw_laws(jurisdiction_id);
CREATE INDEX idx_knw_laws_year ON knw_laws(year_enacted);
CREATE INDEX idx_knw_articles_category ON knw_articles(category_id);
CREATE INDEX idx_knw_articles_status ON knw_articles(publish_status);
CREATE INDEX idx_knw_articles_published ON knw_articles(published_at);

-- Publications
CREATE INDEX idx_pub_notices_org ON pub_notices(org_id);
CREATE INDEX idx_pub_notices_category ON pub_notices(category_id);
CREATE INDEX idx_pub_notices_status ON pub_notices(publish_status);
CREATE INDEX idx_pub_notices_deadline ON pub_notices(deadline_date);

-- Legal
CREATE INDEX idx_dom_legal_cases_court ON dom_legal_cases(court_org_id);
CREATE INDEX idx_dom_legal_cases_type ON dom_legal_cases(case_type);
CREATE INDEX idx_dom_legal_cases_status ON dom_legal_cases(status);
CREATE INDEX idx_dom_legal_case_parties_human ON dom_legal_case_parties(human_id);

-- Health
CREATE INDEX idx_dom_health_records_human ON dom_health_records(human_id);
CREATE INDEX idx_dom_health_records_facility ON dom_health_records(facility_id);
CREATE INDEX idx_dom_health_records_date ON dom_health_records(record_date);
CREATE INDEX idx_dom_health_appointments_human ON dom_health_appointments(human_id);
CREATE INDEX idx_dom_health_appointments_status ON dom_health_appointments(status);

-- Education
CREATE INDEX idx_dom_admissions_human ON dom_admissions(human_id);
CREATE INDEX idx_dom_admissions_status ON dom_admissions(status);
CREATE INDEX idx_dom_exam_registrations_human ON dom_exam_registrations(human_id);
CREATE INDEX idx_dom_scholarship_applications_human ON dom_scholarship_applications(human_id);

-- Business
CREATE INDEX idx_dom_business_licences_business ON dom_business_licences(business_id);
CREATE INDEX idx_dom_business_licences_status ON dom_business_licences(status);
CREATE INDEX idx_dom_business_licences_expiry ON dom_business_licences(expiry_date);
CREATE INDEX idx_dom_tax_obligations_business ON dom_tax_obligations(business_id);
CREATE INDEX idx_dom_tax_obligations_human ON dom_tax_obligations(human_id);
CREATE INDEX idx_dom_tenders_status ON dom_tenders(status);
CREATE INDEX idx_dom_tenders_closes ON dom_tenders(closes_at);

-- Land
CREATE INDEX idx_dom_land_parcels_jurisdiction ON dom_land_parcels(jurisdiction_id);
CREATE INDEX idx_dom_land_parcels_tenure ON dom_land_parcels(tenure_type);
CREATE INDEX idx_dom_land_ownership_parcel ON dom_land_ownership(parcel_id);
CREATE INDEX idx_dom_land_ownership_human ON dom_land_ownership(owner_human_id);
CREATE INDEX idx_dom_buildings_parcel ON dom_buildings(parcel_id);

-- Transport
CREATE INDEX idx_dom_vehicles_type ON dom_vehicles(vehicle_type);
CREATE INDEX idx_dom_vehicle_ownership_vehicle ON dom_vehicle_ownership(vehicle_id);
CREATE INDEX idx_dom_vehicle_ownership_human ON dom_vehicle_ownership(owner_human_id);
CREATE INDEX idx_dom_driving_licences_human ON dom_driving_licences(human_id);
CREATE INDEX idx_dom_driving_licences_expiry ON dom_driving_licences(expiry_date);

-- Environment
CREATE INDEX idx_dom_env_permits_holder_org ON dom_environmental_permits(holder_org_id);
CREATE INDEX idx_dom_env_permits_type ON dom_environmental_permits(permit_type);
CREATE INDEX idx_dom_env_permits_status ON dom_environmental_permits(status);

-- Agriculture
CREATE INDEX idx_dom_farms_owner_human ON dom_farms(owner_human_id);
CREATE INDEX idx_dom_farms_jurisdiction ON dom_farms(jurisdiction_id);
CREATE INDEX idx_dom_crop_cycles_farm ON dom_crop_cycles(farm_id);
CREATE INDEX idx_dom_livestock_inventory_farm ON dom_livestock_inventory(farm_id);

-- Emergency
CREATE INDEX idx_dom_emergency_incidents_type ON dom_emergency_incidents(emergency_type);
CREATE INDEX idx_dom_emergency_incidents_status ON dom_emergency_incidents(status);
CREATE INDEX idx_dom_emergency_incidents_severity ON dom_emergency_incidents(severity);
CREATE INDEX idx_dom_emergency_incidents_reported ON dom_emergency_incidents(reported_at);

-- International
CREATE INDEX idx_dom_visa_applications_human ON dom_visa_applications(applicant_human_id);
CREATE INDEX idx_dom_visa_applications_status ON dom_visa_applications(status);
CREATE INDEX idx_dom_work_permits_human ON dom_work_permits(human_id);
CREATE INDEX idx_dom_work_permits_status ON dom_work_permits(status);

-- Finance
CREATE INDEX idx_fin_accounts_human ON fin_accounts(human_id);
CREATE INDEX idx_fin_accounts_institution ON fin_accounts(institution_org_id);
CREATE INDEX idx_fin_transactions_account ON fin_transactions(account_id);
CREATE INDEX idx_fin_transactions_status ON fin_transactions(status);
CREATE INDEX idx_fin_transactions_initiated ON fin_transactions(initiated_at);
CREATE INDEX idx_fin_loans_account ON fin_loans(account_id);
CREATE INDEX idx_fin_loans_status ON fin_loans(status);

-- Interactions
CREATE INDEX idx_int_interactions_human ON int_interactions(human_id);
CREATE INDEX idx_int_interactions_type ON int_interactions(interaction_type);
CREATE INDEX idx_int_interactions_status ON int_interactions(status);
CREATE INDEX idx_int_notifications_human ON int_notifications(human_id);
CREATE INDEX idx_int_notifications_unread ON int_notifications(human_id, is_read) WHERE is_read = FALSE;

-- AI
CREATE INDEX idx_ai_conversations_human ON ai_conversations(human_id);
CREATE INDEX idx_ai_messages_conversation ON ai_messages(conversation_id);
CREATE INDEX idx_ai_messages_intent ON ai_messages(intent);
CREATE INDEX idx_ai_search_logs_human ON ai_search_logs(human_id);

-- Opportunities
CREATE INDEX idx_opp_opportunities_type ON opp_opportunities(opp_type);
CREATE INDEX idx_opp_opportunities_active ON opp_opportunities(is_active);
CREATE INDEX idx_opp_opportunities_closes ON opp_opportunities(closes_at);
CREATE INDEX idx_opp_applications_human ON opp_applications(human_id);
CREATE INDEX idx_opp_applications_status ON opp_applications(status);

-- Audit
CREATE INDEX idx_sys_audit_log_table ON sys_audit_log(table_name);
CREATE INDEX idx_sys_audit_log_record ON sys_audit_log(record_id);
CREATE INDEX idx_sys_audit_log_changed_by ON sys_audit_log(changed_by);
CREATE INDEX idx_sys_audit_log_changed_at ON sys_audit_log(changed_at);

-- ============================================================================
-- PART 6-B: GIN INDEXES (Full-text search, Array, JSONB)
-- ============================================================================

CREATE INDEX idx_gin_core_humans_name ON core_humans USING gin(to_tsvector('english', full_legal_name));
CREATE INDEX idx_gin_org_organisations_name ON org_organisations USING gin(to_tsvector('english', legal_name));
CREATE INDEX idx_gin_srv_services_name ON srv_services USING gin(to_tsvector('english', coalesce(name,'') || ' ' || coalesce(description,'')));
CREATE INDEX idx_gin_knw_laws_text ON knw_laws USING gin(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(plain_summary,'')));
CREATE INDEX idx_gin_knw_articles_text ON knw_articles USING gin(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(plain_summary,'')));
CREATE INDEX idx_gin_pub_notices_text ON pub_notices USING gin(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(plain_summary,'')));
CREATE INDEX idx_gin_opp_opportunities_text ON opp_opportunities USING gin(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(plain_summary,'')));
CREATE INDEX idx_gin_dom_tenders_text ON dom_tenders USING gin(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(description_html,'')));
CREATE INDEX idx_gin_dom_heritage_sites_text ON dom_heritage_sites USING gin(to_tsvector('english', coalesce(name,'') || ' ' || coalesce(description,'')));
CREATE INDEX idx_gin_srv_services_channels ON srv_services USING gin(channels);
CREATE INDEX idx_gin_dom_driving_licences_classes ON dom_driving_licences USING gin(classes);
CREATE INDEX idx_gin_jrn_instances_context ON jrn_instances USING gin(context_data);
CREATE INDEX idx_gin_ai_messages_tools ON ai_messages USING gin(tool_calls);

-- ============================================================================
-- PART 6-C: GiST INDEXES (Geospatial)
-- ============================================================================

CREATE INDEX idx_gist_loc_jurisdictions_boundary ON loc_jurisdictions USING gist(boundary);
CREATE INDEX idx_gist_loc_jurisdictions_centroid ON loc_jurisdictions USING gist(centroid);
CREATE INDEX idx_gist_loc_addresses_coords ON loc_addresses USING gist(coordinates);
CREATE INDEX idx_gist_loc_places_coords ON loc_places USING gist(coordinates);
CREATE INDEX idx_gist_dom_land_parcels_boundary ON dom_land_parcels USING gist(boundary);
CREATE INDEX idx_gist_dom_land_parcels_centroid ON dom_land_parcels USING gist(centroid);
CREATE INDEX idx_gist_dom_buildings_coords ON dom_buildings USING gist(coordinates);
CREATE INDEX idx_gist_dom_farms_coords ON dom_farms USING gist(coordinates);
CREATE INDEX idx_gist_dom_heritage_sites_boundary ON dom_heritage_sites USING gist(boundary);
CREATE INDEX idx_gist_dom_emergency_incidents_location ON dom_emergency_incidents USING gist(location);
CREATE INDEX idx_gist_dom_natural_resources_boundary ON dom_natural_resources USING gist(boundary);
CREATE INDEX idx_gist_dom_transport_routes_geom ON dom_transport_routes USING gist(route_geometry);

-- ============================================================================
-- PART 6-D: HNSW VECTOR INDEXES (AI Semantic Search)
-- ============================================================================

CREATE INDEX idx_hnsw_core_humans_embedding ON core_humans USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_org_organisations_embedding ON org_organisations USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_srv_services_embedding ON srv_services USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_knw_laws_embedding ON knw_laws USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_knw_law_sections_embedding ON knw_law_sections USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_knw_articles_embedding ON knw_articles USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_knw_faqs_embedding ON knw_faqs USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_pub_notices_embedding ON pub_notices USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_pub_gazette_embedding ON pub_gazette_entries USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_opp_opportunities_embedding ON opp_opportunities USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_dom_tenders_embedding ON dom_tenders USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_dom_heritage_embedding ON dom_heritage_sites USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_dom_treaties_embedding ON dom_treaties USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_jrn_templates_embedding ON jrn_templates USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_ai_messages_intent_vector ON ai_messages USING hnsw (intent_vector vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX idx_hnsw_ai_search_query_vector ON ai_search_logs USING hnsw (query_vector vector_cosine_ops) WITH (m = 16, ef_construction = 64);

-- ============================================================================
-- PART 6-E: FUNCTIONS
-- ============================================================================

-- Universal updated_at trigger function
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Universal audit log trigger function
CREATE OR REPLACE FUNCTION fn_audit_log()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO sys_audit_log(table_name, record_id, action, old_data, changed_at)
        VALUES (TG_TABLE_NAME, OLD.id, 'DELETE', row_to_json(OLD)::jsonb, NOW());
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO sys_audit_log(table_name, record_id, action, old_data, new_data, changed_at)
        VALUES (TG_TABLE_NAME, NEW.id, 'UPDATE', row_to_json(OLD)::jsonb, row_to_json(NEW)::jsonb, NOW());
        RETURN NEW;
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO sys_audit_log(table_name, record_id, action, new_data, changed_at)
        VALUES (TG_TABLE_NAME, NEW.id, 'INSERT', row_to_json(NEW)::jsonb, NOW());
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$;

-- Taxonomy path materialisation function
CREATE OR REPLACE FUNCTION fn_materialise_category_path()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    parent_path TEXT;
BEGIN
    IF NEW.parent_id IS NULL THEN
        NEW.path = '/' || NEW.slug || '/';
        NEW.depth = 0;
    ELSE
        SELECT path, depth INTO parent_path, NEW.depth
        FROM tax_categories WHERE id = NEW.parent_id;
        NEW.path = parent_path || NEW.slug || '/';
        NEW.depth = NEW.depth + 1;
    END IF;
    RETURN NEW;
END;
$$;

-- Journey reference number generator
CREATE OR REPLACE FUNCTION fn_generate_journey_ref()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.reference_number IS NULL THEN
        NEW.reference_number = 'JRN-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(NEW.id::TEXT, 1, 8));
    END IF;
    RETURN NEW;
END;
$$;

-- Interaction reference number generator
CREATE OR REPLACE FUNCTION fn_generate_interaction_ref()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.reference_number IS NULL THEN
        NEW.reference_number = 'INT-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(NEW.id::TEXT, 1, 8));
    END IF;
    RETURN NEW;
END;
$$;

-- ============================================================================
-- PART 6-F: TRIGGERS
-- ============================================================================

-- updated_at triggers on all mutable tables
CREATE TRIGGER trg_updated_at_core_humans        BEFORE UPDATE ON core_humans        FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_core_households     BEFORE UPDATE ON core_households     FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_org_organisations   BEFORE UPDATE ON org_organisations   FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_org_departments     BEFORE UPDATE ON org_departments     FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_srv_services        BEFORE UPDATE ON srv_services        FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_jrn_templates       BEFORE UPDATE ON jrn_templates       FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_jrn_instances       BEFORE UPDATE ON jrn_instances       FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_jrn_applications    BEFORE UPDATE ON jrn_applications    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_knw_laws            BEFORE UPDATE ON knw_laws            FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_knw_articles        BEFORE UPDATE ON knw_articles        FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_pub_notices         BEFORE UPDATE ON pub_notices         FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_legal_cases     BEFORE UPDATE ON dom_legal_cases     FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_health_records  BEFORE UPDATE ON dom_health_records  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_admissions      BEFORE UPDATE ON dom_admissions      FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_land_parcels    BEFORE UPDATE ON dom_land_parcels    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_buildings       BEFORE UPDATE ON dom_buildings       FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_vehicles        BEFORE UPDATE ON dom_vehicles        FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_env_permits     BEFORE UPDATE ON dom_environmental_permits FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_farms           BEFORE UPDATE ON dom_farms           FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_dom_emergency       BEFORE UPDATE ON dom_emergency_incidents FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_int_interactions    BEFORE UPDATE ON int_interactions    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_fin_accounts        BEFORE UPDATE ON fin_accounts        FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_fin_loans           BEFORE UPDATE ON fin_loans           FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_opp_opportunities   BEFORE UPDATE ON opp_opportunities   FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_ai_conversations    BEFORE UPDATE ON ai_conversations    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- Audit triggers on citizen-sensitive tables
CREATE TRIGGER trg_audit_core_humans        AFTER INSERT OR UPDATE OR DELETE ON core_humans        FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
CREATE TRIGGER trg_audit_core_identities    AFTER INSERT OR UPDATE OR DELETE ON core_identities    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
CREATE TRIGGER trg_audit_jrn_instances      AFTER INSERT OR UPDATE OR DELETE ON jrn_instances      FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
CREATE TRIGGER trg_audit_jrn_documents      AFTER INSERT OR UPDATE OR DELETE ON jrn_documents      FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
CREATE TRIGGER trg_audit_dom_land_parcels   AFTER INSERT OR UPDATE OR DELETE ON dom_land_parcels   FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
CREATE TRIGGER trg_audit_dom_land_ownership AFTER INSERT OR UPDATE OR DELETE ON dom_land_ownership FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
CREATE TRIGGER trg_audit_dom_health_records AFTER INSERT OR UPDATE OR DELETE ON dom_health_records FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
CREATE TRIGGER trg_audit_fin_transactions   AFTER INSERT OR UPDATE OR DELETE ON fin_transactions   FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

-- Taxonomy path trigger
CREATE TRIGGER trg_category_path BEFORE INSERT OR UPDATE ON tax_categories FOR EACH ROW EXECUTE FUNCTION fn_materialise_category_path();

-- Journey reference number trigger
CREATE TRIGGER trg_journey_ref BEFORE INSERT ON jrn_instances FOR EACH ROW EXECUTE FUNCTION fn_generate_journey_ref();

-- Interaction reference number trigger
CREATE TRIGGER trg_interaction_ref BEFORE INSERT ON int_interactions FOR EACH ROW EXECUTE FUNCTION fn_generate_interaction_ref();

-- ============================================================================
-- PART 6-G: ROW-LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on citizen-sensitive tables
ALTER TABLE core_humans           ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_identities       ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_biometrics       ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_sessions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_instances         ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_documents         ENABLE ROW LEVEL SECURITY;
ALTER TABLE jrn_payments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_health_records    ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_health_prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE dom_health_insurance  ENABLE ROW LEVEL SECURITY;
ALTER TABLE fin_accounts          ENABLE ROW LEVEL SECURITY;
ALTER TABLE fin_transactions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE int_interactions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE int_notifications     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages           ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Citizens can only see their own records
CREATE POLICY pol_core_humans_self ON core_humans
    FOR ALL USING (auth_provider_id = current_setting('app.current_user_auth_id', TRUE));

CREATE POLICY pol_core_identities_self ON core_identities
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

CREATE POLICY pol_core_biometrics_self ON core_biometrics
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

CREATE POLICY pol_core_sessions_self ON core_sessions
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

CREATE POLICY pol_jrn_instances_self ON jrn_instances
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

CREATE POLICY pol_jrn_documents_self ON jrn_documents
    FOR ALL USING (instance_id IN (SELECT id FROM jrn_instances WHERE human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE))));

CREATE POLICY pol_health_records_self ON dom_health_records
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

CREATE POLICY pol_fin_accounts_self ON fin_accounts
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

CREATE POLICY pol_int_interactions_self ON int_interactions
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

CREATE POLICY pol_int_notifications_self ON int_notifications
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

CREATE POLICY pol_ai_conversations_self ON ai_conversations
    FOR ALL USING (human_id IN (SELECT id FROM core_humans WHERE auth_provider_id = current_setting('app.current_user_auth_id', TRUE)));

-- ============================================================================
-- PART 6-H: MATERIALIZED VIEWS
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
    s.processing_time_days,
    s.is_active,
    o.legal_name AS provider_name,
    o.slug AS provider_slug,
    o.type AS provider_type,
    c.name AS category_name,
    c.slug AS category_slug,
    d.name AS domain_name,
    d.code AS domain_code,
    ARRAY_AGG(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL) AS tags
FROM srv_services s
JOIN org_organisations o ON s.org_id = o.id
JOIN tax_categories c ON s.category_id = c.id
JOIN tax_domains d ON c.domain_id = d.id
LEFT JOIN srv_service_tags st ON s.id = st.service_id
LEFT JOIN tax_tags t ON st.tag_id = t.id
WHERE s.is_active = TRUE
GROUP BY s.id, o.legal_name, o.slug, o.type, c.name, c.slug, d.name, d.code;

CREATE UNIQUE INDEX idx_mv_service_directory_id ON mv_service_directory(id);
CREATE INDEX idx_mv_service_directory_domain ON mv_service_directory(domain_code);
CREATE INDEX idx_mv_service_directory_category ON mv_service_directory(category_slug);

CREATE MATERIALIZED VIEW mv_organisation_directory AS
SELECT
    o.id,
    o.legal_name,
    o.slug,
    o.acronym,
    o.type,
    o.website_url,
    o.description,
    o.operating_status,
    o.verification_status,
    j.name AS jurisdiction_name,
    j.level AS jurisdiction_level,
    c.name AS category_name,
    COUNT(DISTINCT s.id) AS service_count
FROM org_organisations o
LEFT JOIN loc_jurisdictions j ON o.jurisdiction_id = j.id
LEFT JOIN tax_categories c ON o.category_id = c.id
LEFT JOIN srv_services s ON s.org_id = o.id AND s.is_active = TRUE
WHERE o.is_active = TRUE
GROUP BY o.id, j.name, j.level, c.name;

CREATE UNIQUE INDEX idx_mv_org_directory_id ON mv_organisation_directory(id);
CREATE INDEX idx_mv_org_directory_type ON mv_organisation_directory(type);
CREATE INDEX idx_mv_org_directory_jurisdiction ON mv_organisation_directory(jurisdiction_name);

CREATE MATERIALIZED VIEW mv_opportunity_board AS
SELECT
    op.id,
    op.opp_type,
    op.title,
    op.plain_summary,
    op.value_amount,
    op.currency,
    op.opens_at,
    op.closes_at,
    op.is_active,
    o.legal_name AS org_name,
    o.slug AS org_slug,
    j.name AS jurisdiction_name,
    c.name AS category_name,
    d.name AS domain_name
FROM opp_opportunities op
JOIN org_organisations o ON op.org_id = o.id
LEFT JOIN loc_jurisdictions j ON op.jurisdiction_id = j.id
JOIN tax_categories c ON op.category_id = c.id
JOIN tax_domains d ON c.domain_id = d.id
WHERE op.is_active = TRUE AND (op.closes_at IS NULL OR op.closes_at > NOW());

CREATE UNIQUE INDEX idx_mv_opportunity_board_id ON mv_opportunity_board(id);
CREATE INDEX idx_mv_opportunity_board_type ON mv_opportunity_board(opp_type);
CREATE INDEX idx_mv_opportunity_board_closes ON mv_opportunity_board(closes_at);
