import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { consultations } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

function makeAdminContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `admin-${userId}`, name: "Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing -- wrong database.");

  const [target] = await db.select({ id: consultations.id }).from(consultations).where(eq(consultations.slug, "division-of-revenue-bill-2026")).limit(1);
  if (!target) throw new Error("Consultation not found");

  const ctx = makeAdminContext(16817);
  const caller = appRouter.createCaller(ctx);

  const result = await caller.participation.updateOfficialConsultation({
    id: target.id,
    reason: "Filled in real content from the Bill's public explanatory memorandum and Article 218's known mechanism, replacing the previous generic placeholder text.",
    currentPosition: "Under Article 218 of the Constitution, Parliament enacts a Division of Revenue Act each financial year setting the vertical split of nationally-raised revenue between the national government and the 47 county governments.",
    proposedChanges: "The Division of Revenue Bill 2026 sets the county equitable share and national retained share for FY 2026/2027. The National Assembly's Departmental Committee on Finance and Planning is inviting written memoranda before the Bill proceeds to the floor of the House.",
    whoIsAffected: "County governments and their residents, whose service delivery depends on timely equitable-share disbursement; national government ministries whose budgets share the same revenue pool.",
    benefits: [
      "More predictable, timely county budgets",
      "Funding tied to constitutionally-mandated formula factors (population, poverty, land area, fiscal responsibility)",
    ],
    potentialConcerns: [
      "Counties argue the proposed equitable share is below the Commission on Revenue Allocation's recommended floor",
      "Delayed disbursement has historically disrupted county service delivery regardless of the headline figure",
    ],
  });
  console.log("Updated:", JSON.stringify({ id: result.id, currentPosition: result.currentPosition }, null, 2));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
