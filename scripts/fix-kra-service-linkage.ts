import "dotenv/config";
import { getDb } from "../server/db";
import { ckmServices } from "../drizzle/schema";
import { sql, inArray } from "drizzle-orm";

// Found while auditing Government Services state: KRA PIN Registration (id 45)
// and Tax Compliance Certificate (id 46) had organisationId = null despite
// "Kenya Revenue Authority" (ckm_organisations id 23) existing -- meaning
// KRA showed 0 services on the hub page and these two services were
// orphaned from any institution. Same root class as prior seed-linkage gaps.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  const before = await db.execute(sql`SELECT id, name, "organisationId" FROM ckm_services WHERE id IN (45, 46)`);
  console.log("Before:", JSON.stringify(before.rows ?? before));

  await db.update(ckmServices).set({ organisationId: 23 }).where(inArray(ckmServices.id, [45, 46]));

  const after = await db.execute(sql`SELECT id, name, "organisationId" FROM ckm_services WHERE id IN (45, 46)`);
  console.log("After:", JSON.stringify(after.rows ?? after));
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e); process.exit(1); });
