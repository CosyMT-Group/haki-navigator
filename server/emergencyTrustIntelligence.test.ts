import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  responseActions, communications, incidents, incidentSubjects, incidentDimensions,
  emergencyScenarios, organizations, capabilities, users,
} from "../drizzle/schema";
import { eq, inArray } from "drizzle-orm";

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `trust-test-${userId}`, name: "Trust Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Trust Intelligence (this pass): getOrganizationTrustProfile reads only
// real response_actions/communications rows -- these tests prove both the
// honest "insufficient_data" default (matching production, which has 0
// rows in both tables) and that real per-dimension RED/AMBER/GREEN bands
// come out correctly once enough real events exist.
describe("Emergency trust intelligence — getOrganizationTrustProfile", () => {
  it("an organization with no response_actions/communications history honestly reports insufficient_data throughout, never a guessed band", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [user] = await db.insert(users).values({ openId: `trust-test-empty-${Date.now()}`, name: "Test-only User" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(user.id));
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Trust Org Empty ${Date.now()}`, orgType: "other" } as any).returning();

    try {
      const profile = await caller.emergency.getOrganizationTrustProfile({ organizationId: org.id });
      expect(profile.statisticalReliability).toBe("insufficient_data");
      expect(profile.dimensions.reliability.band).toBe("insufficient_data");
      expect(profile.dimensions.dispatch.band).toBe("insufficient_data");
      expect(profile.dimensions.communicationDelivery.band).toBe("insufficient_data");
      expect(profile.dimensions.communicationAcknowledgment.band).toBe("insufficient_data");
      // Latency dimensions are deliberately never banded (no verified
      // benchmark exists), but with zero data the average itself is null.
      expect(profile.dimensions.arrival.band).toBe("unbanded");
      expect(profile.dimensions.arrival.avgArrivalLatencyMinutes).toBeNull();
    } finally {
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, user.id));
    }
  });

  it("real response_action and communication history over the sample-size floor produces real RED/AMBER/GREEN rate bands and real (unbanded) latency numbers", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [user] = await db.insert(users).values({ openId: `trust-test-real-${Date.now()}`, name: "Test-only User" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(user.id));
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Trust Org Real ${Date.now()}`, orgType: "other" } as any).returning();
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");
    const [capability] = await db.select().from(capabilities).where(eq(capabilities.key, "structural_fire_response")).limit(1);
    if (!capability) throw new Error("structural_fire_response capability fixture unavailable");

    const createdIncidentIds: number[] = [];
    try {
      // 12 dimensions, each with its own response_action for the same org:
      // 10 dispatched-and-completed (real 5-minute dispatch latency, real
      // 10-minute arrival latency), 2 assigned-but-cancelled (never
      // dispatched) -- a real, deliberately imperfect record, not a
      // manufactured "all green" fixture.
      for (let i = 0; i < 12; i++) {
        const [incident] = await db.insert(incidents).values({ scenarioId: scenario.id, description: "Test-only trust fixture -- should never persist" } as any).returning();
        createdIncidentIds.push(incident.id);
        const [subject] = await db.insert(incidentSubjects).values({ incidentId: incident.id, subjectType: "individual" } as any).returning();
        const [dimension] = await db.insert(incidentDimensions).values({ subjectId: subject.id, dimensionTypeId: scenario.dimensionTypeId } as any).returning();

        const assignedAt = new Date(Date.now() - 60 * 60000);
        if (i < 10) {
          const dispatchedAt = new Date(assignedAt.getTime() + 5 * 60000);
          const onSceneAt = new Date(dispatchedAt.getTime() + 10 * 60000);
          const completedAt = new Date(onSceneAt.getTime() + 20 * 60000);
          await db.insert(responseActions).values({
            dimensionId: dimension.id, organizationId: org.id, capabilityId: capability.id,
            status: "completed", assignedAt, dispatchedAt, onSceneAt, completedAt,
          } as any);
        } else {
          await db.insert(responseActions).values({
            dimensionId: dimension.id, organizationId: org.id, capabilityId: capability.id,
            status: "cancelled", assignedAt,
          } as any);
        }
      }

      // Communications: 10 sent-and-delivered (9 acknowledged, 1 not), 2
      // never sent (still queued) -- deliveryRatePct = 10/10 = 100% (green),
      // acknowledgmentRatePct = 9/10 = 90% (green).
      const commIds: number[] = [];
      for (let i = 0; i < 12; i++) {
        const queuedAt = new Date(Date.now() - 30 * 60000);
        if (i < 10) {
          const sentAt = new Date(queuedAt.getTime() + 60000);
          const deliveredAt = new Date(sentAt.getTime() + 60000);
          const acknowledgedAt = i < 9 ? new Date(deliveredAt.getTime() + 5 * 60000) : null;
          const [row] = await db.insert(communications).values({
            incidentId: createdIncidentIds[0], recipientType: "organization", recipientOrganizationId: org.id,
            channel: "sms", messageContent: "Test-only trust fixture message",
            status: acknowledgedAt ? "acknowledged" : "delivered", queuedAt, sentAt, deliveredAt, acknowledgedAt,
          } as any).returning();
          commIds.push(row.id);
        } else {
          const [row] = await db.insert(communications).values({
            incidentId: createdIncidentIds[0], recipientType: "organization", recipientOrganizationId: org.id,
            channel: "sms", messageContent: "Test-only trust fixture message", status: "queued", queuedAt,
          } as any).returning();
          commIds.push(row.id);
        }
      }

      const profile = await caller.emergency.getOrganizationTrustProfile({ organizationId: org.id });

      expect(profile.sampleSize.responseActions).toBe(12);
      expect(profile.sampleSize.communications).toBe(12);
      expect(profile.statisticalReliability).not.toBe("insufficient_data");

      // completionRate = 10/12 = 83.3% -> amber (>=70, <90)
      expect(profile.dimensions.reliability.completionRatePct).toBeCloseTo(83.3, 1);
      expect(profile.dimensions.reliability.band).toBe("amber");

      // dispatchRate = 10/12 dispatched (2 cancelled never dispatched) -> 83.3% -> amber (>=80,<95)
      expect(profile.dimensions.dispatch.dispatchRatePct).toBeCloseTo(83.3, 1);
      expect(profile.dimensions.dispatch.band).toBe("amber");
      expect(profile.dimensions.dispatch.avgDispatchLatencyMinutes).toBeCloseTo(5, 1);

      // Latency dimensions are real numbers but never banded.
      expect(profile.dimensions.arrival.band).toBe("unbanded");
      expect(profile.dimensions.arrival.avgArrivalLatencyMinutes).toBeCloseTo(10, 1);
      expect(profile.dimensions.resolution.band).toBe("unbanded");
      expect(profile.dimensions.resolution.avgResolutionLatencyMinutes).toBeCloseTo(20, 1);

      expect(profile.dimensions.communicationDelivery.deliveryRatePct).toBeCloseTo(100, 1);
      expect(profile.dimensions.communicationDelivery.band).toBe("green");
      expect(profile.dimensions.communicationAcknowledgment.acknowledgmentRatePct).toBeCloseTo(90, 1);
      expect(profile.dimensions.communicationAcknowledgment.band).toBe("green");
    } finally {
      await db.delete(communications).where(eq(communications.recipientOrganizationId, org.id));
      await db.delete(incidents).where(inArray(incidents.id, createdIncidentIds));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, user.id));
    }
  });
});
