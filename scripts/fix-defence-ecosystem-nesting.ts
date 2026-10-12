import "dotenv/config";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// "defence-strategic-security" was seeded as its own top-level ecosystem root
// (parentSlug null) by apply_master_28_ecosystem_taxonomy.ts, with no entry in
// that script's LEGACY_REPARENT_MAP. But a real "National Security & Defence
// Institutions" branch (government-national-security, 12 real primary-
// classified orgs: KDF branches, National Police Service, NIS) already exists
// under Government from an earlier session -- so Defence sitting as a sibling
// top-level ecosystem is both conceptually wrong (user: "defence belongs under
// government") and a near-duplicate of a branch that already exists. Reparenting
// folds defence-strategic-security's own 9 spec sub-leaves (Military, Border
// Security, Maritime Security, etc, ~2 orgs via secondary classification) in
// under the real branch instead of creating two parallel defence structures.
// The slug itself is kept intact (not deleted/renamed) because
// client/src/lib/ecosystemIntelligence.ts's classifyQuery keyword-matches
// "defence"/"military" queries to this exact slug for auto-classification.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  const [defenceNode] = await db.select({ id: organizationSectorTaxonomy.id, parentSlug: organizationSectorTaxonomy.parentSlug })
    .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "defence-strategic-security")).limit(1);
  if (!defenceNode) throw new Error("defence-strategic-security node not found");
  console.log(`defence-strategic-security node id=${defenceNode.id}, current parent=${defenceNode.parentSlug}`);

  const [targetNode] = await db.select({ id: organizationSectorTaxonomy.id })
    .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "government-national-security")).limit(1);
  if (!targetNode) throw new Error("government-national-security node not found");

  if (defenceNode.parentSlug === "government-national-security") {
    console.log("Already reparented, nothing to do.");
  } else {
    await db.update(organizationSectorTaxonomy)
      .set({ parentSlug: "government-national-security", updatedAt: new Date() })
      .where(eq(organizationSectorTaxonomy.id, defenceNode.id));
    console.log("Reparented defence-strategic-security -> government-national-security");
  }

  // government-national-security was seeded as a leaf (isLeaf: true, backing
  // its own direct org classifications) -- now that defence-strategic-
  // security's own sub-branch sits underneath it, it has a real child and
  // isLeaf must flip to false so BusinessDirectoryExplore.tsx's drill-down
  // (`sub.isLeaf ? navigateToListing : navigateToNode`) still lets users
  // browse into Military/Border Security/etc instead of jumping straight to
  // a flat listing. Org visibility is unaffected either way (browseOrganizations
  // already rolls up descendants), this only restores the drill-down UI.
  const [govNatSec] = await db.select({ id: organizationSectorTaxonomy.id, isLeaf: organizationSectorTaxonomy.isLeaf })
    .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "government-national-security")).limit(1);
  if (govNatSec && govNatSec.isLeaf) {
    await db.update(organizationSectorTaxonomy)
      .set({ isLeaf: false, updatedAt: new Date() })
      .where(eq(organizationSectorTaxonomy.id, govNatSec.id));
    console.log("government-national-security: isLeaf true -> false (now has a real child)");
  } else {
    console.log("government-national-security isLeaf already correct, nothing to do.");
  }

  console.log("\nDone.");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
