import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Canonical Organization Architecture -- backfill organization_sources from
// business_content_provenance (2,661 real rows -- content-block-level
// provenance, business-only today). Generalizes it to the org-type-agnostic
// organization_sources table; contentType is preserved as fieldName so the
// original field-level granularity isn't lost.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  // sourceType is 'web_research' uniformly, not conditional on
  // verificationStatus -- every business_content_provenance row has a real,
  // named external sourceUrl (NOT NULL in that table's own schema), which is
  // exactly what 'web_research' means in this table's vocabulary.
  // verificationStatus is preserved as-is on the source table read path
  // (organization_sources doesn't duplicate it -- it's a fact about the
  // organization's data, already tracked in organization_verifications/the
  // profile tables, not about where the fact came from).
  const r = await db.execute(sql`
    INSERT INTO organization_sources ("organizationId", "fieldName", "sourceType", "sourceReference", "recordedAt")
    SELECT b."organizationId", p."contentType", 'web_research', p."sourceUrl", COALESCE(p."createdAt", now())
    FROM business_content_provenance p
    JOIN business_profiles b ON b.id = p."businessProfileId"
    WHERE b."organizationId" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM organization_sources s
        WHERE s."organizationId" = b."organizationId" AND s."fieldName" = p."contentType" AND s."sourceReference" = p."sourceUrl"
      );
  `);
  console.log("business_content_provenance -> organization_sources:", (r as any).rowCount ?? "done");

  const total = await db.execute(sql`SELECT count(*)::int AS n FROM organization_sources;`);
  console.log("organization_sources total:", (total.rows ?? total)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
