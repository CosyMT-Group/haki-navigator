-- Source-preserving data migration for the approved Phase 4 organizations only.
-- All rows originate from already-persisted canonical business_profiles fields.

INSERT INTO "business_service_offerings" (
  "businessProfileId", "offeringType", "offeringName", "isActive"
)
SELECT bp."id", 'product', item.value #>> '{}', true
FROM "business_profiles" bp
CROSS JOIN LATERAL jsonb_array_elements(COALESCE(bp."productsOffered"::jsonb, '[]'::jsonb)) AS item(value)
WHERE bp."slug" IN ('kcb-bank-kenya', 'safaricom-plc', 'muthokonjo-paints-cement')
  AND jsonb_typeof(item.value) = 'string'
  AND NOT EXISTS (
    SELECT 1 FROM "business_service_offerings" offering
    WHERE offering."businessProfileId" = bp."id"
      AND offering."offeringName" = item.value #>> '{}'
  );

INSERT INTO "business_service_offerings" (
  "businessProfileId", "offeringType", "offeringName", "isActive"
)
SELECT bp."id", 'service', item.value #>> '{}', true
FROM "business_profiles" bp
CROSS JOIN LATERAL jsonb_array_elements(COALESCE(bp."servicesOffered"::jsonb, '[]'::jsonb)) AS item(value)
WHERE bp."slug" IN ('kcb-bank-kenya', 'safaricom-plc', 'muthokonjo-paints-cement')
  AND jsonb_typeof(item.value) = 'string'
  AND NOT EXISTS (
    SELECT 1 FROM "business_service_offerings" offering
    WHERE offering."businessProfileId" = bp."id"
      AND offering."offeringName" = item.value #>> '{}'
  );

INSERT INTO "business_locations" (
  "businessProfileId", "locationName", "address", "town", "county", "phone", "openingHours", "sourceUrl", "verificationStatus"
)
SELECT
  bp."id",
  NULLIF(location.value ->> 'name', ''),
  NULLIF(location.value ->> 'address', ''),
  NULLIF(location.value ->> 'town', ''),
  bp."county",
  NULLIF(location.value ->> 'phone', ''),
  NULLIF(location.value ->> 'hours', ''),
  bp."websiteUrl",
  CASE WHEN bp."verificationStatus" = 'verified' THEN 'verified' ELSE 'unverified' END
FROM "business_profiles" bp
CROSS JOIN LATERAL jsonb_array_elements(COALESCE(bp."branchLocations"::jsonb, '[]'::jsonb)) AS location(value)
WHERE bp."slug" IN ('kcb-bank-kenya', 'safaricom-plc', 'muthokonjo-paints-cement')
  AND jsonb_typeof(location.value) = 'object'
  AND NULLIF(location.value ->> 'name', '') IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "business_locations" normalized
    WHERE normalized."businessProfileId" = bp."id"
      AND normalized."locationName" = location.value ->> 'name'
      AND COALESCE(normalized."address", '') = COALESCE(location.value ->> 'address', '')
  );

INSERT INTO "business_content_provenance" (
  "businessProfileId", "contentType", "sourceName", "sourceUrl", "verificationStatus", "verifiedAt", "notes"
)
SELECT
  bp."id",
  'organization_profile',
  'Organization official website',
  bp."websiteUrl",
  CASE WHEN bp."verificationStatus" = 'verified' THEN 'verified' ELSE 'unverified' END,
  NULL,
  'Migrated from the canonical business profile record; no catalogued document or media record was created without a supplied source.'
FROM "business_profiles" bp
WHERE bp."slug" IN ('kcb-bank-kenya', 'safaricom-plc', 'muthokonjo-paints-cement')
  AND bp."websiteUrl" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "business_content_provenance" provenance
    WHERE provenance."businessProfileId" = bp."id"
      AND provenance."contentType" = 'organization_profile'
      AND provenance."sourceUrl" = bp."websiteUrl"
  );
