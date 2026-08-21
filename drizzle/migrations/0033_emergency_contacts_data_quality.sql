-- Emergency data-quality remediation (Gate 0 findings, production-verified).
-- Additive-only: no rows deleted, no columns dropped. Idempotent -- every
-- statement is safe to rerun and converges to the same end state.
--
-- 1. NLAS number correction. Production row id=6 (verified pre-migration)
--    holds "0800 720 434", which does not match NLAS's own published number
--    (nlas.go.ke: "0800 720 640"). The historical/incorrect value is kept
--    inside this migration file as a record of what production held before
--    the fix -- nothing about the correction destroys that history.
UPDATE emergency_contacts
SET phone = '0800 720 640'
WHERE name = 'National Legal Aid Service (NLAS)' AND phone = '0800 720 434';

-- 2. Police-contact duplicate (production-verified: id=1 and id=2 are the
--    same real contact -- identical category/phone/altPhone/description/
--    county, created 35 seconds apart on 2026-07-29, no foreign key
--    anywhere in the schema references emergency_contacts by id). id=2's
--    name ("Kenya National Police Service") matches the current, live seed
--    source of truth (server/seeds/emergencies.ts); id=1's name ("...
--    Hotline") does not. Canonicalize on id=2; retain id=1, deactivated,
--    not deleted, preserving its provenance (creation timestamp, original
--    name) for audit.
UPDATE emergency_contacts
SET "isActive" = false,
    description = description || ' [Deactivated: duplicate of id=2, "Kenya National Police Service" -- same contact, canonicalized 2026-08-21.]'
WHERE id = 1
  AND name = 'Kenya National Police Service Hotline'
  AND "isActive" = true;
