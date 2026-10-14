-- Migration: 0010_trust_schema.sql
-- Source: UERS Chapter 18 (Trust Infrastructure Domain Entities)
--         UERS Chapter 53 (Trust Infrastructure Cross-Domain Relationships)
--         DSS Chapter 18 (Trust Infrastructure Schema)
--         DSS Chapter I (Trust Attachment Implementation)
--         DAC Chapter 12 (Trust Infrastructure Domain)
--
-- See 0009's header note on citation format (Chapter/Section, not ¶-number).
--
-- SCOPE: Same discipline as prior migrations. One notable departure from
-- that discipline is itself constitutionally mandated: DSS Chapter I states
-- plainly that Trust Profile's subject reference is "the one
-- constitutionally-necessary departure from declarative referential
-- integrity in this Specification" -- a polymorphic subject_schema/
-- subject_table/subject_id discriminator enforced by a trigger
-- (enforce_trust_subject_exists()) rather than a physical foreign key,
-- because a single FK cannot span the arbitrary set of subject tables
-- across all domains that can receive a Trust Profile. This migration
-- implements that pattern as specified, including the trigger function DSS
-- Chapter I names but does not itself define.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS trust;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('trust', 'Trust Infrastructure Domain', 'UERS Chapter 18', 6)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- trust.trust_dimensions  (UERS Ch.18 Entity Register: Trust Dimension)
-- "One of the fourteen constitutional axes of trust evaluation fixed by
-- DAC §12." Unlike most cross-document gaps in this project, UERS Ch.18
-- ITSELF makes the citation to DAC §12 explicit and direct -- this is not
-- an unsupported borrowing from a Level 2 document, it is UERS deferring to
-- DAC by its own stated design. DAC Chapter 12 names the fourteen axes
-- verbatim: Accuracy, Reliability, Timeliness, Transparency,
-- Accountability, Responsiveness, Compliance, Availability, Integrity,
-- Accessibility, Security, Consistency, Citizen Experience, Institutional
-- Capacity ("extensible only by amendment"). Seeded below as the governed,
-- closed set the constitution requires -- not invented, and not left as a
-- gap, since the citation chain here is complete and verified.
-- Classification: Metadata.
-- ----------------------------------------------------------------------------
CREATE TABLE trust.trust_dimensions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                        TEXT NOT NULL UNIQUE, -- one of the fourteen DAC §12 axes; extensible only by constitutional amendment
    owning_domain               TEXT NOT NULL DEFAULT 'Trust Infrastructure Domain',
    lifecycle_status             TEXT NOT NULL DEFAULT 'proposed' CHECK (lifecycle_status IN (
                                    'proposed','under_review','verified','validated',
                                    'approved','published','active','superseded','retired','archived'
                                 )),
    lifecycle_transitioned_at   TIMESTAMPTZ,
    lifecycle_transitioned_by   UUID REFERENCES identity.users(id),
    lifecycle_transition_rationale TEXT,
    provenance_record_id        UUID NOT NULL REFERENCES knowledge_governance.provenance_records(id),
    known_since                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_trust_dimensions_updated_at BEFORE UPDATE ON trust.trust_dimensions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_trust_dimensions_lifecycle BEFORE UPDATE ON trust.trust_dimensions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_trust_dimensions_audit AFTER INSERT OR UPDATE OR DELETE ON trust.trust_dimensions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE trust.trust_dimensions ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust.trust_dimensions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS trust_dimensions_authenticated_select ON trust.trust_dimensions;
CREATE POLICY trust_dimensions_authenticated_select ON trust.trust_dimensions FOR SELECT
    USING (auth.role() = 'authenticated');

-- Seed rows are inserted directly against provenance-required columns via a
-- bootstrap provenance record, since the fourteen dimensions are
-- constitutional fixtures rather than governed knowledge acquired from an
-- external source. A minimal provenance record is created and consumed in
-- one statement (WITH ... RETURNING) so no separate lookup query is needed.
WITH seed_provenance AS (
    INSERT INTO knowledge_governance.provenance_records (acquisition_method, verification_status)
    VALUES ('constitutional_seed', 'verified')
    RETURNING id
)
INSERT INTO trust.trust_dimensions (name, provenance_record_id)
SELECT dim, seed_provenance.id
FROM unnest(ARRAY[
    'Accuracy','Reliability','Timeliness','Transparency','Accountability',
    'Responsiveness','Compliance','Availability','Integrity','Accessibility',
    'Security','Consistency','Citizen Experience','Institutional Capacity'
]) AS dim, seed_provenance;

-- ----------------------------------------------------------------------------
-- trust.trust_profiles  (UERS Ch.18 Entity Register: Trust Profile)
-- "The single attached evaluative record of an entity's trustworthiness."
-- Polymorphic One-to-One subject, per DSS Chapter I: subject_schema +
-- subject_table + subject_id discriminator, UNIQUE (not a declarative FK),
-- enforced by enforce_trust_subject_exists() below. Classification: Trust Data.
-- ----------------------------------------------------------------------------
CREATE TABLE trust.trust_profiles (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema              TEXT NOT NULL,
    subject_table                TEXT NOT NULL,
    subject_id                   UUID NOT NULL,
    owning_domain               TEXT NOT NULL DEFAULT 'Trust Infrastructure Domain',
    lifecycle_status             TEXT NOT NULL DEFAULT 'proposed' CHECK (lifecycle_status IN (
                                    'proposed','under_review','verified','validated',
                                    'approved','published','active','superseded','retired','archived'
                                 )),
    lifecycle_transitioned_at   TIMESTAMPTZ,
    lifecycle_transitioned_by   UUID REFERENCES identity.users(id),
    lifecycle_transition_rationale TEXT,
    provenance_record_id        UUID NOT NULL REFERENCES knowledge_governance.provenance_records(id),
    known_since                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (subject_schema, subject_table, subject_id) -- One-to-One per UERS Ch.18 / DSS Ch.18
);

CREATE INDEX idx_trust_profiles_subject ON trust.trust_profiles (subject_schema, subject_table, subject_id); -- discriminator-leading, per DSS Part VII

CREATE OR REPLACE TRIGGER trg_trust_profiles_updated_at BEFORE UPDATE ON trust.trust_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_trust_profiles_lifecycle BEFORE UPDATE ON trust.trust_profiles
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_trust_profiles_audit AFTER INSERT OR UPDATE OR DELETE ON trust.trust_profiles
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

-- enforce_trust_subject_exists() -- DSS Chapter I / DSS Part IX's named
-- canonical function set. Verifies, via dynamic SQL against the
-- discriminator columns, that a row with id = subject_id actually exists
-- in subject_schema.subject_table. This is the trigger-based compensating
-- control DSS Chapter I requires in place of a declarative FK.
CREATE OR REPLACE FUNCTION enforce_trust_subject_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.subject_schema, NEW.subject_table)
        INTO found_id
        USING NEW.subject_id;

    IF found_id IS NULL THEN
        RAISE EXCEPTION
            'Trust Profile subject not found: %.%(%) does not exist (DSS Chapter I)',
            NEW.subject_schema, NEW.subject_table, NEW.subject_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_trust_profiles_subject_exists BEFORE INSERT OR UPDATE ON trust.trust_profiles
    FOR EACH ROW EXECUTE FUNCTION enforce_trust_subject_exists();

-- Cascade-on-subject-delete ("One-to-One, CASCADE -> subject Canonical
-- Entity," UERS Ch.53) cannot be realized as a declarative ON DELETE
-- CASCADE against a polymorphic target. DSS Chapter I compensates with a
-- nightly verify_trust_subject_integrity() reconciliation job rather than a
-- per-subject-table trigger; that scheduled job is Part IX operational
-- infrastructure not yet built in this migration set. FLAGGED, matching
-- Chapter I's own acknowledgment that this is a deliberate, compensated
-- departure rather than an oversight.

ALTER TABLE trust.trust_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust.trust_profiles FORCE ROW LEVEL SECURITY;
-- Trust Data has no explicit RLS default stated in DSS Part VIII (only
-- Personal/Sensitive Personal, Official/Public, Audit/Financial are named).
-- Nearest documented analogue applied: Official Data's open-SELECT default,
-- since DAC Ch.12's "Explainable Trust (never a black box)" principle
-- points toward citizen-visible trust signals rather than restricted ones.
-- Flagged as inferred, not a stated default.
DROP POLICY IF EXISTS trust_profiles_public_select ON trust.trust_profiles;
CREATE POLICY trust_profiles_public_select ON trust.trust_profiles FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- trust.trust_evidences  (UERS Ch.18 Entity Register: Trust Evidence)
-- Classification: Trust Data. No FK named for this table in the Chapter 18
-- Relationship Register beyond being the target of Trust Score's FK (added
-- below). UERS Ch.53 (cross-domain) additionally names Signature Validation
-- Record (Chapter 46, not yet built) -(Many-to-One, RESTRICT)-> Trust
-- Evidence; deferred, not yet addable.
-- ----------------------------------------------------------------------------
CREATE TABLE trust.trust_evidences (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no reference-type/payload columns specified (UERS Ch.18: "a
    -- discrete, governed reference supporting a Trust Score" -- no shape given).
    owning_domain               TEXT NOT NULL DEFAULT 'Trust Infrastructure Domain',
    lifecycle_status             TEXT NOT NULL DEFAULT 'proposed' CHECK (lifecycle_status IN (
                                    'proposed','under_review','verified','validated',
                                    'approved','published','active','superseded','retired','archived'
                                 )),
    lifecycle_transitioned_at   TIMESTAMPTZ,
    lifecycle_transitioned_by   UUID REFERENCES identity.users(id),
    lifecycle_transition_rationale TEXT,
    provenance_record_id        UUID NOT NULL REFERENCES knowledge_governance.provenance_records(id),
    known_since                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_trust_evidences_updated_at BEFORE UPDATE ON trust.trust_evidences
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_trust_evidences_lifecycle BEFORE UPDATE ON trust.trust_evidences
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_trust_evidences_audit AFTER INSERT OR UPDATE OR DELETE ON trust.trust_evidences
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE trust.trust_evidences ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust.trust_evidences FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS trust_evidences_public_select ON trust.trust_evidences;
CREATE POLICY trust_evidences_public_select ON trust.trust_evidences FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- trust.trust_benchmarks  (UERS Ch.18 Entity Register: Trust Benchmark)
-- "A governed reference standard (global/regional/national/organizational/
-- service-specific)." The scope enumeration is given verbatim in the UERS
-- entity description itself (not merely a DAC cross-reference), so
-- benchmark_scope is added directly, citation-supported, same as
-- taxonomy.hierarchies.hierarchy_kind in 0007. Classification: Trust Data.
-- ----------------------------------------------------------------------------
CREATE TABLE trust.trust_benchmarks (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    benchmark_scope             TEXT NOT NULL CHECK (benchmark_scope IN (
                                    'global','regional','national','organizational','service_specific'
                                 )), -- exact five scopes named verbatim in UERS Ch.18
    -- GAP: no name/reference-value columns specified beyond the scope enumeration.
    owning_domain               TEXT NOT NULL DEFAULT 'Trust Infrastructure Domain',
    lifecycle_status             TEXT NOT NULL DEFAULT 'proposed' CHECK (lifecycle_status IN (
                                    'proposed','under_review','verified','validated',
                                    'approved','published','active','superseded','retired','archived'
                                 )),
    lifecycle_transitioned_at   TIMESTAMPTZ,
    lifecycle_transitioned_by   UUID REFERENCES identity.users(id),
    lifecycle_transition_rationale TEXT,
    provenance_record_id        UUID NOT NULL REFERENCES knowledge_governance.provenance_records(id),
    known_since                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_trust_benchmarks_updated_at BEFORE UPDATE ON trust.trust_benchmarks
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_trust_benchmarks_lifecycle BEFORE UPDATE ON trust.trust_benchmarks
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_trust_benchmarks_audit AFTER INSERT OR UPDATE OR DELETE ON trust.trust_benchmarks
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE trust.trust_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust.trust_benchmarks FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS trust_benchmarks_public_select ON trust.trust_benchmarks;
CREATE POLICY trust_benchmarks_public_select ON trust.trust_benchmarks FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- trust.trust_scores  (UERS Ch.18 Entity Register: Trust Score)
-- Composition CASCADE from Trust Profile: "Trust Profile -(One-to-Many,
-- Composition, CASCADE)-> Trust Score, one per Trust Dimension per
-- evaluation cycle." Many-to-One RESTRICT to Trust Evidence and Trust
-- Benchmark. The dimension_id FK is drawn from the parenthetical clause
-- ("one per Trust Dimension per evaluation cycle") embedded in that same
-- registered relationship line, not from a separately bulleted
-- relationship -- flagged for schema-review confirmation, since it is
-- inferred from a clause rather than its own bullet, but unlike the
-- Decision Tree->Rule gap in 0009 it is not entirely unregistered.
-- Classification: Trust Data.
-- ----------------------------------------------------------------------------
CREATE TABLE trust.trust_scores (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trust_profile_id            UUID NOT NULL REFERENCES trust.trust_profiles(id) ON DELETE CASCADE,
    trust_dimension_id          UUID NOT NULL REFERENCES trust.trust_dimensions(id) ON DELETE RESTRICT, -- INFERRED from parenthetical clause; see note above
    trust_evidence_id           UUID NOT NULL REFERENCES trust.trust_evidences(id) ON DELETE RESTRICT,
    trust_benchmark_id          UUID NOT NULL REFERENCES trust.trust_benchmarks(id) ON DELETE RESTRICT,
    -- GAP: no value column specified. UERS Ch.18 describes Trust Score as "a
    -- versioned, explainable, reproducible numeric OR categorical
    -- assessment" -- the exact type is left as an explicit either/or by the
    -- source text itself, which is precisely the kind of column-shape
    -- ambiguity DSS Part XII reserves for Data Dictionary completion.
    -- Inventing either a NUMERIC or a TEXT column would silently resolve an
    -- ambiguity the UERS deliberately left open.
    owning_domain               TEXT NOT NULL DEFAULT 'Trust Infrastructure Domain',
    lifecycle_status             TEXT NOT NULL DEFAULT 'proposed' CHECK (lifecycle_status IN (
                                    'proposed','under_review','verified','validated',
                                    'approved','published','active','superseded','retired','archived'
                                 )),
    lifecycle_transitioned_at   TIMESTAMPTZ,
    lifecycle_transitioned_by   UUID REFERENCES identity.users(id),
    lifecycle_transition_rationale TEXT,
    provenance_record_id        UUID NOT NULL REFERENCES knowledge_governance.provenance_records(id),
    known_since                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_trust_scores_trust_profile_id ON trust.trust_scores (trust_profile_id);
CREATE INDEX idx_trust_scores_trust_dimension_id ON trust.trust_scores (trust_dimension_id);
CREATE INDEX idx_trust_scores_trust_evidence_id ON trust.trust_scores (trust_evidence_id);
CREATE INDEX idx_trust_scores_trust_benchmark_id ON trust.trust_scores (trust_benchmark_id);

CREATE OR REPLACE TRIGGER trg_trust_scores_updated_at BEFORE UPDATE ON trust.trust_scores
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_trust_scores_lifecycle BEFORE UPDATE ON trust.trust_scores
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_trust_scores_audit AFTER INSERT OR UPDATE OR DELETE ON trust.trust_scores
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE trust.trust_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust.trust_scores FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS trust_scores_public_select ON trust.trust_scores;
CREATE POLICY trust_scores_public_select ON trust.trust_scores FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- trust.trust_histories  (UERS Ch.18 Entity Register: Trust History)
-- "The immutable, longitudinal sequence of Trust Scores for an entity."
-- Classification: Trust Data, Audit Data. FLAGGED, NOT INVENTED: this
-- entity is registered but has NO relationship-register bullet at all in
-- Chapter 18 (the register's four bullets cover Profile->subject,
-- Profile->Score, Score->Evidence/Benchmark, and Event->Profile only --
-- History appears nowhere). Structurally it plausibly needs a
-- trust_profile_id FK to be queryable as "the sequence... for an entity,"
-- but adding one would be inventing a relationship the register never
-- establishes. Left as universal-columns-only, schema-review item.
-- Named in DSS Part VII as a partitioning candidate (monthly/quarterly,
-- range-partitioned on created_at) -- deferred as Level 4 tuning per that
-- same Part's own statement that boundary tuning is made against
-- production query load (same deferral pattern as audit.audit_events, 0002).
-- ----------------------------------------------------------------------------
CREATE TABLE trust.trust_histories (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owning_domain               TEXT NOT NULL DEFAULT 'Trust Infrastructure Domain',
    lifecycle_status             TEXT NOT NULL DEFAULT 'proposed' CHECK (lifecycle_status IN (
                                    'proposed','under_review','verified','validated',
                                    'approved','published','active','superseded','retired','archived'
                                 )),
    lifecycle_transitioned_at   TIMESTAMPTZ,
    lifecycle_transitioned_by   UUID REFERENCES identity.users(id),
    lifecycle_transition_rationale TEXT,
    provenance_record_id        UUID NOT NULL REFERENCES knowledge_governance.provenance_records(id),
    known_since                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_trust_histories_updated_at BEFORE UPDATE ON trust.trust_histories
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_trust_histories_audit AFTER INSERT OR UPDATE OR DELETE ON trust.trust_histories
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "immutable, longitudinal sequence" (UERS Ch.18)
-- reads as append-only, same reasoning as udre.decision_traces in 0009.

ALTER TABLE trust.trust_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust.trust_histories FORCE ROW LEVEL SECURITY;
-- Trust Data + Audit Data mix: Highest Protection Prevails (DSS Chapter D)
-- -> Audit Data's more restrictive append-only default applied.
DROP POLICY IF EXISTS trust_histories_no_select_yet ON trust.trust_histories;
CREATE POLICY trust_histories_no_select_yet ON trust.trust_histories FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- trust.trust_events  (UERS Ch.18 Entity Register: Trust Event)
-- Many-to-One RESTRICT to Trust Profile ("Trust Event -(Many-to-One,
-- RESTRICT)-> Trust Profile: events accumulate against a profile without
-- altering prior Trust History entries"). UERS Ch.53 additionally names
-- Trust Event -(Many-to-One, RESTRICT)-> Engagement Case (Citizen
-- Engagement Domain, Chapter 21, not yet built) -- deferred, not yet
-- addable, same pattern as identity.memberships.organization_id in 0005.
-- Classification: Trust Data.
-- ----------------------------------------------------------------------------
CREATE TABLE trust.trust_events (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trust_profile_id            UUID NOT NULL REFERENCES trust.trust_profiles(id) ON DELETE RESTRICT,
    -- engagement_case_id UUID -- DEFERRED: ckm/citizen_engagement.engagement_cases
    -- does not exist yet (UERS Chapter 21 not yet built in this migration set).
    -- GAP: no occurrence-description column specified (UERS Ch.18: "a
    -- discrete occurrence affecting an entity's Trust Profile" -- no shape given).
    owning_domain               TEXT NOT NULL DEFAULT 'Trust Infrastructure Domain',
    lifecycle_status             TEXT NOT NULL DEFAULT 'proposed' CHECK (lifecycle_status IN (
                                    'proposed','under_review','verified','validated',
                                    'approved','published','active','superseded','retired','archived'
                                 )),
    lifecycle_transitioned_at   TIMESTAMPTZ,
    lifecycle_transitioned_by   UUID REFERENCES identity.users(id),
    lifecycle_transition_rationale TEXT,
    provenance_record_id        UUID NOT NULL REFERENCES knowledge_governance.provenance_records(id),
    known_since                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_trust_events_trust_profile_id ON trust.trust_events (trust_profile_id);

CREATE OR REPLACE TRIGGER trg_trust_events_updated_at BEFORE UPDATE ON trust.trust_events
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_trust_events_lifecycle BEFORE UPDATE ON trust.trust_events
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_trust_events_audit AFTER INSERT OR UPDATE OR DELETE ON trust.trust_events
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE trust.trust_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust.trust_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS trust_events_public_select ON trust.trust_events;
CREATE POLICY trust_events_public_select ON trust.trust_events FOR SELECT
    USING (lifecycle_status IN ('published','active'));
-- ============================================================================
