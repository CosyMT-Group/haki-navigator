import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { ckmOrganisations } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Six real name-duplicate pairs found after the government-structure seed:
// an older row (organizationId already linked to the canonical organizations
// spine, created 2026-07-27) and a newly-created row from today's seed
// (correct new sectorTaxonomyId, but organizationId null -- nothing else
// references it yet). Keep the older, canonically-linked row (update its
// taxonomy classification from the newer one), delete the new duplicate.
const PAIRS: Array<{ keepSlug: string; deleteSlug: string }> = [
  { keepSlug: "kra-kenya", deleteSlug: "kenya-revenue-authority" },
  { keepSlug: "ntsa-kenya", deleteSlug: "national-transport-safety-authority" },
  { keepSlug: "nlc-kenya", deleteSlug: "national-land-commission-ke" },
  { keepSlug: "kenha-kenya", deleteSlug: "kenya-national-highways-authority" },
  { keepSlug: "ca-kenya", deleteSlug: "communications-authority-of-kenya" },
  { keepSlug: "kpc-kenya", deleteSlug: "kenya-pipeline-company" },
];

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  for (const pair of PAIRS) {
    const [dupRow] = await db.select({ sectorTaxonomyId: ckmOrganisations.sectorTaxonomyId })
      .from(ckmOrganisations).where(eq(ckmOrganisations.slug, pair.deleteSlug)).limit(1);
    if (!dupRow) { console.log(`SKIP (already resolved): ${pair.deleteSlug}`); continue; }

    await db.update(ckmOrganisations)
      .set({ sectorTaxonomyId: dupRow.sectorTaxonomyId, verificationStatus: "verified", updatedAt: new Date() })
      .where(eq(ckmOrganisations.slug, pair.keepSlug));

    await db.delete(ckmOrganisations).where(eq(ckmOrganisations.slug, pair.deleteSlug));
    console.log(`Merged: kept ${pair.keepSlug} (taxonomy -> ${dupRow.sectorTaxonomyId}), removed duplicate ${pair.deleteSlug}`);
  }

  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
