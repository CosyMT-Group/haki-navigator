import "dotenv/config";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy, organizationClassifications } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

// Fix 1: the "real-estate" node (parent of real-estate-investment-trust, which
// is the PRIMARY classification for 3 real REIT organizations) is currently
// nested under construction-real-estate -> construction-engineering-built-
// environment (Ecosystem 8: Construction). Real Estate is its own distinct
// ecosystem in the spec (Ecosystem 9: Land, Housing, Real Estate & Property).
// Reparenting this one node moves the REITs' entire correct, pre-existing
// primary classification lineage to the right ecosystem without touching any
// organization_classifications row (they key off taxonomyNodeId, not
// parentSlug) and without creating a duplicate branch.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  const [realEstateNode] = await db.select({ id: organizationSectorTaxonomy.id, parentSlug: organizationSectorTaxonomy.parentSlug })
    .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "real-estate")).limit(1);
  if (!realEstateNode) throw new Error("real-estate node not found");
  console.log(`real-estate node id=${realEstateNode.id}, current parent=${realEstateNode.parentSlug}`);

  await db.update(organizationSectorTaxonomy)
    .set({ parentSlug: "land-housing-real-estate-property", updatedAt: new Date() })
    .where(eq(organizationSectorTaxonomy.id, realEstateNode.id));
  console.log(`Reparented real-estate -> land-housing-real-estate-property`);

  // Fix 2: remove the now-redundant/inaccurate secondary classification tag
  // (directly at construction-real-estate) for the 3 REIT organizations --
  // a REIT's business is owning/investing in real estate, not construction;
  // this tag pre-dated the finer-grained real-estate-investment-trust node
  // and now incorrectly signals Construction-ecosystem membership as a
  // secondary tag. Their primary classification (real-estate-investment-trust,
  // now correctly under Ecosystem 9 after the reparent above) is untouched.
  const [constructionRealEstateNode] = await db.select({ id: organizationSectorTaxonomy.id })
    .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "construction-real-estate")).limit(1);
  if (!constructionRealEstateNode) throw new Error("construction-real-estate node not found");

  const REIT_ORG_IDS = [737, 738, 739];
  for (const orgId of REIT_ORG_IDS) {
    const deleted = await db.delete(organizationClassifications)
      .where(and(
        eq(organizationClassifications.organizationId, orgId),
        eq(organizationClassifications.taxonomyNodeId, constructionRealEstateNode.id),
        eq(organizationClassifications.isPrimary, false),
      ))
      .returning({ id: organizationClassifications.id });
    console.log(`org #${orgId}: removed ${deleted.length} redundant construction-real-estate secondary tag(s)`);
  }

  // Fix 3 (enrichment, not correction): Haki Navigator Platform (#1) has real,
  // non-fabricated signal for a genuine secondary ecosystem -- its own
  // industry field says "Civic Technology & Legal Intelligence" and its
  // primary node label is "Public Navigation & Civic Technology". Its primary
  // classification (Legal, Justice, Security & Emergency Services) is correct
  // and untouched; adding Technology, ICT & Digital Economy as a secondary
  // matches the spec's own worked example pattern (e.g. healthtech: primary
  // Technology, secondary Healthcare) using real signal already on the org's
  // own record, not a guess.
  const [techEcosystem] = await db.select({ id: organizationSectorTaxonomy.id })
    .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "technology-ict-digital-economy")).limit(1);
  if (!techEcosystem) throw new Error("technology-ict-digital-economy node not found");

  const [existingTechTag] = await db.select({ id: organizationClassifications.id })
    .from(organizationClassifications)
    .where(and(eq(organizationClassifications.organizationId, 1), eq(organizationClassifications.taxonomyNodeId, techEcosystem.id)))
    .limit(1);
  if (existingTechTag) {
    console.log("org #1 already has a Technology classification tag, skipping insert");
  } else {
    await db.insert(organizationClassifications).values({
      organizationId: 1,
      taxonomyNodeId: techEcosystem.id,
      isPrimary: false,
      classifiedBy: "system",
    });
    console.log("org #1: added secondary Technology, ICT & Digital Economy classification");
  }

  console.log("\nDone.");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
