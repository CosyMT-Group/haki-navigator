import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { writeOrganizationCanonicalProfile } from "../server/lib/organizationOrchestration";
import { organizations } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { sql } from "drizzle-orm";

// End-to-end verification of the Organization Input Form orchestration
// helper -- the actual acceptance test per the directive: create a real
// canonical organization, run it through the full write path, then verify
// every downstream record (classification, location, contacts, institution
// type, verification, source) actually resolves, exactly as a genuine
// registration submission would produce. Cleans up after itself.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  console.log("=== Test 1: Government-classified organization ===");
  const testOrgId = await db.transaction(async (tx: any) => {
    const [org] = await tx.insert(organizations).values({
      canonicalName: "Test Orchestration Ministry", orgType: "business", verificationStatus: "unverified",
    }).returning({ id: organizations.id });

    const result = await writeOrganizationCanonicalProfile(tx, {
      organizationId: org.id,
      name: "Test Orchestration Ministry",
      acronym: "TOM",
      taxonomyNodeSlug: "government-national-ministries",
      institutionTypeLabel: "Ministry",
      countyCode: "KE-047",
      town: "Nairobi",
      area: "CBD",
      physicalAddress: "123 Test Street",
      contactEmail: "test@example.com",
      contactPhone: "+254700000000",
      websiteUrl: "https://example.com",
    }, { isCreate: true });

    console.log("Write result:", JSON.stringify(result, null, 2));
    return org.id;
  });

  // Verify every downstream record actually exists.
  const names = await db.execute(sql`SELECT "nameText", "nameType", "isPrimary" FROM organization_names WHERE "organizationId" = ${testOrgId};`);
  console.log("organization_names:", JSON.stringify(names.rows ?? names));

  const classifications = await db.execute(sql`
    SELECT c."isPrimary", t.label FROM organization_classifications c
    JOIN organization_sector_taxonomy t ON t.id = c."taxonomyNodeId"
    WHERE c."organizationId" = ${testOrgId};
  `);
  console.log("organization_classifications:", JSON.stringify(classifications.rows ?? classifications));

  const locations = await db.execute(sql`
    SELECT l."addressLine1", l.city, j.name AS county_name FROM organization_locations l
    LEFT JOIN jurisdiction_administrative_levels j ON j.id = l."administrativeAreaId"
    WHERE l."organizationId" = ${testOrgId};
  `);
  console.log("organization_locations:", JSON.stringify(locations.rows ?? locations));

  const contacts = await db.execute(sql`SELECT "contactType", value FROM organization_contacts WHERE "organizationId" = ${testOrgId};`);
  console.log("organization_contacts:", JSON.stringify(contacts.rows ?? contacts));

  const instType = await db.execute(sql`
    SELECT t.label FROM organization_institution_type_links k JOIN organization_institution_types t ON t.id = k."institutionTypeId"
    WHERE k."organizationId" = ${testOrgId};
  `);
  console.log("organization_institution_type_links:", JSON.stringify(instType.rows ?? instType));

  const verifications = await db.execute(sql`SELECT "verificationType", status, "verifiedBy" FROM organization_verifications WHERE "organizationId" = ${testOrgId};`);
  console.log("organization_verifications:", JSON.stringify(verifications.rows ?? verifications));

  const sources = await db.execute(sql`SELECT "fieldName", "sourceType" FROM organization_sources WHERE "organizationId" = ${testOrgId};`);
  console.log("organization_sources:", JSON.stringify(sources.rows ?? sources));

  console.log("\n=== Test 2: re-run (idempotency / update path -- must not duplicate) ===");
  await db.transaction(async (tx: any) => {
    await writeOrganizationCanonicalProfile(tx, {
      organizationId: testOrgId,
      name: "Test Orchestration Ministry",
      acronym: "TOM",
      taxonomyNodeSlug: "government-legislature-national-assembly", // change classification
      institutionTypeLabel: "Ministry",
      countyCode: "KE-001", // change county to Mombasa
      contactEmail: "updated@example.com",
      contactPhone: "+254711111111",
    }, { isCreate: false });
  });
  const namesAfter = await db.execute(sql`SELECT count(*)::int AS n FROM organization_names WHERE "organizationId" = ${testOrgId};`);
  const classificationsAfter = await db.execute(sql`
    SELECT c."isPrimary", t.label FROM organization_classifications c JOIN organization_sector_taxonomy t ON t.id = c."taxonomyNodeId"
    WHERE c."organizationId" = ${testOrgId};
  `);
  const locationsAfter = await db.execute(sql`SELECT count(*)::int AS n FROM organization_locations WHERE "organizationId" = ${testOrgId};`);
  const contactsAfter = await db.execute(sql`SELECT "contactType", value FROM organization_contacts WHERE "organizationId" = ${testOrgId};`);
  console.log("names row count after re-run (should stay 2, not 4):", (namesAfter.rows ?? namesAfter)[0]);
  console.log("classifications after re-run (should show 2 total, new one isPrimary=true, old one false):", JSON.stringify(classificationsAfter.rows ?? classificationsAfter));
  console.log("locations row count after re-run (should stay 1, not 2):", (locationsAfter.rows ?? locationsAfter)[0]);
  console.log("contacts after re-run (values updated, not duplicated):", JSON.stringify(contactsAfter.rows ?? contactsAfter));

  // Cleanup
  await db.delete(organizations).where(eq(organizations.id, testOrgId));
  console.log("\nTest organization cleaned up.");

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
