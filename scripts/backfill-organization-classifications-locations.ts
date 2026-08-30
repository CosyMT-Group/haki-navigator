import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Canonical Organization Architecture -- Stage 4 (FK normalization), part 1.
// Backfills organization_classifications from the existing sectorTaxonomyId
// FK already present on all three profile tables (batched INSERT...SELECT,
// no per-row loops), and organization_locations from business_profiles'
// county/town/physicalAddress columns. Idempotent -- guarded by ON CONFLICT/
// NOT EXISTS throughout, safe to re-run.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  // organization_classifications from sectorTaxonomyId (all three tables) --
  // this is what makes the 896 legacy/new sector-FK disagreements the audit
  // found structurally moot going forward: sectorTaxonomyId (already the
  // canonical field per this session's earlier taxonomy work) becomes each
  // organization's real classification record, independent of table.
  const r1 = await db.execute(sql`
    INSERT INTO organization_classifications ("organizationId", "taxonomyNodeId", "isPrimary", "classifiedBy")
    SELECT b."organizationId", b."sectorTaxonomyId", true, 'backfill'
    FROM business_profiles b
    WHERE b."organizationId" IS NOT NULL AND b."sectorTaxonomyId" IS NOT NULL
    ON CONFLICT ("organizationId", "taxonomyNodeId") DO NOTHING;
  `);
  console.log("business_profiles.sectorTaxonomyId -> organization_classifications:", (r1 as any).rowCount ?? "done");

  // isPrimary is set only for an org's FIRST classification -- a real
  // multi-domain organization (e.g. a state corporation with both a
  // business_profiles row AND a ckm_organisations row, each carrying its own
  // sectorTaxonomyId) legitimately gets a secondary, non-primary
  // classification here rather than a unique-constraint violation. This is
  // exactly the multi-domain classification this table exists to support.
  const r2 = await db.execute(sql`
    INSERT INTO organization_classifications ("organizationId", "taxonomyNodeId", "isPrimary", "classifiedBy")
    SELECT c."organizationId", c."sectorTaxonomyId",
      NOT EXISTS (SELECT 1 FROM organization_classifications oc WHERE oc."organizationId" = c."organizationId" AND oc."isPrimary" = true),
      'backfill'
    FROM ckm_organisations c
    WHERE c."organizationId" IS NOT NULL AND c."sectorTaxonomyId" IS NOT NULL
    ON CONFLICT ("organizationId", "taxonomyNodeId") DO NOTHING;
  `);
  console.log("ckm_organisations.sectorTaxonomyId -> organization_classifications:", (r2 as any).rowCount ?? "done");

  const r3 = await db.execute(sql`
    INSERT INTO organization_classifications ("organizationId", "taxonomyNodeId", "isPrimary", "classifiedBy")
    SELECT i."organizationId", i."sectorTaxonomyId",
      NOT EXISTS (SELECT 1 FROM organization_classifications oc WHERE oc."organizationId" = i."organizationId" AND oc."isPrimary" = true),
      'backfill'
    FROM institutions i
    WHERE i."organizationId" IS NOT NULL AND i."sectorTaxonomyId" IS NOT NULL
    ON CONFLICT ("organizationId", "taxonomyNodeId") DO NOTHING;
  `);
  console.log("institutions.sectorTaxonomyId -> organization_classifications:", (r3 as any).rowCount ?? "done");

  // organization_locations from business_profiles' free-text county/town/
  // physicalAddress -- county left unmatched to jurisdiction_administrative_
  // levels for now (name-based matching, separate pass) rather than guessed.
  const r4 = await db.execute(sql`
    INSERT INTO organization_locations ("organizationId", "locationType", "addressLine1", "city", "isPrimary", "verificationStatus")
    SELECT b."organizationId", 'headquarters', b."physicalAddress", COALESCE(b.town, b.county), true,
      CASE WHEN b."verificationStatus" = 'verified' THEN 'verified' ELSE 'unverified' END
    FROM business_profiles b
    WHERE b."organizationId" IS NOT NULL
      AND (b.county IS NOT NULL OR b.town IS NOT NULL OR b."physicalAddress" IS NOT NULL)
      AND NOT EXISTS (SELECT 1 FROM organization_locations l WHERE l."organizationId" = b."organizationId" AND l."isPrimary" = true);
  `);
  console.log("business_profiles address -> organization_locations:", (r4 as any).rowCount ?? "done");

  // Link organization_locations to the real administrative-level registry by
  // exact county-name match where possible (additive; unmatched rows keep
  // administrativeAreaId NULL rather than a guessed value).
  const r5 = await db.execute(sql`
    UPDATE organization_locations l
    SET "administrativeAreaId" = j.id
    FROM business_profiles b
    JOIN jurisdiction_administrative_levels j ON lower(j.name) = lower(b.county) OR lower(j.name) = lower(b.county || ' County')
    WHERE l."organizationId" = b."organizationId" AND l."administrativeAreaId" IS NULL AND b.county IS NOT NULL;
  `);
  console.log("organization_locations linked to jurisdiction_administrative_levels:", (r5 as any).rowCount ?? "done");

  const coverage = await db.execute(sql`
    SELECT
      (SELECT count(*)::int FROM organization_classifications) AS classifications,
      (SELECT count(*)::int FROM organization_locations) AS locations,
      (SELECT count(*)::int FROM organization_locations WHERE "administrativeAreaId" IS NOT NULL) AS locations_with_area;
  `);
  console.log("Coverage:", JSON.stringify((coverage.rows ?? coverage)[0]));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
