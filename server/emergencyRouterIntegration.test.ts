import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations, capabilities, organizationCapabilities, organizationMemberships,
  users, emergencyScenarios, incidents, incidentSubjects, incidentDimensions, responseActions,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `emergency-router-test-${userId}`, name: "Emergency Router Test User" } as any,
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

describe("Emergency router integration — incidents and response actions", () => {
  it("an incident can be reported anonymously, and only its reporter or an admin can read it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "domestic_violence")).limit(1);
    if (!scenario) throw new Error("domestic_violence scenario fixture unavailable");

    const publicCaller = appRouter.createCaller(makePublicContext());
    const { incident } = await publicCaller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only router-integration fixture" });
    expect(incident.reportedByUserId).toBeNull();

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(991_100_200));
      await expect(strangerCaller.emergency.getIncident({ id: incident.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

      const adminCaller = appRouter.createCaller(makeUserContext(991_100_201, "admin"));
      const asAdmin = await adminCaller.emergency.getIncident({ id: incident.id });
      expect(asAdmin.id).toBe(incident.id);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
    }
  });

  it("claimForOrganization is FORBIDDEN with no organization_memberships row -- the currently-real state of production", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only No-Membership Org ${Date.now()}`, orgType: "other" } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(991_200_300));
      await expect(caller.capabilities.claimForOrganization({ organizationId: org.id, capabilityKey: "trauma_care" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  });

  it("assignResponse rejects an organization that lacks an active claim for the capability, and accepts one that has it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [reporter] = await db.insert(users).values({ openId: `test-only-router-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [responder] = await db.insert(users).values({ openId: `test-only-router-responder-${Date.now()}`, name: "Test-only Responder" } as any).returning();
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Response Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [traumaCare] = await db.select().from(capabilities).where(eq(capabilities.key, "trauma_care")).limit(1);
    if (!traumaCare) throw new Error("trauma_care capability fixture unavailable");
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "medical_emergency")).limit(1);
    if (!scenario) throw new Error("medical_emergency scenario fixture unavailable");

    const [membership] = await db.insert(organizationMemberships).values({
      organizationId: org.id, userId: responder.id, role: "editor", status: "active",
    } as any).returning();
    const [incident] = await db.insert(incidents).values({
      scenarioId: scenario.id, reportedByUserId: reporter.id, description: "Test-only router-integration fixture",
    } as any).returning();
    const [subject] = await db.insert(incidentSubjects).values({
      incidentId: incident.id, subjectType: "individual",
    } as any).returning();
    const [dimension] = await db.insert(incidentDimensions).values({
      subjectId: subject.id, dimensionTypeId: scenario.dimensionTypeId,
    } as any).returning();

    const caller = appRouter.createCaller(makeUserContext(responder.id));

    try {
      // No claim yet -- the org has no active trauma_care claim.
      await expect(caller.emergency.assignResponse({ dimensionId: dimension.id, organizationId: org.id, capabilityKey: "trauma_care" }))
        .rejects.toMatchObject({ code: "BAD_REQUEST" });

      const [claim] = await db.insert(organizationCapabilities).values({
        organizationId: org.id, capabilityId: traumaCare.id,
      } as any).returning();

      const action = await caller.emergency.assignResponse({ dimensionId: dimension.id, organizationId: org.id, capabilityKey: "trauma_care" });
      expect(action.status).toBe("assigned");

      const dispatched = await caller.emergency.updateResponseStatus({ responseActionId: action.id, status: "dispatched" });
      expect(dispatched.dispatchedAt).toBeTruthy();

      const completed = await caller.emergency.updateResponseStatus({ responseActionId: action.id, status: "completed" });
      expect(completed.completedAt).toBeTruthy();

      await expect(caller.emergency.updateResponseStatus({ responseActionId: action.id, status: "dispatched" }))
        .rejects.toMatchObject({ code: "BAD_REQUEST" });

      // Backs the admin console's per-dimension response list.
      const listed = await caller.emergency.listResponseActionsForDimension({ dimensionId: dimension.id });
      expect(listed.some((a) => a.id === action.id && a.status === "completed" && a.canonicalName === org.canonicalName)).toBe(true);
      const strangerCaller = appRouter.createCaller(makeUserContext(991_300_400));
      await expect(strangerCaller.emergency.listResponseActionsForDimension({ dimensionId: dimension.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

      await db.delete(responseActions).where(eq(responseActions.id, action.id));
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim.id));
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizationMemberships).where(eq(organizationMemberships.id, membership.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, responder.id));
    }
  });

  // organization_memberships has 0 rows in production (documented
  // repeatedly across this Emergency Architecture sequence) -- without
  // this override, literally nobody, not even an admin, could ever
  // assign a responder today. Proves the override is real, not just a
  // comment.
  it("an admin can assign and update a response without an organization_memberships row", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [reporter] = await db.insert(users).values({ openId: `test-only-router-admin-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [adminUser] = await db.insert(users).values({ openId: `test-only-router-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Admin-Assigned Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [traumaCare] = await db.select().from(capabilities).where(eq(capabilities.key, "trauma_care")).limit(1);
    if (!traumaCare) throw new Error("trauma_care capability fixture unavailable");
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "medical_emergency")).limit(1);
    if (!scenario) throw new Error("medical_emergency scenario fixture unavailable");
    const claim = await db.insert(organizationCapabilities).values({ organizationId: org.id, capabilityId: traumaCare.id } as any).returning();

    const [incident] = await db.insert(incidents).values({
      scenarioId: scenario.id, reportedByUserId: reporter.id, description: "Test-only admin-assignment fixture",
    } as any).returning();
    const [subject] = await db.insert(incidentSubjects).values({ incidentId: incident.id, subjectType: "individual" } as any).returning();
    const [dimension] = await db.insert(incidentDimensions).values({ subjectId: subject.id, dimensionTypeId: scenario.dimensionTypeId } as any).returning();

    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

    try {
      // Confirm the org genuinely has no membership row -- the admin path
      // is doing the work here, not a membership we forgot to check.
      const [membership] = await db.select().from(organizationMemberships).where(eq(organizationMemberships.organizationId, org.id)).limit(1);
      expect(membership).toBeUndefined();

      const action = await adminCaller.emergency.assignResponse({ dimensionId: dimension.id, organizationId: org.id, capabilityKey: "trauma_care" });
      expect(action.status).toBe("assigned");

      const dispatched = await adminCaller.emergency.updateResponseStatus({ responseActionId: action.id, status: "dispatched" });
      expect(dispatched.dispatchedAt).toBeTruthy();

      await db.delete(responseActions).where(eq(responseActions.id, action.id));
    } finally {
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim[0]!.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, adminUser.id));
    }
  });
});
