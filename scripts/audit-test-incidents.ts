import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  const incidents = await db.execute(sql`SELECT id, status, description, "reportedByUserId", "createdAt" FROM incidents ORDER BY id;`);
  console.log("=== incidents ===");
  console.log(JSON.stringify(incidents.rows ?? incidents, null, 2));

  const mpc = await db.execute(sql`SELECT id, "incidentSubjectId", "fullName", status, "createdAt" FROM missing_person_cases ORDER BY id;`);
  console.log("=== missing_person_cases ===");
  console.log(JSON.stringify(mpc.rows ?? mpc, null, 2));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
