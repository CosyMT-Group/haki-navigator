import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const cats = await db.execute(sql`
    SELECT slug, label, "isActive" FROM taxonomy_categories
    WHERE "parentSlug" = 'emergencies' OR slug = 'emergencies'
    ORDER BY "sortOrder";
  `);
  console.log("=== Citizen-facing emergency taxonomy categories ===");
  console.log(JSON.stringify(cats.rows ?? cats, null, 2));

  const dims = await db.execute(sql`SELECT "key", label FROM emergency_dimension_types ORDER BY "key";`);
  console.log("=== Dimension types ===");
  console.log(JSON.stringify(dims.rows ?? dims, null, 2));

  const scenarios = await db.execute(sql`
    SELECT s."key" AS scenario_key, dt."key" AS dimension_key, s.label
    FROM emergency_scenarios s JOIN emergency_dimension_types dt ON dt.id = s."dimensionTypeId"
    ORDER BY dt."key", s."key";
  `);
  console.log("=== Scenarios (dimension_key: scenario_key) ===");
  for (const r of (scenarios.rows ?? scenarios) as any[]) {
    console.log(`${r.dimension_key}: ${r.scenario_key} (${r.label})`);
  }

  const scenarioBindings = await db.execute(sql`
    SELECT DISTINCT s."key" AS scenario_key, p."key" AS pathway_key
    FROM pathway_bindings pb
    JOIN emergency_scenarios s ON s.id = pb."scenarioId"
    JOIN pathways p ON p.id = pb."pathwayId"
    ORDER BY s."key";
  `);
  console.log("=== Scenario-scoped pathway bindings (already have specific playbooks) ===");
  console.log(JSON.stringify(scenarioBindings.rows ?? scenarioBindings, null, 2));

  const dimBindings = await db.execute(sql`
    SELECT dt."key" AS dimension_key, p."key" AS pathway_key
    FROM pathway_bindings pb
    JOIN emergency_dimension_types dt ON dt.id = pb."dimensionTypeId"
    JOIN pathways p ON p.id = pb."pathwayId"
    WHERE pb."scenarioId" IS NULL
    ORDER BY dt."key";
  `);
  console.log("=== Dimension-level (generic, scenario-agnostic) pathway bindings ===");
  console.log(JSON.stringify(dimBindings.rows ?? dimBindings, null, 2));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
