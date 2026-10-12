import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { businessLocations } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing -- wrong database.");
  const result = await db.update(businessLocations)
    .set({ address: "Gat. No 1086, Next to Wadki Timber Market, Pune Saswad Road, Wadki, Maharashtra, India" })
    .where(eq(businessLocations.locationName, "India Headquarters & Manufacturing Facility"))
    .returning({ id: businessLocations.id });
  console.log("Updated rows:", result.length);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
