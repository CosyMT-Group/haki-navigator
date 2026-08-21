import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { incidents, emergencyScenarios, users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Emergency Architecture Phase 4 (migration 0036): Incident foundation. An
// incident is a real event referencing a scenario from Phase 3 (0035).
// This table is empty by design in production -- these tests insert and
// clean up test-only fixtures, never leaving rows behind.
describe("Emergency Architecture Phase 4 — incident foundation (migration 0036)", () => {
  it("incidents table starts empty in production (no fabricated events)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    // Only meaningful against a database that has never had this test
    // suite's own fixtures leak into it -- the finally blocks below keep
    // that true. Read-only assertion: no fixture rows are left dangling
    // from a prior interrupted run.
    const leaked = await db.select().from(incidents).where(eq(incidents.description, "Test-only Phase 4 fixture -- should never persist"));
    expect(leaked.length).toBe(0);
  });

  it("an incident can be reported anonymously against a real scenario, defaulting to status 'reported' and jurisdiction 'KE'", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [fire] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!fire) throw new Error("structure_fire scenario fixture unavailable");

    const [incident] = await db.insert(incidents).values({
      scenarioId: fire.id,
      description: "Test-only Phase 4 fixture -- should never persist",
    } as any).returning();

    try {
      expect(incident.status).toBe("reported");
      expect(incident.jurisdictionCode).toBe("KE");
      expect(incident.reportedByUserId).toBeNull();
      expect(incident.occurredAt).toBeTruthy();
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
    }
  });

  it("an incident cannot reference a nonexistent scenario, and cannot have its scenario deleted out from under it (ON DELETE RESTRICT)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    await expect(
      db.insert(incidents).values({
        scenarioId: 999_999_999,
        description: "Test-only Phase 4 fixture -- should never persist",
      } as any),
    ).rejects.toThrow();

    const [flood] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "flood")).limit(1);
    if (!flood) throw new Error("flood scenario fixture unavailable");
    const [incident] = await db.insert(incidents).values({
      scenarioId: flood.id,
      description: "Test-only Phase 4 fixture -- should never persist",
    } as any).returning();

    try {
      await expect(db.delete(emergencyScenarios).where(eq(emergencyScenarios.id, flood.id))).rejects.toThrow();
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
    }
  });

  it("when the reporting user is deleted, the incident survives with reportedByUserId set to null (ON DELETE SET NULL)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [medicalEmergency] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "medical_emergency")).limit(1);
    if (!medicalEmergency) throw new Error("medical_emergency scenario fixture unavailable");

    const [reporter] = await db.insert(users).values({
      openId: `test-only-incident-reporter-${Date.now()}`,
      name: "Test-only Incident Reporter",
    } as any).returning();

    const [incident] = await db.insert(incidents).values({
      scenarioId: medicalEmergency.id,
      reportedByUserId: reporter.id,
      description: "Test-only Phase 4 fixture -- should never persist",
    } as any).returning();

    try {
      expect(incident.reportedByUserId).toBe(reporter.id);
      await db.delete(users).where(eq(users.id, reporter.id));

      const [reloaded] = await db.select().from(incidents).where(eq(incidents.id, incident.id)).limit(1);
      expect(reloaded?.reportedByUserId).toBeNull();
      expect(reloaded?.status).toBe("reported");
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});
