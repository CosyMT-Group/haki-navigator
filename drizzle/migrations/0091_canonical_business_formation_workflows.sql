-- Canonical business-formation records verified against the BRS entities,
-- forms and Companies Registry fee schedule on 2026-09-14. These CKM records
-- replace the former TypeScript runtime source for the two routes HAKI can
-- presently guide end-to-end. They intentionally do not assert coverage for
-- other structures until their workflow content is independently verified.

INSERT INTO "ckm_workflows" (
  "slug", "jurisdictionCode", "title", "situation", "purpose", "eligibility",
  "estimatedDays", "expectedOutputs", "sourceReferences", "trackingSupported",
  "notificationSupported", "taxonomyCategorySlug", "domainTag",
  "verificationStatus", "lastVerifiedAt", "schemaVersion", "isActive", "metadata"
) VALUES
(
  'business-formation-sole-trader', 'KE', 'Register a Business Name',
  'A person wants to operate under a registered business name in Kenya.',
  'Navigate Business Registration Service registration without HAKI submitting the application.',
  NULL, 1, '["Certificate of Registration"]'::json,
  '["https://brs.go.ke/entities-registered/", "https://brs.go.ke/fee-schedule-companies-registry/", "https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf"]'::json,
  true, true, 'business-registration', 'business', 'verified', '2026-09-14T00:00:00Z', 1, true,
  '{"businessFormation":{"key":"sole-trader","label":"Business Name","summary":"A business name is the simplest form under which a person can operate a business. It is not a separate legal entity, and the owner is personally responsible for its debts.","liability":"Personal responsibility for business debts.","ownership":"One owner or a firm using a registered business name.","governance":"No separate company governance structure.","registrationRoute":"Business Registration Service through its eCitizen service.","journeyTemplateSlug":"business-registration-sole-trader","sourceName":"Business Registration Service"}}'::json
),
(
  'business-formation-private-limited-company', 'KE', 'Register a Private Limited Company',
  'A founder wants a company limited by shares in Kenya.',
  'Navigate Business Registration Service incorporation without HAKI submitting the application.',
  NULL, 5, '["Certificate of Incorporation"]'::json,
  '["https://brs.go.ke/entities-registered/", "https://brs.go.ke/forms/", "https://brs.go.ke/fee-schedule-companies-registry/", "https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf"]'::json,
  true, true, 'business-registration', 'business', 'verified', '2026-09-14T00:00:00Z', 1, true,
  '{"businessFormation":{"key":"private-limited-company","label":"Private Limited Company","summary":"A private company is limited by shares and is restricted from inviting the public to subscribe for its shares.","liability":"Members’ liability is limited to any unpaid amount on their shares.","ownership":"Private-company membership is restricted to a maximum of 50 members.","governance":"Company directors and company records are required under the applicable framework.","registrationRoute":"Business Registration Service through its eCitizen service.","journeyTemplateSlug":"business-registration-ke","sourceName":"Business Registration Service"}}'::json
)
ON CONFLICT ("slug") DO UPDATE SET
  "title" = EXCLUDED."title",
  "situation" = EXCLUDED."situation",
  "purpose" = EXCLUDED."purpose",
  "eligibility" = EXCLUDED."eligibility",
  "estimatedDays" = EXCLUDED."estimatedDays",
  "expectedOutputs" = EXCLUDED."expectedOutputs",
  "sourceReferences" = EXCLUDED."sourceReferences",
  "trackingSupported" = EXCLUDED."trackingSupported",
  "notificationSupported" = EXCLUDED."notificationSupported",
  "taxonomyCategorySlug" = EXCLUDED."taxonomyCategorySlug",
  "domainTag" = EXCLUDED."domainTag",
  "verificationStatus" = EXCLUDED."verificationStatus",
  "lastVerifiedAt" = EXCLUDED."lastVerifiedAt",
  "metadata" = EXCLUDED."metadata",
  "isActive" = EXCLUDED."isActive",
  "updatedAt" = NOW();

-- BRS currently identifies CR2 as the model memorandum for a company with
-- share capital. Correct the earlier conflicting purpose text.
UPDATE "official_forms"
SET "title" = 'Model Memorandum for a Company with Share Capital',
    "purpose" = 'Model memorandum for a company with share capital.',
    "sourceUrl" = 'https://brs.go.ke/forms/',
    "sourceName" = 'Business Registration Service',
    "lastVerifiedAt" = '2026-09-14T00:00:00Z',
    "updatedAt" = NOW()
WHERE "formCode" = 'CR2';

-- Correct the two pre-existing journey templates in place. The change retains
-- node identities so existing journey progress and completion records remain
-- meaningful; it only replaces superseded descriptions, sources and fees.
UPDATE "journey_templates"
SET "estimatedDays" = 1,
    "verifiedBy" = 'Business Registration Service',
    "lastVerifiedAt" = '2026-09-14T00:00:00Z',
    "updatedAt" = NOW()
WHERE "slug" = 'business-registration-sole-trader';

UPDATE "journey_nodes"
SET "title" = 'Choose preferred business names',
    "description" = 'Provide three to five preferred business names in order of priority for review in the BRS eCitizen service.',
    "requiredDocuments" = '[]'::json,
    "fees" = '[]'::json,
    "estimatedDays" = NULL,
    "tips" = '["Use the names in the order you prefer them to be reviewed."]'::json,
    "sourceName" = 'Business Registration Service FAQs',
    "sourceUrl" = 'https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf',
    "lastVerifiedAt" = '2026-09-14T00:00:00Z',
    "updatedAt" = NOW()
WHERE "templateId" = (SELECT "id" FROM "journey_templates" WHERE "slug" = 'business-registration-sole-trader')
  AND "stepNumber" = 1;

UPDATE "journey_nodes"
SET "title" = 'Complete and sign the generated business-name application',
    "description" = 'Fill the information requested by BRS, download the auto-generated registration form, sign it, scan it, and upload it through the official service.',
    "requiredDocuments" = '["Auto-generated registration form"]'::json,
    "fees" = '[]'::json,
    "estimatedDays" = NULL,
    "sourceName" = 'Business Registration Service FAQs',
    "sourceUrl" = 'https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf',
    "lastVerifiedAt" = '2026-09-14T00:00:00Z',
    "updatedAt" = NOW()
WHERE "templateId" = (SELECT "id" FROM "journey_templates" WHERE "slug" = 'business-registration-sole-trader')
  AND "stepNumber" = 2;

UPDATE "journey_nodes"
SET "title" = 'Submit, pay, and obtain the official outcome',
    "description" = 'Submit the application and complete the official payment prompt. The BRS fee schedule identifies the registration fee and certificate outcome.',
    "fees" = '[{"label":"Business-name registration","amount":"950","currency":"KES"}]'::json,
    "estimatedDays" = 1,
    "tips" = '["Use the official service to view and download any available output."]'::json,
    "sourceName" = 'Business Registration Service fee schedule',
    "sourceUrl" = 'https://brs.go.ke/fee-schedule-companies-registry/',
    "lastVerifiedAt" = '2026-09-14T00:00:00Z',
    "updatedAt" = NOW()
WHERE "templateId" = (SELECT "id" FROM "journey_templates" WHERE "slug" = 'business-registration-sole-trader')
  AND "stepNumber" = 3;

UPDATE "journey_nodes"
SET "title" = 'Choose preferred company names',
    "description" = 'Provide three to five preferred company names in order of priority for review in the BRS eCitizen service.',
    "requiredDocuments" = '[]'::json,
    "fees" = '[]'::json,
    "estimatedDays" = NULL,
    "tips" = '["Use the names in the order you prefer them to be reviewed."]'::json,
    "sourceName" = 'Business Registration Service FAQs',
    "sourceUrl" = 'https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf',
    "lastVerifiedAt" = '2026-09-14T00:00:00Z',
    "updatedAt" = NOW()
WHERE "templateId" = (SELECT "id" FROM "journey_templates" WHERE "slug" = 'business-registration-ke')
  AND "stepNumber" = 1;

UPDATE "journey_nodes"
SET "title" = 'Complete company, director, shareholder and shareholding details',
    "description" = 'Fill the company details, director and shareholder details, and shareholding details required by the BRS service. Download, sign, scan, and upload the generated forms before submission.',
    "requiredDocuments" = '["Recent coloured passport photograph","Auto-generated forms"]'::json,
    "fees" = '[]'::json,
    "estimatedDays" = NULL,
    "tips" = '["Verify the information provided before you submit it."]'::json,
    "sourceName" = 'Business Registration Service FAQs',
    "sourceUrl" = 'https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf',
    "lastVerifiedAt" = '2026-09-14T00:00:00Z',
    "updatedAt" = NOW()
WHERE "templateId" = (SELECT "id" FROM "journey_templates" WHERE "slug" = 'business-registration-ke')
  AND "stepNumber" = 2;

UPDATE "journey_nodes"
SET "title" = 'Submit, pay, and obtain the official outcome',
    "description" = 'Submit the application and complete the official payment prompt. The BRS fee schedule identifies the private-company registration fee, certificate outcome, and published processing time.',
    "fees" = '[{"label":"Private limited company registration","amount":"10650","currency":"KES"}]'::json,
    "estimatedDays" = 5,
    "tips" = '["Use the official service to view and download any available output."]'::json,
    "sourceName" = 'Business Registration Service fee schedule',
    "sourceUrl" = 'https://brs.go.ke/fee-schedule-companies-registry/',
    "lastVerifiedAt" = '2026-09-14T00:00:00Z',
    "updatedAt" = NOW()
WHERE "templateId" = (SELECT "id" FROM "journey_templates" WHERE "slug" = 'business-registration-ke')
  AND "stepNumber" = 3;
