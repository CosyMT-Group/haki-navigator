import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { organizations, capabilities, organizationCapabilities } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

// Migration 0038: pilot organization-capability population. Verifies the
// exact 8-organization pilot set landed correctly, and -- critically --
// that the known "National Police Service" duplicate-identity trap in
// `organizations` (a 'business'-typed row and a 'government'-typed row)
// only ever linked the single unambiguous government-typed row.
describe("Emergency capability population pilot (migration 0038)", () => {
  async function linkedCapabilityKeys(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, canonicalName: string, orgType: string) {
    const rows = await db
      .select({ key: capabilities.key })
      .from(organizationCapabilities)
      .innerJoin(organizations, eq(organizations.id, organizationCapabilities.organizationId))
      .innerJoin(capabilities, eq(capabilities.id, organizationCapabilities.capabilityId))
      .where(and(
        eq(organizations.canonicalName, canonicalName),
        eq(organizations.orgType, orgType),
        eq(organizationCapabilities.isActive, true),
      ));
    return rows.map((r) => r.key).sort();
  }

  it("links each pilot hospital to the capabilities its own registered name supports", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    expect(await linkedCapabilityKeys(db, "Kenyatta National Hospital", "business")).toEqual(["icu_care", "surgical_care", "trauma_care"]);
    expect(await linkedCapabilityKeys(db, "Moi Teaching and Referral Hospital", "business")).toEqual(["icu_care", "surgical_care", "trauma_care"]);
    expect(await linkedCapabilityKeys(db, "Mathari National Teaching and Referral Hospital", "business")).toEqual(["mental_health_care"]);
    expect(await linkedCapabilityKeys(db, "Spinal Injury Hospital", "business")).toEqual(["trauma_care"]);
    expect(await linkedCapabilityKeys(db, "Pumwani Maternity Hospital", "business")).toEqual(["maternity_care"]);
    expect(await linkedCapabilityKeys(db, "Gertrude's Children's Hospital", "business")).toEqual(["pediatric_care"]);
    expect(await linkedCapabilityKeys(db, "Kenya Red Cross Society", "business")).toEqual(["ambulance_transport", "technical_rescue", "water_rescue"]);
  });

  it("links the unambiguous government-typed National Police Service row only, never the business-typed duplicate", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    expect(await linkedCapabilityKeys(db, "National Police Service", "government")).toEqual(["police_response"]);
    expect(await linkedCapabilityKeys(db, "National Police Service", "business")).toEqual([]);
  });

  it("every pilot-linked claim is honestly marked unverified with a sourceName explaining the inference", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [knh] = await db.select().from(organizations).where(and(eq(organizations.canonicalName, "Kenyatta National Hospital"), eq(organizations.orgType, "business"))).limit(1);
    if (!knh) throw new Error("Kenyatta National Hospital fixture unavailable");

    const claims = await db.select().from(organizationCapabilities).where(eq(organizationCapabilities.organizationId, knh.id));
    expect(claims.length).toBeGreaterThan(0);
    for (const claim of claims) {
      expect(claim.verificationStatus).toBe("unverified");
      expect(claim.sourceName).toMatch(/inferred/i);
      expect(claim.sourceUrl).toBeNull();
    }
  });
});
