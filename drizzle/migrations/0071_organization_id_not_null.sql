-- Canonical Organization Architecture -- Stage 4 (FK normalization).
-- business_profiles and institutions now have zero rows with a NULL
-- organizationId (confirmed live) -- tighten the FK to NOT NULL so a profile
-- row can never again exist without a canonical parent. ckm_organisations
-- deliberately stays nullable: 39 rows are intentionally still sitting in
-- organization_dedup_review pending human review (never silently guessed),
-- and forcing NOT NULL now would mean either blocking that legitimate
-- pending state or attaching them to a placeholder organization, which is
-- worse. Revisit once the review queue is empty.

ALTER TABLE business_profiles ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE institutions ALTER COLUMN "organizationId" SET NOT NULL;
