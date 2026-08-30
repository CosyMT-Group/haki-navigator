import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { organizationSectorTaxonomy } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Two confirmed, zero-reference taxonomy defects surfaced while investigating
// "when I click county why am I seeing authority inside":
//
// 1. "finance__county-government" (id 558) -- a stray "County Government"
//    node mis-parented under the Finance sector by an earlier auto-backfill.
//    Zero orgs reference it (verified). Pure garbage; delete outright.
//
// 2. "government-county" (id 832, label "County Governments") duplicates
//    "county-government" (id 53, label "County Government") -- both direct
//    children of government-public-administration, near-identical labels,
//    sitting next to "State Corporations & Parastatals" (where every
//    "X Authority" parastatal lives). id 53 holds all 47 real county
//    government orgs; id 832 is an empty structural scaffold whose only
//    children (County Assemblies/Executive Committees/Public Service
//    Boards) have zero orgs either. Reparent those 3 structural children
//    onto the real node (53) and delete the empty duplicate (832).
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  await db.delete(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "finance__county-government"));
  console.log("Deleted stray finance__county-government (id 558)");

  for (const slug of ["government-county-assembly", "government-county-executive", "government-county-public-service-boards"]) {
    await db.update(organizationSectorTaxonomy)
      .set({ parentSlug: "county-government" })
      .where(eq(organizationSectorTaxonomy.slug, slug));
    console.log(`Reparented ${slug} -> county-government`);
  }

  await db.delete(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "government-county"));
  console.log("Deleted now-empty duplicate government-county (id 832)");

  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
