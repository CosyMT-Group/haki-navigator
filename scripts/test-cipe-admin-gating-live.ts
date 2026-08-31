import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { users, consultations } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// Verifies the fix to a real security/duplication gap: cipe.ts had its own
// createInstitutionalConsultation (protectedProcedure, no role check --
// any authenticated citizen could publish a fake "official" government
// consultation immediately) writing to the same `consultations` table
// already correctly owned by participation.adminCreateOfficialConsultation
// (real verifiedIssuerId, admin-only, draft-then-open lifecycle). The
// duplicate has been removed entirely; this confirms the one remaining,
// correct path still works end-to-end and is still admin-gated.
function makeUserContext(userId: number, role: string): TrpcContext {
  return {
    user: { id: userId, role, openId: `cipe-gate-test-${userId}`, name: "Cipe Gate Test" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM users;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1) throw new Error("Refusing to proceed -- wrong database.");

  const citizenId = 888_777_010;
  const adminId = 888_777_011;
  const [existingCitizen] = await db.select({ id: users.id }).from(users).where(eq(users.id, citizenId)).limit(1);
  if (!existingCitizen) await db.insert(users).values({ id: citizenId, openId: `cipe-gate-test-${citizenId}`, name: "Citizen", role: "user" });
  const [existingAdmin] = await db.select({ id: users.id }).from(users).where(eq(users.id, adminId)).limit(1);
  if (!existingAdmin) await db.insert(users).values({ id: adminId, openId: `cipe-gate-test-${adminId}`, name: "Admin", role: "admin" });

  console.log("=== Step 1: The old duplicate procedure no longer exists at all ===");
  const citizenCaller = appRouter.createCaller(makeUserContext(citizenId, "user"));
  let procedureGone = false;
  try {
    await (citizenCaller as any).cipe.createInstitutionalConsultation({});
  } catch (e: any) {
    procedureGone = e?.code === "NOT_FOUND";
    console.log("Rejected with:", e?.code, e?.message);
  }
  console.log("Duplicate procedure removed:", procedureGone);

  console.log("\n=== Step 2: A regular citizen cannot use the real admin path either ===");
  let citizenBlocked = false;
  try {
    await citizenCaller.participation.adminCreateOfficialConsultation({
      title: "should not be allowed",
      verifiedIssuerId: 1,
      verifiedIssuerName: "Fake Ministry",
      mandateSource: "Fake Act",
      governanceApprovalRef: "N/A",
    });
  } catch (e: any) {
    citizenBlocked = e?.code === "FORBIDDEN";
    console.log("Rejected with:", e?.code, e?.message);
  }
  console.log("Citizen correctly blocked:", citizenBlocked);

  console.log("\n=== Step 3: An admin can still create + open one via the real, consolidated path ===");
  const adminCaller = appRouter.createCaller(makeUserContext(adminId, "admin"));
  let consultationId: number | undefined;
  try {
    const created = await adminCaller.participation.adminCreateOfficialConsultation({
      title: `Gate Test Consultation ${Date.now()}`,
      description: "test",
      verifiedIssuerId: 1,
      verifiedIssuerName: "Ministry Test",
      mandateSource: "Test Act Cap 000",
      governanceApprovalRef: "TEST-REF-001",
    });
    consultationId = created.id;
    console.log("Admin creation succeeded (draft):", JSON.stringify(created));

    await adminCaller.participation.adminOpenOfficialConsultation({ id: consultationId });
    const [row] = await db.select({ status: consultations.status }).from(consultations).where(eq(consultations.id, consultationId)).limit(1);
    console.log("Status after adminOpenOfficialConsultation:", row?.status);
  } finally {
    if (consultationId) {
      await db.delete(consultations).where(eq(consultations.id, consultationId));
      console.log("Cleaned up test consultation.");
    }
  }

  console.log("\nOVERALL:", procedureGone && citizenBlocked && !!consultationId ? "PASS" : "FAIL");
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
