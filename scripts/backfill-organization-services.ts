import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Canonical Organization Architecture -- backfill organization_services from
// the two existing, real service tables: business_service_offerings
// (business-scoped, 39 rows) and service_catalogue (institution-scoped, 31
// rows). Both go through their profile table's organizationId to reach the
// canonical organization -- org-type-agnostic going forward, so a
// government/institution service and a business service live in the same
// place.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const r1 = await db.execute(sql`
    INSERT INTO organization_services ("organizationId", "serviceName", "description", "isActive")
    SELECT b."organizationId", o."offeringName", o.description, o."isActive"
    FROM business_service_offerings o
    JOIN business_profiles b ON b.id = o."businessProfileId"
    WHERE b."organizationId" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM organization_services s
        WHERE s."organizationId" = b."organizationId" AND s."serviceName" = o."offeringName"
      );
  `);
  console.log("business_service_offerings -> organization_services:", (r1 as any).rowCount ?? "done");

  const r2 = await db.execute(sql`
    INSERT INTO organization_services ("organizationId", "serviceName", "description", "deliveryChannel", "isActive")
    SELECT i."organizationId", sc."serviceName", sc."serviceDescription",
      CASE sc."serviceChannel" WHEN 'in_person' THEN 'in_person' WHEN 'online' THEN 'online' WHEN 'phone' THEN 'phone' WHEN 'hybrid' THEN 'hybrid' ELSE 'in_person' END,
      sc."isActive"
    FROM service_catalogue sc
    JOIN institutions i ON i.id = sc."institutionId"
    WHERE i."organizationId" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM organization_services s
        WHERE s."organizationId" = i."organizationId" AND s."serviceName" = sc."serviceName"
      );
  `);
  console.log("service_catalogue -> organization_services:", (r2 as any).rowCount ?? "done");

  const total = await db.execute(sql`SELECT count(*)::int AS n FROM organization_services;`);
  console.log("organization_services total:", (total.rows ?? total)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
