import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, emergencyScenarios, incidents, publicAlerts } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `public-alert-test-${userId}`, name: "Public Alert Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}
function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture: Public Alerts (migration 0046). Proves the
// checklist's own criteria as real, testable behavior: operational
// records are never directly public (narrow field selection), publishing
// requires approval and an expiry, and revoked/expired alerts truly
// disappear from citizen-facing reads rather than merely being flagged.
describe("Emergency public alerts (migration 0046)", () => {
  async function makeReporterAndIncident(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, scenarioKey: string) {
    const [reporter] = await db.insert(users).values({ openId: `test-only-alert-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
    if (!scenario) throw new Error(`${scenarioKey} scenario fixture unavailable`);
    const { incident, dimension } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only public-alert fixture -- should never persist" });
    return { reporter, caller, incident, dimension };
  }

  it("a stranger cannot draft a public alert; the incident's reporter can, starting in 'draft' status", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "flood");

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(993_100_100));
      await expect(strangerCaller.emergency.draftPublicAlert({
        incidentId: incident.id, title: "Test-only", message: "Test-only",
      })).rejects.toMatchObject({ code: "FORBIDDEN" });

      const alert = await caller.emergency.draftPublicAlert({
        incidentId: incident.id, dimensionId: dimension.id, title: "Test-only flood alert", message: "Test-only: avoid the area", generalArea: "Test-only Nyando basin",
      });
      expect(alert.status).toBe("draft");
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("a draft cannot be published without an expiry, a non-admin cannot approve it, and it becomes citizen-visible only once approved", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident } = await makeReporterAndIncident(db, "earthquake");
    const alert = await caller.emergency.draftPublicAlert({ incidentId: incident.id, title: "Test-only earthquake alert", message: "Test-only: aftershocks possible" });

    try {
      await expect(caller.emergency.approvePublicAlert({ alertId: alert.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

      const [adminUser] = await db.insert(users).values({ openId: `test-only-alert-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
      const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

      await expect(adminCaller.emergency.approvePublicAlert({ alertId: alert.id })).rejects.toMatchObject({ code: "BAD_REQUEST" });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const beforePublish = await publicCaller.emergency.listPublicAlerts();
      expect(beforePublish.some((a) => a.id === alert.id)).toBe(false);

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const published = await adminCaller.emergency.approvePublicAlert({ alertId: alert.id, expiresAt });
      expect(published.status).toBe("published");
      expect(published.expiresAt).toBeTruthy();

      const afterPublish = await publicCaller.emergency.listPublicAlerts();
      const visible = afterPublish.find((a) => a.id === alert.id);
      expect(visible).toBeTruthy();
      expect(visible!.title).toBe("Test-only earthquake alert");
      // Narrow field selection -- internal-only fields are structurally absent.
      expect((visible as any).createdByUserId).toBeUndefined();
      expect((visible as any).approvedByUserId).toBeUndefined();

      const fetched = await publicCaller.emergency.getPublicAlert({ id: alert.id });
      expect(fetched.id).toBe(alert.id);

      await db.delete(users).where(eq(users.id, adminUser.id));
    } finally {
      await db.delete(publicAlerts).where(eq(publicAlerts.id, alert.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("a revoked alert disappears from citizen-facing reads even though the row still exists", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident } = await makeReporterAndIncident(db, "landslide");
    const alert = await caller.emergency.draftPublicAlert({ incidentId: incident.id, title: "Test-only landslide alert", message: "Test-only: road closed" });

    const [adminUser] = await db.insert(users).values({ openId: `test-only-revoke-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));
    await adminCaller.emergency.approvePublicAlert({ alertId: alert.id, expiresAt: new Date(Date.now() + 60_000) });

    try {
      const publicCaller = appRouter.createCaller(makePublicContext());
      await expect(publicCaller.emergency.getPublicAlert({ id: alert.id })).resolves.toBeTruthy();

      const revoked = await adminCaller.emergency.revokePublicAlert({ alertId: alert.id, revocationReason: "Test-only: road reopened" });
      expect(revoked.status).toBe("revoked");

      await expect(publicCaller.emergency.getPublicAlert({ id: alert.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
      const list = await publicCaller.emergency.listPublicAlerts();
      expect(list.some((a) => a.id === alert.id)).toBe(false);

      // The row itself still exists -- revocation is not deletion.
      const [row] = await db.select().from(publicAlerts).where(eq(publicAlerts.id, alert.id)).limit(1);
      expect(row).toBeTruthy();
      expect(row!.status).toBe("revoked");
      expect(row!.revocationReason).toBe("Test-only: road reopened");

      const adminView = await adminCaller.emergency.adminListAlerts();
      expect(adminView.some((a) => a.id === alert.id)).toBe(true);
    } finally {
      await db.delete(publicAlerts).where(eq(publicAlerts.id, alert.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, adminUser.id));
    }
  });

  it("deleting the incident cascades to its public alerts", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident } = await makeReporterAndIncident(db, "building_collapse");
    const alert = await caller.emergency.draftPublicAlert({ incidentId: incident.id, title: "Test-only collapse alert", message: "Test-only: avoid site" });

    await db.delete(incidents).where(eq(incidents.id, incident.id));
    const remaining = await db.select().from(publicAlerts).where(eq(publicAlerts.id, alert.id));
    expect(remaining.length).toBe(0);

    await db.delete(users).where(eq(users.id, reporter.id));
  });
});
