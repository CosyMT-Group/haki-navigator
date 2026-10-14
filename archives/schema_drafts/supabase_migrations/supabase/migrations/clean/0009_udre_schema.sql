-- Migration: 0009_udre_schema.sql
-- Source: UERS Chapter 17 (Universal Decision & Rules Engine Entities)
--         DSS Chapter 17 (UDRE Schema)
--         DAC Chapter 11 (Universal Decision & Rules Engine)
--
-- CITATION FORMAT NOTE (flagged, not silently changed): migrations 0005-0008
-- cited paragraph numbers (e.g. "UERS ¶192"). On direct inspection of the
-- source .docx files for this migration, neither UERS, DSS, nor DAC contain
-- native pilcrow-numbered paragraphs anywhere in the document body -- only
-- Chapter headings and, within some chapters, locally-scoped numbered
-- sections (e.g. "7.1", "7.2" inside Chapter 7). The ¶-numbers used in
-- 0005-0008 therefore cannot be verified or reproduced against the source
-- files as delivered; they appear to have been a self-assigned sequential
-- reading-order convention from that session, not a citable feature of the
-- documents themselves. Rather than fabricate ¶-numbers for this migration
-- (which would be exactly the kind of invention this project's discipline
-- exists to prevent), citations below use Chapter/Section identifiers that
-- are actually present in the source text. This is flagged as a
-- schema-review item: the two citation styles should be reconciled (either
-- by re-deriving verified ¶ numbers for 0005-0008, or by normalizing all
-- migrations to Chapter/Section form) rather than left inconsistent.
--
-- SCOPE: Same discipline as 0005-0008 -- universal columns + only the FK
-- columns the Relationship Register explicitly requires. GAPs flagged
-- inline, not resolved by invention.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS udre;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('udre', 'Universal Decision & Rules Engine Domain', 'UERS Chapter 17', 5)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- udre.rule_sets  (UERS Ch.17 Entity Register: Rule Set)
-- Classification: Official Data, Regulated Data.
-- ----------------------------------------------------------------------------
CREATE TABLE udre.rule_sets (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: UERS Ch.17 describes Rule Set only as "a governed, versioned
    -- grouping of Rules pertaining to a common decision context" -- no
    -- name/context-label column is enumerated.
    owning_domain               TEXT NOT NULL DEFAULT 'Universal Decision & Rules Engine Domain',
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

CREATE OR REPLACE TRIGGER trg_rule_sets_updated_at BEFORE UPDATE ON udre.rule_sets
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_rule_sets_lifecycle BEFORE UPDATE ON udre.rule_sets
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_rule_sets_audit AFTER INSERT OR UPDATE OR DELETE ON udre.rule_sets
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE udre.rule_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE udre.rule_sets FORCE ROW LEVEL SECURITY;
-- Official Data default (DSS Part VIII): unrestricted SELECT, role-gated write.
DROP POLICY IF EXISTS rule_sets_public_select ON udre.rule_sets;
CREATE POLICY rule_sets_public_select ON udre.rule_sets FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- udre.rules  (UERS Ch.17 Entity Register: Rule)
-- Composition CASCADE from Rule Set (UERS Ch.17 Relationship Register:
-- "Rule Set -(One-to-Many, Composition, CASCADE)-> Rule").
-- Classification: Official Data, Regulated Data.
-- Documented lifecycle subset: draft -> reviewed -> approved -> active ->
-- superseded (UERS Ch.17), narrower than the universal ten-stage CHECK --
-- same latitude already exercised for other entities with a documented
-- narrower lifecycle (e.g. identity.sessions in 0005); the universal
-- ten-stage CHECK is retained for corpus-wide consistency rather than a
-- per-table custom CHECK, per DSS Chapter E's "or the documented subset"
-- allowance.
-- ----------------------------------------------------------------------------
CREATE TABLE udre.rules (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_set_id                 UUID NOT NULL REFERENCES udre.rule_sets(id) ON DELETE CASCADE,
    -- GAP: no title/expression columns specified (UERS Ch.17: "a single
    -- declarative decision unit composed of Conditions and Actions" --
    -- classification/lifecycle given, no attribute enumeration).
    --
    -- CROSS-DOCUMENT GAP (flagged per DSS Chapter K's attribute-traceability
    -- discipline, not resolved by borrowing from a non-UERS source): DAC
    -- Chapter 11's Architecture Requirements name "Rule Versioning with
    -- governing authority, effective date, expiry date, approval history,
    -- and rationale preserved permanently" as a constitutional requirement.
    -- UERS Chapter 17's own Rule entity description does not restate any of
    -- governing_authority / effective_date / expiry_date / approval_history
    -- / rationale as an attribute (contrast Trust Dimension in Chapter 18,
    -- which explicitly says its enumeration is "fixed by DAC §12" -- a
    -- direct citation chain UERS itself makes). Because DSS Chapter K
    -- requires every column to trace to "the specific sentence or clause"
    -- of the entity's own UERS chapter, and Chapter 17 makes no such clause
    -- for Rule Versioning, these columns are withheld here as a genuine
    -- schema-review item: the requirement is real at the DAC (Level 2)
    -- layer but the citation chain to a physical column is currently
    -- broken. Flagged, not invented.
    owning_domain               TEXT NOT NULL DEFAULT 'Universal Decision & Rules Engine Domain',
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

CREATE INDEX idx_rules_rule_set_id ON udre.rules (rule_set_id);

CREATE OR REPLACE TRIGGER trg_rules_updated_at BEFORE UPDATE ON udre.rules
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_rules_lifecycle BEFORE UPDATE ON udre.rules
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_rules_audit AFTER INSERT OR UPDATE OR DELETE ON udre.rules
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE udre.rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE udre.rules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rules_public_select ON udre.rules;
CREATE POLICY rules_public_select ON udre.rules FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- udre.conditions  (UERS Ch.17 Entity Register: Condition)
-- Composition CASCADE from Rule ("Rule -(One-to-Many, Composition,
-- CASCADE)-> Condition, Action"). Classification: Official Data.
-- ----------------------------------------------------------------------------
CREATE TABLE udre.conditions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id                     UUID NOT NULL REFERENCES udre.rules(id) ON DELETE CASCADE,
    -- GAP: no predicate/expression/operator columns specified (UERS Ch.17:
    -- "a discrete, evaluable predicate within a Rule" -- no shape given).
    owning_domain               TEXT NOT NULL DEFAULT 'Universal Decision & Rules Engine Domain',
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

CREATE INDEX idx_conditions_rule_id ON udre.conditions (rule_id);

CREATE OR REPLACE TRIGGER trg_conditions_updated_at BEFORE UPDATE ON udre.conditions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_conditions_lifecycle BEFORE UPDATE ON udre.conditions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_conditions_audit AFTER INSERT OR UPDATE OR DELETE ON udre.conditions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE udre.conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE udre.conditions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS conditions_public_select ON udre.conditions;
CREATE POLICY conditions_public_select ON udre.conditions FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- udre.actions  (UERS Ch.17 Entity Register: Action)
-- Composition CASCADE from Rule. Classification: Official Data.
-- ----------------------------------------------------------------------------
CREATE TABLE udre.actions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id                     UUID NOT NULL REFERENCES udre.rules(id) ON DELETE CASCADE,
    -- GAP: no outcome-type/payload columns specified (UERS Ch.17: "a
    -- declarative outcome ... Actions never contain imperative code, only
    -- declared outcomes" -- the shape of a declared outcome isn't given).
    owning_domain               TEXT NOT NULL DEFAULT 'Universal Decision & Rules Engine Domain',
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

CREATE INDEX idx_actions_rule_id ON udre.actions (rule_id);

CREATE OR REPLACE TRIGGER trg_actions_updated_at BEFORE UPDATE ON udre.actions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_actions_lifecycle BEFORE UPDATE ON udre.actions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_actions_audit AFTER INSERT OR UPDATE OR DELETE ON udre.actions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE udre.actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE udre.actions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS actions_public_select ON udre.actions;
CREATE POLICY actions_public_select ON udre.actions FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- udre.decision_trees  (UERS Ch.17 Entity Register: Decision Tree)
-- Classification: Official Data.
--
-- FLAGGED, NOT INVENTED: the entity description calls this "a governed
-- composition of Rules expressing a multi-step eligibility or
-- classification pathway," which reads as implying a Decision Tree -> Rule
-- relationship. But the Chapter 17 Relationship Register does NOT register
-- any such line (its five bullets cover Rule Set->Rule, Rule->Condition/
-- Action, Rule->Rule recursive, Eligibility Evaluation->Decision
-- Tree/Rule Set, and Decision Trace->Rule -- never Decision Tree->Rule).
-- Adding an unregistered FK or junction here would be the exact invention
-- this project's discipline exists to avoid (parallel to ckm.contacts'
-- withheld Service FK in 0006). Left as a schema-review item.
-- ----------------------------------------------------------------------------
CREATE TABLE udre.decision_trees (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/structure columns specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Universal Decision & Rules Engine Domain',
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

CREATE OR REPLACE TRIGGER trg_decision_trees_updated_at BEFORE UPDATE ON udre.decision_trees
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_decision_trees_lifecycle BEFORE UPDATE ON udre.decision_trees
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_decision_trees_audit AFTER INSERT OR UPDATE OR DELETE ON udre.decision_trees
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE udre.decision_trees ENABLE ROW LEVEL SECURITY;
ALTER TABLE udre.decision_trees FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS decision_trees_public_select ON udre.decision_trees;
CREATE POLICY decision_trees_public_select ON udre.decision_trees FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- udre.eligibility_evaluations  (UERS Ch.17 Entity Register: Eligibility
-- Evaluation). "Many-to-One, RESTRICT -> Decision Tree or Rule Set" --
-- an explicit either/or target, not a single table. Realized as two
-- nullable FKs with a CHECK enforcing exactly one is populated, per DSS
-- Chapter I's stated preference for declarative referential integrity
-- wherever the target set is small and enumerable (the discriminator-string
-- polymorphic pattern is reserved for genuinely open-ended target sets).
-- Classification: Operational Data.
-- ----------------------------------------------------------------------------
CREATE TABLE udre.eligibility_evaluations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    decision_tree_id            UUID REFERENCES udre.decision_trees(id) ON DELETE RESTRICT,
    rule_set_id                 UUID REFERENCES udre.rule_sets(id) ON DELETE RESTRICT,
    -- GAP: no case-facts/outcome columns specified (UERS Ch.17: "the record
    -- of applying a Decision Tree or Rule Set to a specific case's facts" --
    -- no shape given for "facts" or the evaluation's outcome).
    owning_domain               TEXT NOT NULL DEFAULT 'Universal Decision & Rules Engine Domain',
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
    CONSTRAINT chk_eligibility_evaluation_single_target CHECK (
        (decision_tree_id IS NOT NULL AND rule_set_id IS NULL) OR
        (decision_tree_id IS NULL AND rule_set_id IS NOT NULL)
    )
);

CREATE INDEX idx_eligibility_evaluations_decision_tree_id ON udre.eligibility_evaluations (decision_tree_id);
CREATE INDEX idx_eligibility_evaluations_rule_set_id ON udre.eligibility_evaluations (rule_set_id);

CREATE OR REPLACE TRIGGER trg_eligibility_evaluations_updated_at BEFORE UPDATE ON udre.eligibility_evaluations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_eligibility_evaluations_lifecycle BEFORE UPDATE ON udre.eligibility_evaluations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_eligibility_evaluations_audit AFTER INSERT OR UPDATE OR DELETE ON udre.eligibility_evaluations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE udre.eligibility_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE udre.eligibility_evaluations FORCE ROW LEVEL SECURITY;
-- Operational Data has no explicit RLS default stated in DSS Part VIII
-- (only Personal/Sensitive Personal, Official/Public, Audit/Financial are
-- named). No owner/subject column exists on this table to key an
-- owner-scoped policy off of either. Nearest documented analogue applied,
-- same latitude as identity.roles/permissions in 0005 -- flagged, not
-- silently presented as a stated default.
DROP POLICY IF EXISTS eligibility_evaluations_authenticated_select ON udre.eligibility_evaluations;
CREATE POLICY eligibility_evaluations_authenticated_select ON udre.eligibility_evaluations FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- udre.decision_traces  (UERS Ch.17 Entity Register: Decision Trace)
-- Many-to-One RESTRICT to Rule (specific version). Classification: Audit Data.
-- ----------------------------------------------------------------------------
CREATE TABLE udre.decision_traces (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id                     UUID NOT NULL REFERENCES udre.rules(id) ON DELETE RESTRICT,
    -- GAP: no execution-input/outcome columns specified (UERS Ch.17: "the
    -- immutable, reproducible record of a completed decision execution,
    -- including the Rule versions applied" -- shape not given beyond the
    -- rule_id FK captured above).
    owning_domain               TEXT NOT NULL DEFAULT 'Universal Decision & Rules Engine Domain',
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

CREATE INDEX idx_decision_traces_rule_id ON udre.decision_traces (rule_id);

CREATE OR REPLACE TRIGGER trg_decision_traces_updated_at BEFORE UPDATE ON udre.decision_traces
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_decision_traces_audit AFTER INSERT OR UPDATE OR DELETE ON udre.decision_traces
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: Decision Trace is "immutable once complete" (DAC
-- Ch.11); forward-only lifecycle progression is a weaker guarantee than
-- immutability, so applying enforce_lifecycle_sequence() here would
-- understate the constitutional requirement rather than violate it -- but
-- true immutability enforcement (rejecting ALL post-insert UPDATE, not just
-- regression) isn't yet realized by any shared function in 0004. Flagged as
-- a schema-review item: a dedicated enforce_decision_trace_immutability()
-- trigger belongs in the shared-functions layer, not invented ad hoc here.

ALTER TABLE udre.decision_traces ENABLE ROW LEVEL SECURITY;
ALTER TABLE udre.decision_traces FORCE ROW LEVEL SECURITY;
-- Audit Data default (DSS Part VIII): append-only, SELECT gated to
-- audit/compliance roles. Closed pending the Part VIII role migration, same
-- placeholder pattern as knowledge_governance.verification_records (0008).
DROP POLICY IF EXISTS decision_traces_no_select_yet ON udre.decision_traces;
CREATE POLICY decision_traces_no_select_yet ON udre.decision_traces FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- udre.rule_relationships  (UERS Ch.17 Entity Register: Rule Relationship)
-- "A typed association between Rules (depends upon / overrides /
-- supplements / supersedes / excludes / requires / inherits from)."
-- Classification: Metadata. This is a registered Entity in its own right
-- (like identity.memberships, ckm.knowledge_relationships,
-- taxonomy.semantic_relationships before it), so it receives full universal
-- columns rather than being treated as a bare junction table (contrast
-- identity.role_permissions, which has no registered entity behind it).
-- Realizes "Rule -(Recursive via Rule Relationship, RESTRICT)-> Rule."
-- Unlike the CKM/Taxonomy typed-relationship tables, both endpoints here
-- are known to be exactly udre.rules (not an open polymorphic set), so
-- real foreign keys are used rather than a schema/table discriminator,
-- consistent with DSS Chapter I's preference for declarative FKs wherever
-- the target set is closed and known.
-- ----------------------------------------------------------------------------
CREATE TABLE udre.rule_relationships (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    relationship_type           TEXT NOT NULL CHECK (relationship_type IN (
                                    'depends_upon','overrides','supplements','supersedes',
                                    'excludes','requires','inherits_from'
                                 )), -- exact seven types named verbatim in UERS Ch.17 / DAC Ch.11
    from_rule_id                 UUID NOT NULL REFERENCES udre.rules(id) ON DELETE RESTRICT,
    to_rule_id                   UUID NOT NULL REFERENCES udre.rules(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Universal Decision & Rules Engine Domain',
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
    CONSTRAINT chk_rule_relationships_no_self_reference CHECK (from_rule_id <> to_rule_id)
);

CREATE INDEX idx_rule_relationships_from ON udre.rule_relationships (from_rule_id);
CREATE INDEX idx_rule_relationships_to ON udre.rule_relationships (to_rule_id);

CREATE OR REPLACE TRIGGER trg_rule_relationships_updated_at BEFORE UPDATE ON udre.rule_relationships
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_rule_relationships_lifecycle BEFORE UPDATE ON udre.rule_relationships
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_rule_relationships_audit AFTER INSERT OR UPDATE OR DELETE ON udre.rule_relationships
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE udre.rule_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE udre.rule_relationships FORCE ROW LEVEL SECURITY;
-- Metadata: no explicit RLS default stated in Part VIII; nearest documented
-- analogue applied (same as identity.roles/permissions, 0005), flagged.
DROP POLICY IF EXISTS rule_relationships_authenticated_select ON udre.rule_relationships;
CREATE POLICY rule_relationships_authenticated_select ON udre.rule_relationships FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (restated from DSS Ch.17, verified in source):
-- Rule Set and Rule carry Official Data, Regulated Data classification and
-- are therefore subject to the non-destructive immutability rule (UERS
-- §56.5): physical DELETE is revoked at the role level (Part VIII, not yet
-- built -- see scope note in prior migrations).
-- ----------------------------------------------------------------------------
-- ============================================================================
