import "dotenv/config";
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  const orgs = await db.execute(sql`
    SELECT o.id, o.name, o.acronym, o.slug, o."orgType", o."jurisdictionCode",
           count(s.id)::int as service_count
    FROM ckm_organisations o
    LEFT JOIN ckm_services s ON s."organisationId" = o.id
    WHERE o."jurisdictionCode" = 'KE'
    GROUP BY o.id
    ORDER BY service_count DESC, o.name
  `);
  console.log("=== ORGANISATIONS ===");
  console.table((orgs.rows ?? orgs));

  const services = await db.execute(sql`
    SELECT s.id, s.name, s.slug, s."workflowId", o.name as org_name
    FROM ckm_services s
    LEFT JOIN ckm_organisations o ON o.id = s."organisationId"
    ORDER BY o.name, s.name
  `);
  console.log("=== SERVICES ===");
  console.table((services.rows ?? services));

  const workflows = await db.execute(sql`SELECT count(*)::int as n FROM ckm_workflows`);
  console.log("Total workflows:", JSON.stringify(workflows.rows ?? workflows));

  const locs = await db.execute(sql`SELECT count(*)::int as n, count(lat)::int as with_lat FROM ckm_locations`);
  console.log("Locations (total, with lat):", JSON.stringify(locs.rows ?? locs));
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e); process.exit(1); });
