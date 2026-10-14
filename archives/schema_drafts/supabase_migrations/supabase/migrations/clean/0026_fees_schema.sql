-- Migration: 0026_fees_schema.sql
-- Source: UERS Chapter 34 (Fee Management & Revenue Tokenization Domain
--         Entities), DAC Chapter 28 (Fee Management & Revenue Tokenization
--         Domain)
--
-- Continues the Chapter/Section citation format adopted from 0009 onward
-- (see 0009's header note: pilcrow numbers used in 0005-0008 are not
-- verifiable against the source .docx files). This migration was produced
-- against the actual uploaded UERS/DAC .docx text (converted via pandoc),
-- not reconstructed from memory -- entity names, classifications, and the
-- Relationship Register below are transcribed directly from UERS Chapter 34.
-- dependency_rank continues the sequence from 0025 (forms = 21).
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS fees;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('fees', 'Fee Management & Revenue Tokenization Domain', 'UERS Chapter 34', 22)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- fees.fee_schedules (UERS Ch.34: "A versioned, effective-dated canonical
-- definition of the tariff structure applicable to a specific Service,
-- authorized by reference to an official legal gazette entry.")
-- Classification: Official Data, Regulated Data. Many-to-One RESTRICT to
-- ckm.fees (the canonical Fee it prices). Effective-dated per Chapter 12
-- (DSS Chapter J pattern): carries the temporal bi-temporal columns
-- directly on this table rather than a separate composition table, since
-- UERS Ch.34 describes the Schedule itself as "versioned, effective-dated"
-- (the entity IS the version, unlike Spatial Boundary/Spatial Version,
-- 0011, where boundary and version are two distinct entities) -- flagged
-- as an interpretive choice: a separate fees.fee_schedule_versions table
-- would also be defensible, but would introduce a second entity UERS
-- Ch.34 does not itself register.
-- ----------------------------------------------------------------------------
CREATE TABLE fees.fee_schedules (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fee_id                       UUID NOT NULL REFERENCES ckm.fees(id) ON DELETE RESTRICT,
    effective_start              TIMESTAMPTZ NOT NULL, -- "versioned, effective-dated" -- DSS Chapter J bi-temporal pattern, applied directly per this table's own entity description
    effective_end                TIMESTAMPTZ,
    recorded_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- GAP: no gazette-reference column specified beyond "authorized by
    -- reference to an official legal gazette entry" -- no shape given for
    -- how the gazette citation itself is stored.
    owning_domain               TEXT NOT NULL DEFAULT 'Fee Management & Revenue Tokenization Domain',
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
    -- Non-overlap of Effective Periods for the same Fee (UERS §56.6, DSS
    -- Chapter J): enforced structurally, not by CHECK, same pattern as
    -- geospatial.spatial_versions (0011).
    EXCLUDE USING gist (
        fee_id WITH =,
        tstzrange(effective_start, effective_end) WITH &&
    )
);

CREATE INDEX idx_fee_schedules_fee_id ON fees.fee_schedules (fee_id);

CREATE OR REPLACE TRIGGER trg_fee_schedules_updated_at BEFORE UPDATE ON fees.fee_schedules
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_fee_schedules_lifecycle BEFORE UPDATE ON fees.fee_schedules
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_fee_schedules_audit AFTER INSERT OR UPDATE OR DELETE ON fees.fee_schedules
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE fees.fee_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees.fee_schedules FORCE ROW LEVEL SECURITY;
-- Official Data default (DSS Part VIII): unrestricted SELECT, role-gated write.
DROP POLICY IF EXISTS fee_schedules_public_select ON fees.fee_schedules;
CREATE POLICY fee_schedules_public_select ON fees.fee_schedules FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- fees.fee_line_items (UERS Ch.34: "A discrete charge component within a
-- Fee Schedule, carrying its amount, currency, and applicable
-- conditions.") Classification: Official Data, Regulated Data.
-- Composition CASCADE from Fee Schedule. currency_reference_id completes
-- i18n.currency_references (0019), which was built without a consumer FK
-- at the time, per the higher-dependency-schema-holds-the-column pattern
-- used throughout this migration set.
-- ----------------------------------------------------------------------------
CREATE TABLE fees.fee_line_items (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fee_schedule_id              UUID NOT NULL REFERENCES fees.fee_schedules(id) ON DELETE CASCADE,
    currency_reference_id         UUID NOT NULL REFERENCES i18n.currency_references(id) ON DELETE RESTRICT,
    amount                        NUMERIC(18,4) NOT NULL, -- "amount" -- type and precision named directly and verbatim in UERS Ch.34 (numeric(18,4)); FLOAT/DOUBLE PRECISION constitutionally prohibited per the same source
    -- GAP: no condition column specified beyond "applicable conditions" --
    -- no shape given for how a condition is expressed.
    owning_domain               TEXT NOT NULL DEFAULT 'Fee Management & Revenue Tokenization Domain',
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
    CONSTRAINT chk_fee_line_items_amount_nonnegative CHECK (amount >= 0)
);

CREATE INDEX idx_fee_line_items_schedule_id ON fees.fee_line_items (fee_schedule_id);
CREATE INDEX idx_fee_line_items_currency_id ON fees.fee_line_items (currency_reference_id);

CREATE OR REPLACE TRIGGER trg_fee_line_items_updated_at BEFORE UPDATE ON fees.fee_line_items
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_fee_line_items_lifecycle BEFORE UPDATE ON fees.fee_line_items
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_fee_line_items_audit AFTER INSERT OR UPDATE OR DELETE ON fees.fee_line_items
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE fees.fee_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees.fee_line_items FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS fee_line_items_public_select ON fees.fee_line_items;
CREATE POLICY fee_line_items_public_select ON fees.fee_line_items FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- fees.fee_transactions (UERS Ch.34: "An immutable financial ledger record
-- of a specific fee payment or waiver event, created at the moment of
-- payment initiation and never subsequently altered. Amount stored as
-- numeric(18,4); floating-point types constitutionally prohibited.")
-- Classification: Operational Data, Regulated Data. Many-to-One RESTRICT
-- to Fee Schedule ("locks to the schedule version in force at payment
-- time, for permanent audit reproducibility" -- the FK, by pointing to a
-- specific fee_schedules row rather than a mutable "current" pointer,
-- already provides this guarantee, same reasoning as forms.form_submissions
-- (0025)).
--
-- One of the four Appendix E tables PIS Part IX names as qualifying for
-- native partitioning (Audit/Financial classification + append-only
-- growth), alongside audit.audit_events (0002), integration.
-- integration_log_entries (0020), and trust.trust_history (0010).
-- Partitioning itself remains deferred as Level 4/Part IX tuning per the
-- same reasoning applied throughout (partition key would be recorded_at,
-- quarterly, per PIS Appendix E).
-- ----------------------------------------------------------------------------
CREATE TABLE fees.fee_transactions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fee_schedule_id              UUID NOT NULL REFERENCES fees.fee_schedules(id) ON DELETE RESTRICT,
    amount                        NUMERIC(18,4) NOT NULL, -- type/precision named directly and verbatim in UERS Ch.34
    recorded_at                   TIMESTAMPTZ NOT NULL DEFAULT now(), -- named partition key per PIS Appendix E; see note above
    owning_domain               TEXT NOT NULL DEFAULT 'Fee Management & Revenue Tokenization Domain',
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
    CONSTRAINT chk_fee_transactions_amount_nonnegative CHECK (amount >= 0)
);

CREATE INDEX idx_fee_transactions_schedule_id ON fees.fee_transactions (fee_schedule_id);
CREATE INDEX idx_fee_transactions_recorded_at ON fees.fee_transactions (recorded_at);

CREATE OR REPLACE TRIGGER trg_fee_transactions_audit AFTER INSERT OR UPDATE OR DELETE ON fees.fee_transactions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "created at the moment of payment
-- initiation and never subsequently altered" (UERS Ch.34) is a stronger
-- guarantee than forward-only lifecycle progression -- applying
-- enforce_lifecycle_sequence() here would imply the row is expected to
-- transition at all, understating the immutability requirement, same
-- reasoning as udre.decision_traces (0009). True UPDATE-blocking
-- immutability enforcement is not yet realized by any shared function in
-- 0004 (same flagged gap as decision_traces); a dedicated
-- enforce_fee_transaction_immutability() trigger belongs in the
-- shared-functions layer, not invented ad hoc here.

ALTER TABLE fees.fee_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees.fee_transactions FORCE ROW LEVEL SECURITY;
-- Regulated + Operational Data, financial ledger -> append-only default
-- per DSS Part VIII's Audit/Financial family (Highest Protection
-- Prevails), closed pending Part VIII role provisioning, same placeholder
-- pattern used throughout this migration set.
DROP POLICY IF EXISTS fee_transactions_no_select_yet ON fees.fee_transactions;
CREATE POLICY fee_transactions_no_select_yet ON fees.fee_transactions FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- fees.revenue_allocation_records (UERS Ch.34: "An immutable breakdown of
-- a Fee Transaction's total into recipient authority shares (e.g.,
-- national government, county government, service agency), summing
-- exactly to the transaction total.") Classification: Operational Data,
-- Regulated Data. Composition CASCADE from Fee Transaction.
--
-- "summing exactly to the transaction total" (UERS Ch.34) is a
-- cross-row aggregate constraint that a single-row CHECK cannot express;
-- PostgreSQL has no native declarative constraint for "child rows sum to
-- parent value" (unlike the EXCLUDE-based non-overlap pattern, which IS
-- expressible declaratively). This requires a dedicated trigger function
-- -- named per Part IX's enforce_<rule>() convention but not yet defined
-- in the shared-functions layer (0004), so it is flagged here rather than
-- invented ad hoc: enforce_revenue_allocation_sums_to_transaction() belongs
-- alongside enforce_lifecycle_sequence() and peers as shared, reusable
-- infrastructure, not a one-off trigger body written into this migration.
-- ----------------------------------------------------------------------------
CREATE TABLE fees.revenue_allocation_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fee_transaction_id           UUID NOT NULL REFERENCES fees.fee_transactions(id) ON DELETE CASCADE,
    -- GAP: no recipient-authority/share-amount column specified beyond
    -- "recipient authority shares (e.g., national government, county
    -- government, service agency)" -- these are illustrative examples in
    -- prose, not an enumerated attribute value set (same "e.g." treatment
    -- as integration.integration_endpoints' interface-type examples, 0020);
    -- the share amount itself would also need a NUMERIC(18,4) column
    -- mirroring fee_transactions.amount, but no name is given for either
    -- the recipient-authority reference or the share amount.
    owning_domain               TEXT NOT NULL DEFAULT 'Fee Management & Revenue Tokenization Domain',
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

CREATE INDEX idx_revenue_allocation_records_txn_id ON fees.revenue_allocation_records (fee_transaction_id);

CREATE OR REPLACE TRIGGER trg_revenue_allocation_records_audit AFTER INSERT OR UPDATE OR DELETE ON fees.revenue_allocation_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable breakdown," owned entirely
-- by its (also immutable) parent transaction -- same reasoning as
-- fee_transactions above.

ALTER TABLE fees.revenue_allocation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees.revenue_allocation_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS revenue_allocation_records_no_select_yet ON fees.revenue_allocation_records;
CREATE POLICY revenue_allocation_records_no_select_yet ON fees.revenue_allocation_records FOR SELECT
    USING (false); -- inherits its parent transaction's closed posture, see note above

-- ----------------------------------------------------------------------------
-- fees.payment_states (UERS Ch.34: "The current lifecycle position of a
-- Fee Transaction (initiated -> pending -> confirmed -> settled -> failed
-- -> refunded), governed as a state machine with constitutionally valid
-- transitions only.") Classification: Operational Data. One-to-One
-- Composition CASCADE from Fee Transaction ("state is inseparable from its
-- transaction") -- realized as a shared-primary-key specialization per
-- Chapter F, same pattern as communication.delivery_receipts (0014) and
-- documents.file_hashes (0024).
--
-- The exact six-value state machine is named directly and verbatim in
-- UERS Ch.34, so a CHECK enum is added here (unlike the withheld
-- boundary_level/interface-type enums elsewhere, this list is presented
-- as the entity's actual defining value set, not illustrative prose
-- examples). "Constitutionally valid transitions only" implies a
-- state-machine-specific transition graph narrower than simple
-- forward-only -- this is NOT the same graph as the universal
-- lifecycle_status stage_order (proposed...archived), so
-- enforce_lifecycle_sequence() is not applied to this column; a dedicated
-- enforce_payment_state_transition() trigger would be required to
-- validate the specific six-state graph, and is flagged here as
-- not-yet-built shared-functions-layer work rather than invented ad hoc.
-- ----------------------------------------------------------------------------
CREATE TABLE fees.payment_states (
    id                          UUID PRIMARY KEY REFERENCES fees.fee_transactions(id) ON DELETE CASCADE,
    state                        TEXT NOT NULL DEFAULT 'initiated' CHECK (state IN (
                                    'initiated','pending','confirmed','settled','failed','refunded'
                                 )) -- exact six states named verbatim in UERS Ch.34
);

COMMENT ON TABLE fees.payment_states IS
    'Shared-primary-key specialization (One-to-One Composition) of '
    'fees.fee_transactions, per DSS Chapter F pattern (UERS Ch.34). State '
    'transition validation (enforce_payment_state_transition()) is a '
    'flagged shared-functions gap, not yet implemented -- see comment '
    'above this table in the migration source.';
-- No independent universal-column set or triggers: same reasoning as
-- audit.mutation_records (0002) and peers -- the parent row's own
-- triggers already govern this shared identity. An audit trigger IS still
-- useful here specifically because state changes are the operationally
-- interesting event this table exists to capture:
CREATE OR REPLACE TRIGGER trg_payment_states_audit AFTER INSERT OR UPDATE OR DELETE ON fees.payment_states
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE fees.payment_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees.payment_states FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS payment_states_no_select_yet ON fees.payment_states;
CREATE POLICY payment_states_no_select_yet ON fees.payment_states FOR SELECT
    USING (false); -- inherits its parent transaction's closed posture

-- ----------------------------------------------------------------------------
-- fees.fee_waivers (UERS Ch.34: "A governed exception record authorizing a
-- reduction or elimination of a Fee for a specific citizen or case,
-- traceable to the Rule or authority that granted it.") Classification:
-- Operational Data, Regulated Data. Many-to-One RESTRICT to Fee
-- Transaction and to udre.rules (specific version -- "traces to its
-- authorizing rule version," same specific-FK-provides-version-lock
-- reasoning as fee_schedules above).
-- ----------------------------------------------------------------------------
CREATE TABLE fees.fee_waivers (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fee_transaction_id           UUID NOT NULL REFERENCES fees.fee_transactions(id) ON DELETE RESTRICT,
    rule_id                      UUID NOT NULL REFERENCES udre.rules(id) ON DELETE RESTRICT,
    -- GAP: no waiver-reason/amount column specified beyond "authorizing a
    -- reduction or elimination of a Fee" -- no shape given for whether the
    -- waiver is partial (reduction) or total (elimination), or how that
    -- distinction is stored.
    owning_domain               TEXT NOT NULL DEFAULT 'Fee Management & Revenue Tokenization Domain',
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

CREATE INDEX idx_fee_waivers_txn_id ON fees.fee_waivers (fee_transaction_id);
CREATE INDEX idx_fee_waivers_rule_id ON fees.fee_waivers (rule_id);

CREATE OR REPLACE TRIGGER trg_fee_waivers_updated_at BEFORE UPDATE ON fees.fee_waivers
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_fee_waivers_lifecycle BEFORE UPDATE ON fees.fee_waivers
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_fee_waivers_audit AFTER INSERT OR UPDATE OR DELETE ON fees.fee_waivers
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE fees.fee_waivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees.fee_waivers FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS fee_waivers_no_select_yet ON fees.fee_waivers;
CREATE POLICY fee_waivers_no_select_yet ON fees.fee_waivers FOR SELECT
    USING (false); -- Regulated + Operational, financial-adjacent -> closed default, Highest Protection Prevails

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.34, verified in source): Fee
-- Transaction rows are unalterable after creation (DAC §28 financial
-- immutability) -- realized above by omitting updated_at/lifecycle
-- triggers on fee_transactions and revenue_allocation_records, and
-- flagging the stronger UPDATE-blocking enforcement as shared-functions
-- gap. Fee pricing resolves only to official legal gazette updates (DAC
-- §28) -- no structural mechanism enforces this; it is a governance
-- process, not a declarative constraint. Fee waivers and subsidies are
-- computed through UDRE (Chapter 17) rules, never ad hoc data entry --
-- realized by fee_waivers.rule_id being NOT NULL (every waiver MUST cite
-- a rule; there is no path to create a waiver without one).
--
-- Constraint & Integrity Notes: tables carrying Regulated/Audit
-- classification here (fee_schedules, fee_line_items, fee_transactions,
-- revenue_allocation_records, fee_waivers -- effectively the whole schema)
-- are subject to §56.5 non-destructive immutability: DELETE revoked at
-- the role level (Part VIII, deferred as in every prior migration).
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0027 workflow queue schema · SQL
-- ============================================================================
