import { organizations } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

// business_profiles.organizationId / institutions.organizationId are NOT
// NULL (migration 0071). Several test files predate that migration and
// insert disposable test-only profiles directly, without a canonical
// organizations row to point at -- this is the shared fixture they were
// each about to reinvent ad hoc.
export async function createTestOrganization(db: any, canonicalName: string, orgType: "business" | "institution" | "government" = "business"): Promise<number> {
  const [org] = await db.insert(organizations).values({
    canonicalName, orgType, verificationStatus: "unverified",
  }).returning({ id: organizations.id });
  return org!.id;
}

export async function deleteTestOrganization(db: any, id: number): Promise<void> {
  await db.delete(organizations).where(eq(organizations.id, id));
}
