-- Migration: 0014_communication_schema.sql
-- Source: UERS Chapter 22 (Communication Domain Entities)
--         DSS Chapter 22 (Communication Schema)
--         DAC Chapter 16 (Communication Domain)
--
-- See 0009's header note on citation format (Chapter/Section, not ¶-number).
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS communication;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('communication', 'Communication Domain', 'UERS Chapter 22', 10)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- communication.notification_templates  (UERS Ch.22 Entity Register:
-- Notification Template). "A governed, versioned message template."
-- Classification: Metadata.
-- ----------------------------------------------------------------------------
CREATE TABLE communication.notification_templates (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/body/version columns specified (UERS Ch.22 gives
    -- purpose only, no attribute enumeration -- same treatment as
    -- udre.rule_sets, 0009).
    owning_domain               TEXT NOT NULL DEFAULT 'Communication Domain',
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

CREATE OR REPLACE TRIGGER trg_notification_templates_updated_at BEFORE UPDATE ON communication.notification_templates
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_notification_templates_lifecycle BEFORE UPDATE ON communication.notification_templates
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_notification_templates_audit AFTER INSERT OR UPDATE OR DELETE ON communication.notification_templates
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE communication.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication.notification_templates FORCE ROW LEVEL SECURITY;
-- Metadata: no explicit RLS default family in DSS Part VIII / PIS Part XIII
-- (only Personal/Sensitive Personal, Official/Public, Audit/Financial are
-- named); nearest documented analogue applied (same as identity.roles,
-- 0005), flagged.
DROP POLICY IF EXISTS notification_templates_authenticated_select ON communication.notification_templates;
CREATE POLICY notification_templates_authenticated_select ON communication.notification_templates FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- communication.dispatched_notifications  (UERS Ch.22 Entity Register:
-- Dispatched Notification). "A frozen, immutable record of a notification
-- actually sent, preserving its rendered content rather than a pointer to
-- a mutable template." One-to-Many RESTRICT from Notification Template.
-- Classification: Operational Data, Personal Data (where addressed to an
-- individual).
--
-- rendered_content: INFERRED structural minimum, same reasoning as
-- search.search_index_entries.search_vector (0012) -- "preserving its
-- rendered content" is this entity's entire defining characteristic
-- (Template Immutability, DAC Ch.16); without a column to hold that frozen
-- content, the table cannot do the one thing its own definition describes.
-- Flagged as INFERRED, not business content, distinct from the recipient
-- gap below.
--
-- RECIPIENT GAP (significant, flagged prominently rather than silently
-- worked around): "Personal Data (where addressed to an individual)" is a
-- conditional classification implying some notifications have an
-- individual recipient, but no relationship-register bullet anywhere in
-- Chapter 22 names a recipient/User FK. A notification system that cannot
-- reference who it was sent to is a genuine functional gap, not merely a
-- descriptive-attribute omission like a missing "name" column -- but
-- adding a recipient_user_id FK here would be inventing a relationship the
-- UERS has not registered, exactly what this project's discipline exists
-- to prevent (same category of decision as withholding ckm.contacts'
-- Service FK in 0006). Left as a GAP and flagged as a priority UERS
-- amendment candidate, not resolved by invention.
--
-- Originating-event reference: "Dispatched Notification -(Many-to-One,
-- RESTRICT)-> originating platform event (e.g., a Decision Trace, Chapter
-- 17, or Engagement Event, Chapter 21)." Unlike udre.eligibility_evaluations'
-- "Decision Tree or Rule Set" (0009), which named a closed, exhaustive
-- either/or with no "e.g.", this bullet's "e.g." qualifier signals the two
-- named tables are illustrative examples of an open-ended "originating
-- platform event" category, not an exhaustive set. A two-nullable-FK
-- pattern would therefore understate the relationship (silently excluding
-- any other future event source). This migration instead uses the
-- discriminator-column + existence-check-trigger pattern already
-- established for genuinely open-ended targets in 0006-0008 and 0012.
-- FLAGGED: DSS Chapter I frames the polymorphic pattern as reserved for
-- "the one constitutionally-necessary departure" (trust.trust_profiles),
-- yet DSS Part III Chapter 52 itself already applies the identical pattern
-- to analytics.analytical_metrics.source_entity_id, and DSS Part VII's own
-- enumerated "Polymorphic references (Chapter I pattern)" list names four
-- tables that does not include analytical_metrics either -- the "one
-- departure" framing is demonstrably inconsistent with the DSS's own later
-- Parts. This migration follows the precedent actually set by usage
-- (0006-0008, 0012, and DSS Part III Chapter 52) rather than the narrower
-- framing in DSS Chapter I's prose, and surfaces the inconsistency here as
-- a schema-review item for reconciliation across the whole document.
-- ----------------------------------------------------------------------------
CREATE TABLE communication.dispatched_notifications (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_template_id    UUID NOT NULL REFERENCES communication.notification_templates(id) ON DELETE RESTRICT,
    rendered_content             TEXT, -- INFERRED structural minimum; see note above
    -- recipient_user_id UUID -- GAP, not invented; see RECIPIENT GAP note above
    originating_event_schema     TEXT,
    originating_event_table      TEXT,
    originating_event_id         UUID,
    owning_domain               TEXT NOT NULL DEFAULT 'Communication Domain',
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

CREATE INDEX idx_dispatched_notifications_template_id ON communication.dispatched_notifications (notification_template_id);
-- Discriminator-leading index per DSS Part VII's polymorphic-join guidance.
CREATE INDEX idx_dispatched_notifications_originating_event ON communication.dispatched_notifications (originating_event_schema, originating_event_table, originating_event_id);

CREATE OR REPLACE TRIGGER trg_dispatched_notifications_updated_at BEFORE UPDATE ON communication.dispatched_notifications
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_dispatched_notifications_lifecycle BEFORE UPDATE ON communication.dispatched_notifications
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_dispatched_notifications_audit AFTER INSERT OR UPDATE OR DELETE ON communication.dispatched_notifications
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

-- Existence check for the polymorphic originating event, mirroring
-- enforce_trust_subject_exists() (0010) and enforce_search_source_exists()
-- (0012). A dedicated function is defined so the exception message and
-- ownership stay scoped to this schema, consistent with the pattern
-- established in 0012.
CREATE OR REPLACE FUNCTION enforce_originating_event_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    IF NEW.originating_event_schema IS NULL AND NEW.originating_event_table IS NULL AND NEW.originating_event_id IS NULL THEN
        RETURN NEW; -- all three nullable together: origination reference is optional per the "e.g." open-set reading
    END IF;

    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.originating_event_schema, NEW.originating_event_table)
        INTO found_id
        USING NEW.originating_event_id;

    IF found_id IS NULL THEN
        RAISE EXCEPTION
            'Dispatched Notification originating event not found: %.%(%) does not exist',
            NEW.originating_event_schema, NEW.originating_event_table, NEW.originating_event_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_dispatched_notifications_event_exists BEFORE INSERT OR UPDATE ON communication.dispatched_notifications
    FOR EACH ROW EXECUTE FUNCTION enforce_originating_event_exists();

ALTER TABLE communication.dispatched_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication.dispatched_notifications FORCE ROW LEVEL SECURITY;
-- Because the recipient column does not exist (see RECIPIENT GAP above),
-- no owner-scoped policy can be constructed even though the classification
-- conditionally includes Personal Data. Defaulting to the closed posture
-- per Highest Protection Prevails (DSS Chapter D), same reasoning as
-- engagement.community_observations (0013).
DROP POLICY IF EXISTS dispatched_notifications_no_select_yet ON communication.dispatched_notifications;
CREATE POLICY dispatched_notifications_no_select_yet ON communication.dispatched_notifications FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- communication.delivery_receipts  (UERS Ch.22 Entity Register: Delivery
-- Receipt). "The record confirming or denying successful delivery of a
-- Dispatched Notification." One-to-One Composition CASCADE from Dispatched
-- Notification -- realized per DSS Chapter F's shared-primary-key pattern
-- (parallel to audit.mutation_records, 0002), since Delivery Receipt has no
-- existence independent of the notification it confirms. Classification:
-- Operational Data.
-- ----------------------------------------------------------------------------
CREATE TABLE communication.delivery_receipts (
    id                          UUID PRIMARY KEY REFERENCES communication.dispatched_notifications(id) ON DELETE CASCADE,
    -- GAP: no delivery-status/timestamp columns specified beyond
    -- "confirming or denying successful delivery" -- no shape given.
    delivered_at                TIMESTAMPTZ
);

COMMENT ON TABLE communication.delivery_receipts IS
    'Shared-primary-key specialization (One-to-One Composition) of '
    'communication.dispatched_notifications, per DSS Chapter F pattern '
    '(Delivery Receipt -> Dispatched Notification, UERS Ch.22).';

-- No independent universal-column set: per the audit.mutation_records
-- precedent (0002), a shared-primary-key specialization's lifecycle,
-- provenance, and ownership are carried entirely by its parent row
-- (communication.dispatched_notifications); duplicating those columns here
-- would create two independently-governable identities for what UERS §7.2
-- requires to be a single shared identity.
--
-- GAP: no updated_at/audit trigger added either, for the same reason --
-- the parent row's own triggers already cover this identity. This departs
-- from 0002's mutation_records, which likewise carries no such triggers,
-- confirming the pattern is intentional rather than an oversight specific
-- to this table.

ALTER TABLE communication.delivery_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication.delivery_receipts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS delivery_receipts_no_select_yet ON communication.delivery_receipts;
CREATE POLICY delivery_receipts_no_select_yet ON communication.delivery_receipts FOR SELECT
    USING (false); -- inherits the closed posture of its parent dispatched_notifications row, see note above

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.22 / DAC Ch.16, verified in
-- source): notification payloads must never contain unencrypted
-- credentials, payment card data, or Sensitive Personal Data. No column in
-- this schema carries such content by design (rendered_content is plain
-- TEXT and is the only free-form column added), but this is a content
-- discipline no CHECK constraint can enforce on arbitrary text -- flagged
-- as an application-layer/Part IX validation-function follow-up
-- (validate_dispatched_notifications_content(), per PIS Part X's naming
-- convention for non-declarative validation), not yet built here.
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0015 emergency schema · SQL
-- ============================================================================
