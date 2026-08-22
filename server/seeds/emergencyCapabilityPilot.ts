import { getDb } from "../db";
import { organizations, capabilities, organizationCapabilities } from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";

// Local dev/test parity fix. Migration 0038 (Emergency Architecture pilot
// capability population) links capabilities to 8 real, publicly-known
// Kenyan institutions by (canonicalName, orgType) -- but only when that
// organizations row already exists at migration-apply time (its INSERT is
// a JOIN, deliberately a no-op if the org isn't found, never a guess).
// "organizations" is intentionally NOT auto-populated by any seed --
// population is its own separately-gated phase (drizzle/schema.ts) -- so in
// production these 8 rows came from real population work done outside the
// reproducible seed pipeline. Locally, that population never happened, so
// 0038's migration-time JOIN silently links nothing on a fresh PGlite
// instance, and emergencyCapabilityPopulation.test.ts fails -- not a
// regression, a pre-existing local-only gap (confirmed directly: production
// still has all 8 organizations and every expected capability link intact).
//
// This closes that gap by reproducing the same already-real,
// already-verified-in-production organizations here, running after
// migrations (seeds always run last -- server/db.ts), then re-applying
// 0038's own linking logic. It creates nothing new: every name/orgType/
// capability pair below was directly confirmed to already exist in
// production (Supabase project lgrcqxsclmxgytifyrew) before writing this
// file, not invented for local convenience.
const PILOT_ORGS: { canonicalName: string; orgType: string }[] = [
  { canonicalName: "Kenyatta National Hospital", orgType: "business" },
  { canonicalName: "Moi Teaching and Referral Hospital", orgType: "business" },
  { canonicalName: "Mathari National Teaching and Referral Hospital", orgType: "business" },
  { canonicalName: "Spinal Injury Hospital", orgType: "business" },
  { canonicalName: "Pumwani Maternity Hospital", orgType: "business" },
  { canonicalName: "Gertrude's Children's Hospital", orgType: "business" },
  { canonicalName: "Kenya Red Cross Society", orgType: "business" },
  { canonicalName: "National Police Service", orgType: "business" },
  { canonicalName: "National Police Service", orgType: "government" },
];

const PILOT_CAPABILITY_LINKS: { canonicalName: string; orgType: string; capabilityKey: string }[] = [
  { canonicalName: "Kenyatta National Hospital", orgType: "business", capabilityKey: "trauma_care" },
  { canonicalName: "Kenyatta National Hospital", orgType: "business", capabilityKey: "surgical_care" },
  { canonicalName: "Kenyatta National Hospital", orgType: "business", capabilityKey: "icu_care" },
  { canonicalName: "Moi Teaching and Referral Hospital", orgType: "business", capabilityKey: "trauma_care" },
  { canonicalName: "Moi Teaching and Referral Hospital", orgType: "business", capabilityKey: "surgical_care" },
  { canonicalName: "Moi Teaching and Referral Hospital", orgType: "business", capabilityKey: "icu_care" },
  { canonicalName: "Mathari National Teaching and Referral Hospital", orgType: "business", capabilityKey: "mental_health_care" },
  { canonicalName: "Spinal Injury Hospital", orgType: "business", capabilityKey: "trauma_care" },
  { canonicalName: "Pumwani Maternity Hospital", orgType: "business", capabilityKey: "maternity_care" },
  { canonicalName: "Gertrude's Children's Hospital", orgType: "business", capabilityKey: "pediatric_care" },
  { canonicalName: "Kenya Red Cross Society", orgType: "business", capabilityKey: "ambulance_transport" },
  { canonicalName: "Kenya Red Cross Society", orgType: "business", capabilityKey: "technical_rescue" },
  { canonicalName: "Kenya Red Cross Society", orgType: "business", capabilityKey: "water_rescue" },
  { canonicalName: "National Police Service", orgType: "government", capabilityKey: "police_response" },
];

export async function seedEmergencyCapabilityPilot(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  console.log("[SeedEmergencyCapabilityPilot] Reproducing production's pilot organizations for local dev/test parity...");

  const orgIdByKey = new Map<string, number>();
  for (const org of PILOT_ORGS) {
    const key = `${org.canonicalName}::${org.orgType}`;
    const [existing] = await db.select().from(organizations)
      .where(and(eq(organizations.canonicalName, org.canonicalName), eq(organizations.orgType, org.orgType)))
      .limit(1);
    if (existing) {
      orgIdByKey.set(key, existing.id);
      continue;
    }
    const [inserted] = await db.insert(organizations).values({
      canonicalName: org.canonicalName,
      orgType: org.orgType,
      verificationStatus: "unverified",
    } as any).returning();
    orgIdByKey.set(key, inserted.id);
  }

  const allCapabilities = await db.select().from(capabilities);
  const capabilityIdByKey = new Map<string, number>(allCapabilities.map((c: any) => [c.key as string, c.id as number]));

  for (const link of PILOT_CAPABILITY_LINKS) {
    const orgId = orgIdByKey.get(`${link.canonicalName}::${link.orgType}`);
    const capabilityId = capabilityIdByKey.get(link.capabilityKey);
    if (!orgId || !capabilityId) continue;

    const [existingClaim] = await db.select().from(organizationCapabilities)
      .where(and(
        eq(organizationCapabilities.organizationId, orgId),
        eq(organizationCapabilities.capabilityId, capabilityId),
        eq(organizationCapabilities.isActive, true),
      ))
      .limit(1);
    if (existingClaim) continue;

    await db.insert(organizationCapabilities).values({
      organizationId: orgId,
      capabilityId,
      verificationStatus: "unverified",
      sourceName: "Inferred from organization's registered name/public mandate -- pending official confirmation",
    } as any);
  }

  console.log("[SeedEmergencyCapabilityPilot] Seeding completed.");
}
