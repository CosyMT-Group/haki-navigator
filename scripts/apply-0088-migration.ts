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

  const file = resolve(process.cwd(), "drizzle/migrations/0088_emergency_criminal_security_playbooks.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0088.");

  const bindings = await db.execute(sql`
    SELECT s."key" AS scenario_key, p."key" AS pathway_key
    FROM pathway_bindings pb
    JOIN emergency_scenarios s ON s.id = pb."scenarioId"
    JOIN pathways p ON p.id = pb."pathwayId"
    WHERE s."key" IN ('abduction_kidnapping','enforced_disappearance','extrajudicial_killing','human_trafficking','physical_assault_or_threat','torture','unlawful_arrest_detention')
    ORDER BY s."key";
  `);
  console.log("New scenario-scoped bindings:", JSON.stringify(bindings.rows ?? bindings));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
