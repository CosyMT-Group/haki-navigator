import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations, capabilities, organizationCapabilities, organizationMemberships, users,
  emergencyScenarios, incidents, escalations,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `escalation-test-${userId}`, name: "Escalation Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture: Escalation (migration 0042). A first-class event
// scoped to an incident dimension, with the checklist's explicit
// "cross-border escalation requires human authorization" rule enforced as
// a real, testable gate -- not merely documented.
describe("Emergency escalation (migration 0042)", () => {
  async function makeReporterAndIncident(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, scenarioKey: string) {
    const [reporter] = await db.insert(users).values({ openId: `test-only-escalation-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
    if (!scenario) throw new Error(`${scenarioKey} scenario fixture unavailable`);
    const { incident, dimension } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only escalation fixture -- should never persist" });
    return { reporter, caller, incident, dimension };
  }

  it("a stranger cannot escalate a dimension; the incident's reporter can, with a real trigger and pending status", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "structure_fire");

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(992_100_100));
      await expect(strangerCaller.emergency.escalateDimension({ dimensionId: dimension.id, trigger: "capability_insufficient" }))
        .rejects.toMatchObject({ code: "FORBIDDEN" });

      const escalation = await caller.emergency.escalateDimension({
        dimensionId: dimension.id, trigger: "capability_insufficient", reason: "Test-only: no local resource has structural_fire_response",
      });
      expect(escalation.status).toBe("pending");
      expect(escalation.trigger).toBe("capability_insufficient");
      expect(escalation.triggeredByUserId).toBe(reporter.id);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("only a member of the target organization (or an admin) can acknowledge or resolve an escalation targeting it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "earthquake");
    const [targetOrg] = await db.insert(organizations).values({ canonicalName: `Test-only Escalation Target Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [targetUser] = await db.insert(users).values({ openId: `test-only-escalation-target-${Date.now()}`, name: "Test-only Target Org Member" } as any).returning();
    const membership = await db.insert(organizationMemberships).values({ organizationId: targetOrg.id, userId: targetUser.id, role: "viewer", status: "active" } as any).returning();

    const escalation = await caller.emergency.escalateDimension({
      dimensionId: dimension.id, trigger: "severity_increase", targetOrganizationId: targetOrg.id,
    });

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(992_200_200));
      await expect(strangerCaller.emergency.acknowledgeEscalation({ escalationId: escalation.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

      const targetCaller = appRouter.createCaller(makeUserContext(targetUser.id));
      const acknowledged = await targetCaller.emergency.acknowledgeEscalation({ escalationId: escalation.id });
      expect(acknowledged.status).toBe("acknowledged");
      expect(acknowledged.acknowledgedAt).toBeTruthy();

      const resolved = await targetCaller.emergency.resolveEscalation({ escalationId: escalation.id, status: "actioned", outcome: "Test-only: unit dispatched" });
      expect(resolved.status).toBe("actioned");
      expect(resolved.outcome).toBe("Test-only: unit dispatched");
    } finally {
      await db.delete(escalations).where(eq(escalations.id, escalation.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizationMemberships).where(eq(organizationMemberships.id, membership[0]!.id));
      await db.delete(organizations).where(eq(organizations.id, targetOrg.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, targetUser.id));
    }
  });

  // Fixed bug found during the case-by-case service review: the code only
  // ever checked ctx.user.role for the no-target-org branch -- an admin
  // acting on an escalation that DOES have a real targetOrganizationId
  // fell through to requireOrgAccess and was incorrectly rejected, since
  // organization_memberships has 0 rows in production. The comment above
  // this describe block's first membership test already documented "or an
  // admin" as the intent; this proves that path now actually works.
  it("an admin can acknowledge and resolve an escalation that has a real target organization, without being a member of it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "flood");
    const [targetOrg] = await db.insert(organizations).values({ canonicalName: `Test-only Admin-Escalation Target Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [adminUser] = await db.insert(users).values({ openId: `test-only-escalation-admin2-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();

    const escalation = await caller.emergency.escalateDimension({
      dimensionId: dimension.id, trigger: "responder_unavailable", targetOrganizationId: targetOrg.id,
    });
    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

    try {
      const [membership] = await db.select().from(organizationMemberships).where(eq(organizationMemberships.organizationId, targetOrg.id)).limit(1);
      expect(membership).toBeUndefined();

      const acknowledged = await adminCaller.emergency.acknowledgeEscalation({ escalationId: escalation.id });
      expect(acknowledged.status).toBe("acknowledged");

      const resolved = await adminCaller.emergency.resolveEscalation({ escalationId: escalation.id, status: "declined", outcome: "Test-only: no capacity" });
      expect(resolved.status).toBe("declined");
    } finally {
      await db.delete(escalations).where(eq(escalations.id, escalation.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizations).where(eq(organizations.id, targetOrg.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, adminUser.id));
    }
  });

  it("an escalation requiring authorization cannot be resolved until an admin authorizes it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "flood");
    const [targetOrg] = await db.insert(organizations).values({ canonicalName: `Test-only Cross-Border Target Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [targetUser] = await db.insert(users).values({ openId: `test-only-crossborder-target-${Date.now()}`, name: "Test-only Cross-Border Target" } as any).returning();
    const membership = await db.insert(organizationMemberships).values({ organizationId: targetOrg.id, userId: targetUser.id, role: "viewer", status: "active" } as any).returning();

    const escalation = await caller.emergency.escalateDimension({
      dimensionId: dimension.id, trigger: "jurisdiction_change", targetOrganizationId: targetOrg.id, requiresAuthorization: true,
    });
    let adminUser: typeof targetUser | undefined;

    try {
      const targetCaller = appRouter.createCaller(makeUserContext(targetUser.id));
      await targetCaller.emergency.acknowledgeEscalation({ escalationId: escalation.id });

      await expect(targetCaller.emergency.resolveEscalation({ escalationId: escalation.id, status: "actioned" }))
        .rejects.toMatchObject({ code: "BAD_REQUEST" });

      // A non-admin cannot authorize it either.
      await expect(targetCaller.emergency.authorizeEscalation({ escalationId: escalation.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

      [adminUser] = await db.insert(users).values({ openId: `test-only-escalation-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
      const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));
      const authorized = await adminCaller.emergency.authorizeEscalation({ escalationId: escalation.id });
      expect(authorized.authorizedAt).toBeTruthy();
      expect(authorized.authorizedByUserId).toBe(adminUser.id);

      const resolved = await targetCaller.emergency.resolveEscalation({ escalationId: escalation.id, status: "actioned" });
      expect(resolved.status).toBe("actioned");
    } finally {
      await db.delete(escalations).where(eq(escalations.id, escalation.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizationMemberships).where(eq(organizationMemberships.id, membership[0]!.id));
      await db.delete(organizations).where(eq(organizations.id, targetOrg.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, targetUser.id));
      if (adminUser) await db.delete(users).where(eq(users.id, adminUser.id));
    }
  });

  it("an escalation with only a free-text target (no canonical organization) can only be acknowledged by an admin", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "landslide");

    const escalation = await caller.emergency.escalateDimension({
      dimensionId: dimension.id, trigger: "manual", targetDescription: "Test-only: County Disaster Operations Centre",
    });

    try {
      await expect(caller.emergency.acknowledgeEscalation({ escalationId: escalation.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

      const adminCaller = appRouter.createCaller(makeUserContext(992_400_400, "admin"));
      const acknowledged = await adminCaller.emergency.acknowledgeEscalation({ escalationId: escalation.id });
      expect(acknowledged.status).toBe("acknowledged");
    } finally {
      await db.delete(escalations).where(eq(escalations.id, escalation.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("deleting an incident cascades through to its dimension's escalations", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "building_collapse");

    const escalation = await caller.emergency.escalateDimension({ dimensionId: dimension.id, trigger: "response_timeout" });

    await db.delete(incidents).where(eq(incidents.id, incident.id));
    const remaining = await db.select().from(escalations).where(eq(escalations.id, escalation.id));
    expect(remaining.length).toBe(0);

    await db.delete(users).where(eq(users.id, reporter.id));
  });
});
