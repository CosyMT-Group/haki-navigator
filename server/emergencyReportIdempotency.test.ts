import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, emergencyScenarios, incidents } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `report-idempotency-test-${userId}`, name: "Report Idempotency Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture, phase 6 (migration 0090): reportIncident
// idempotency -- the server-side precondition for a real offline-first
// submission queue. A citizen on poor connectivity may retry the same
// "Report to HAKI" tap without knowing whether the first attempt reached
// the server; a retry with the same idempotencyKey must return the SAME
// incident, never create a duplicate.
describe("Emergency reportIncident idempotency (migration 0090)", () => {
  it("a retried report with the same idempotencyKey returns the same incident/subject/dimension, never a duplicate", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-ri-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");

    const key = `test-only-idem-${Date.now()}`;
    let firstIncidentId: number | undefined;
    try {
      const first = await caller.emergency.reportIncident({
        scenarioId: scenario.id, description: "Test-only idempotency fixture -- should never persist", idempotencyKey: key,
      });
      firstIncidentId = first.incident.id;

      const retry = await caller.emergency.reportIncident({
        scenarioId: scenario.id, description: "Test-only idempotency fixture (retry, should never reach the server as a new row)", idempotencyKey: key,
      });

      expect(retry.incident.id).toBe(first.incident.id);
      expect(retry.subject.id).toBe(first.subject.id);
      expect(retry.dimension.id).toBe(first.dimension.id);

      const rows = await db.select().from(incidents).where(eq(incidents.idempotencyKey, key));
      expect(rows.length).toBe(1);

      // A different key (or none at all) is a genuinely different report,
      // never conflated with the first.
      const different = await caller.emergency.reportIncident({
        scenarioId: scenario.id, description: "Test-only idempotency fixture -- a separate report, should never persist",
      });
      expect(different.incident.id).not.toBe(first.incident.id);
      await db.delete(incidents).where(eq(incidents.id, different.incident.id));
    } finally {
      if (firstIncidentId) await db.delete(incidents).where(eq(incidents.id, firstIncidentId));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});
