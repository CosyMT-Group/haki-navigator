import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations, organizationMemberships, organizationCapabilities, organizationOperationalStatus,
  capabilities, users, emergencyScenarios, incidents, responseActions,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `serviceability-test-${userId}`, name: "Serviceability Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture: Serviceability / spatial-ranking structure
// (migration 0050). Checked directly before building this: zero real
// coordinates exist anywhere reachable from organizations in production.
// These tests prove the ranking logic is real and correct given that
// honest reality -- capability-gating, exclusion, current-assignment, and
// radius-expansion are all real behavior; distance is correctly null,
// not fabricated.
describe("Emergency serviceability ranking (migration 0050)", () => {
  it("only a member of the organization (or an admin) can update its operational status", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Serviceability Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [member] = await db.insert(users).values({ openId: `test-only-svc-member-${Date.now()}`, name: "Test-only Member" } as any).returning();
    const membership = await db.insert(organizationMemberships).values({ organizationId: org.id, userId: member.id, role: "editor", status: "active" } as any).returning();

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(998_100_100));
      await expect(strangerCaller.emergency.updateOrganizationOperationalStatus({
        organizationId: org.id, status: "open", capacityStatus: "available",
      })).rejects.toMatchObject({ code: "FORBIDDEN" });

      const memberCaller = appRouter.createCaller(makeUserContext(member.id));
      const updated = await memberCaller.emergency.updateOrganizationOperationalStatus({
        organizationId: org.id, status: "limited", capacityStatus: "limited", sourceName: "Test-only self-report",
      });
      expect(updated.status).toBe("limited");
      expect(updated.updatedByUserId).toBe(member.id);

      // Upsert: calling again updates the same row, not a new one.
      const updatedAgain = await memberCaller.emergency.updateOrganizationOperationalStatus({
        organizationId: org.id, status: "open", capacityStatus: "available",
      });
      expect(updatedAgain.id).toBe(updated.id);

      const rows = await db.select().from(organizationOperationalStatus).where(eq(organizationOperationalStatus.organizationId, org.id));
      expect(rows.length).toBe(1);
    } finally {
      await db.delete(organizationOperationalStatus).where(eq(organizationOperationalStatus.organizationId, org.id));
      await db.delete(organizationMemberships).where(eq(organizationMemberships.id, membership[0]!.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, member.id));
    }
  });

  it("ranking only ever considers organizations holding the required capability, excludes a self-reported 'closed' org, and flags current assignment", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-svc-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "medical_emergency")).limit(1);
    if (!scenario) throw new Error("medical_emergency scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only serviceability fixture -- should never persist" });

    const [traumaCare] = await db.select().from(capabilities).where(eq(capabilities.key, "trauma_care")).limit(1);
    if (!traumaCare) throw new Error("trauma_care capability fixture unavailable");
    const [incapableCapability] = await db.select().from(capabilities).where(eq(capabilities.key, "legal_aid")).limit(1);
    if (!incapableCapability) throw new Error("legal_aid capability fixture unavailable");

    const [capableOrg] = await db.insert(organizations).values({ canonicalName: `Test-only Capable Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [closedOrg] = await db.insert(organizations).values({ canonicalName: `Test-only Closed Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [wrongCapabilityOrg] = await db.insert(organizations).values({ canonicalName: `Test-only Wrong-Capability Org ${Date.now()}`, orgType: "other" } as any).returning();

    const claim1 = await db.insert(organizationCapabilities).values({ organizationId: capableOrg.id, capabilityId: traumaCare.id } as any).returning();
    const claim2 = await db.insert(organizationCapabilities).values({ organizationId: closedOrg.id, capabilityId: traumaCare.id } as any).returning();
    const claim3 = await db.insert(organizationCapabilities).values({ organizationId: wrongCapabilityOrg.id, capabilityId: incapableCapability.id } as any).returning();
    const closedStatus = await db.insert(organizationOperationalStatus).values({ organizationId: closedOrg.id, status: "closed", capacityStatus: "full" } as any).returning();

    const [responder] = await db.insert(users).values({ openId: `test-only-svc-responder-${Date.now()}`, name: "Test-only Responder" } as any).returning();
    const membership = await db.insert(organizationMemberships).values({ organizationId: capableOrg.id, userId: responder.id, role: "editor", status: "active" } as any).returning();
    const responderCaller = appRouter.createCaller(makeUserContext(responder.id));
    const action = await responderCaller.emergency.assignResponse({ dimensionId: dimension.id, organizationId: capableOrg.id, capabilityKey: "trauma_care" });

    try {
      const result = await caller.emergency.rankRespondersForDimension({ dimensionId: dimension.id });

      const seenOrgIds = result.candidates.map((c) => c.organizationId);
      expect(seenOrgIds).toContain(capableOrg.id);
      expect(seenOrgIds).toContain(closedOrg.id);
      // Wrong-capability org is never even a candidate -- "a nearest
      // facility is not automatically considered suitable" starts with
      // never becoming a candidate at all.
      expect(seenOrgIds).not.toContain(wrongCapabilityOrg.id);

      const capableEntry = result.candidates.find((c) => c.organizationId === capableOrg.id)!;
      expect(capableEntry.excluded).toBe(false);
      expect(capableEntry.alreadyAssigned).toBe(true);
      // No real coordinates exist anywhere in this data -- distance is
      // honestly null, never a fabricated number.
      expect(capableEntry.distanceKm).toBeNull();

      const closedEntry = result.candidates.find((c) => c.organizationId === closedOrg.id)!;
      expect(closedEntry.excluded).toBe(true);
      expect(closedEntry.exclusionReason).toBe("reported closed");
      expect(closedEntry.alreadyAssigned).toBe(false);

      // Excluded entries sort after non-excluded ones.
      const closedIndex = result.candidates.findIndex((c) => c.organizationId === closedOrg.id);
      const capableIndex = result.candidates.findIndex((c) => c.organizationId === capableOrg.id);
      expect(capableIndex).toBeLessThan(closedIndex);
    } finally {
      await db.delete(responseActions).where(eq(responseActions.id, action.id));
      await db.delete(organizationOperationalStatus).where(eq(organizationOperationalStatus.id, closedStatus[0]!.id));
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim1[0]!.id));
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim2[0]!.id));
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim3[0]!.id));
      await db.delete(organizationMemberships).where(eq(organizationMemberships.id, membership[0]!.id));
      await db.delete(organizations).where(eq(organizations.id, capableOrg.id));
      await db.delete(organizations).where(eq(organizations.id, closedOrg.id));
      await db.delete(organizations).where(eq(organizations.id, wrongCapabilityOrg.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, responder.id));
    }
  });

  it("search expands when a radius is given but nothing capable has a known distance within it -- a real fallback, not a documented intention", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-svc-radius-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only radius fixture -- should never persist", latitude: -1.286389, longitude: 36.817223,
    });

    const [rescueCapability] = await db.select().from(capabilities).where(eq(capabilities.key, "structural_fire_response")).limit(1);
    if (!rescueCapability) throw new Error("structural_fire_response capability fixture unavailable");
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Radius Org ${Date.now()}`, orgType: "other" } as any).returning();
    const claim = await db.insert(organizationCapabilities).values({ organizationId: org.id, capabilityId: rescueCapability.id } as any).returning();

    try {
      // Incident has real coordinates, but the org's location is unknown
      // (no business_locations row for it) -- distanceKm is null, so it
      // can never fall "inside" a numeric radius. The search must expand
      // rather than return nothing.
      const result = await caller.emergency.rankRespondersForDimension({ dimensionId: dimension.id, radiusKm: 5 });
      expect(result.expanded).toBe(true);
      expect(result.candidates.some((c) => c.organizationId === org.id)).toBe(true);
    } finally {
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim[0]!.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("a stranger cannot rank responders for an incident they have no standing on", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-svc-stranger-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "flood")).limit(1);
    if (!scenario) throw new Error("flood scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only stranger fixture -- should never persist" });

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(998_200_200));
      await expect(strangerCaller.emergency.rankRespondersForDimension({ dimensionId: dimension.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});
