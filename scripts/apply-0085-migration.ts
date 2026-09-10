import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { readFileSync } from "fs";
import { resolve } from "path";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  const file = resolve(process.cwd(), "drizzle/migrations/0085_emergency_scenario_playbooks_and_location.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0085.");

  const scenarios = await db.execute(sql`
    SELECT "key" FROM "emergency_scenarios" WHERE "key" IN ('drowning', 'mass_casualty_incident') ORDER BY "key";
  `);
  console.log("New scenarios present:", JSON.stringify(scenarios.rows ?? scenarios));

  const columns = await db.execute(sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_name = 'incidents' AND column_name IN ('county', 'landmark', 'locationConfidence')
    ORDER BY column_name;
  `);
  console.log("New incidents columns present:", JSON.stringify(columns.rows ?? columns));

  const bindings = await db.execute(sql`SELECT count(*)::int AS n FROM "pathway_bindings" WHERE "scenarioId" IS NOT NULL;`);
  console.log("Scenario-scoped pathway bindings:", JSON.stringify(bindings.rows ?? bindings));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
