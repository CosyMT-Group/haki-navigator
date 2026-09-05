/**
 * CIPE Immutable Voting mandate, requirement #7 (multi-organization test):
 * creates 4 real, independent research organizations on the canonical
 * organization spine (organizations + business_profiles, via the same
 * writeOrganizationCanonicalProfile helper registerOrganization uses --
 * not a parallel org system), each with a real local-auth owner account
 * and an active organization_memberships row, so each has its own
 * authorized CIPE workspace per server/_core/orgAccess.ts's
 * requireOrgAccess. Idempotent -- safe to re-run.
 *
 * Run manually: npx tsx scripts/seed-cipe-research-organizations.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { organizations, businessProfiles, organizationMemberships, users } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";
import { writeOrganizationCanonicalProfile } from "../server/lib/organizationOrchestration";
import { hashPassword } from "../server/_core/password";
import { randomUUID } from "crypto";

const RESEARCH_ORGS = [
  {
    name: "TIFA Research",
    acronym: "TIFA",
    email: "workspace-owner@tifaresearch.cipe.test",
    description: "Kenyan public opinion and market research firm (Trends and Insights for Africa).",
  },
  {
    name: "Ipsos Kenya",
    acronym: "Ipsos",
    email: "workspace-owner@ipsos.cipe.test",
    description: "Kenyan branch of the global Ipsos market research and public opinion group.",
  },
  {
    name: "Infotrak Research & Consulting",
    acronym: "Infotrak",
    email: "workspace-owner@infotrak.cipe.test",
    description: "Kenyan research and consulting firm conducting public opinion, market, and social research.",
  },
  {
    name: "Politrack Research",
    acronym: "Politrack",
    email: "workspace-owner@politrack.cipe.test",
    description: "Kenyan political and public opinion research and polling firm.",
  },
] as const;

async function ensureUser(db: any, email: string, name: string): Promise<number> {
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return existing.id;
  const passwordHash = await hashPassword(`Cipe-${randomUUID().slice(0, 12)}!Aa1`);
  const [created] = await db.insert(users).values({
    openId: `local_${randomUUID()}`,
    name,
    email,
    loginMethod: "password",
    passwordHash,
  }).returning({ id: users.id });
  console.log(`  Created user ${email} (id=${created.id}) -- password randomly generated, not needed for CIPE workspace testing (tests call the tRPC layer directly with this user id).`);
  return created.id;
}

async function ensureOrganization(db: any, org: typeof RESEARCH_ORGS[number]): Promise<number> {
  const [existingByName] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.canonicalName, org.name)).limit(1);
  if (existingByName) return existingByName.id;

  const organizationId = await db.transaction(async (tx: any) => {
    const [newOrg] = await tx.insert(organizations).values({
      canonicalName: org.name,
      orgType: "business",
      verificationStatus: "verified",
    }).returning({ id: organizations.id });

    const slug = `${org.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "")}`;
    await tx.insert(businessProfiles).values({
      organizationId: newOrg.id,
      name: org.name,
      slug,
      category: "Legal, Professional & Business Services",
      subcategory: "Market Research & Polling",
      description: org.description,
      contactEmail: org.email,
      contactPersonName: `${org.name} CIPE Workspace`,
      area: "Nairobi",
      country: "Kenya",
      verificationStatus: "verified",
      claimStatus: "verified",
      isActive: true,
      acronym: org.acronym,
    });

    await writeOrganizationCanonicalProfile(tx, {
      organizationId: newOrg.id,
      name: org.name,
      acronym: org.acronym,
      contactEmail: org.email,
    }, { isCreate: true });

    return newOrg.id;
  });
  console.log(`  Created organization "${org.name}" (organizationId=${organizationId})`);
  return organizationId;
}

async function ensureMembership(db: any, organizationId: number, userId: number) {
  const [existing] = await db.select({ id: organizationMemberships.id }).from(organizationMemberships)
    .where(and(eq(organizationMemberships.organizationId, organizationId), eq(organizationMemberships.userId, userId))).limit(1);
  if (existing) {
    await db.update(organizationMemberships).set({ status: "active", role: "owner" }).where(eq(organizationMemberships.id, existing.id));
    return;
  }
  await db.insert(organizationMemberships).values({
    organizationId, userId, role: "owner", status: "active", scopeType: "organization",
  });
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const { sql } = await import("drizzle-orm");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  const orgCount = ((sanity as any).rows ?? sanity)[0].n;
  if (orgCount < 100) throw new Error(`Refusing to proceed -- wrong database (organizations count = ${orgCount}).`);
  console.log("Sanity check passed: organizations count =", orgCount);

  const result: Array<{ name: string; organizationId: number; userId: number; email: string }> = [];
  for (const org of RESEARCH_ORGS) {
    console.log(`\n=== ${org.name} ===`);
    const userId = await ensureUser(db, org.email, `${org.name} CIPE Workspace Owner`);
    const organizationId = await ensureOrganization(db, org);
    await ensureMembership(db, organizationId, userId);
    console.log(`  Ready: organizationId=${organizationId}, ownerUserId=${userId}`);
    result.push({ name: org.name, organizationId, userId, email: org.email });
  }

  console.log("\n=== Summary ===");
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
