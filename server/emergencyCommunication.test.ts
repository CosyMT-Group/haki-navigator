import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations, organizationMemberships, users, emergencyScenarios, incidents, communications,
  organizationCapabilities, capabilities, responseActions,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `communication-test-${userId}`, name: "Communication Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture: Communication (migration 0047). Proves the
// checklist's hardest constraint here as real, testable behavior: nothing
// can be recorded as sent/delivered without an explicit provider
// reference, and nothing auto-advances past "queued."
describe("Emergency communication (migration 0047)", () => {
  async function makeReporterAndIncident(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, scenarioKey: string) {
    const [reporter] = await db.insert(users).values({ openId: `test-only-comms-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
    if (!scenario) throw new Error(`${scenarioKey} scenario fixture unavailable`);
    const { incident, dimension } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only communication fixture -- should never persist" });
    return { reporter, caller, incident, dimension };
  }

  it("a queued communication cannot be recorded as sent or delivered without a provider reference", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "flood");

    const strangerCaller = appRouter.createCaller(makeUserContext(994_100_100));
    await expect(strangerCaller.emergency.queueCommunication({
      incidentId: incident.id, channel: "sms", recipientType: "citizen", recipientUserId: reporter.id, messageContent: "Test-only",
    })).rejects.toMatchObject({ code: "FORBIDDEN" });

    const record = await caller.emergency.queueCommunication({
      incidentId: incident.id, dimensionId: dimension.id, channel: "sms", recipientType: "citizen", recipientUserId: reporter.id,
      messageContent: "Test-only: help is on the way",
    });

    try {
      expect(record.status).toBe("queued");

      const [adminUser] = await db.insert(users).values({ openId: `test-only-comms-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
      const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

      await expect(adminCaller.emergency.recordDeliveryUpdate({ communicationId: record.id, status: "delivered" }))
        .rejects.toMatchObject({ code: "BAD_REQUEST" });

      const delivered = await adminCaller.emergency.recordDeliveryUpdate({
        communicationId: record.id, status: "delivered", providerReference: "test-only-provider-ref-12345",
      });
      expect(delivered.status).toBe("delivered");
      expect(delivered.providerReference).toBe("test-only-provider-ref-12345");
      expect(delivered.deliveredAt).toBeTruthy();

      await db.delete(users).where(eq(users.id, adminUser.id));
    } finally {
      await db.delete(communications).where(eq(communications.id, record.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("acknowledgement is only possible after delivery, is distinct from delivery, and only the recipient or an admin can acknowledge", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident } = await makeReporterAndIncident(db, "earthquake");
    const record = await caller.emergency.queueCommunication({
      incidentId: incident.id, channel: "whatsapp", recipientType: "citizen", recipientUserId: reporter.id, messageContent: "Test-only",
    });

    try {
      await expect(caller.emergency.acknowledgeCommunication({ communicationId: record.id })).rejects.toMatchObject({ code: "BAD_REQUEST" });

      const [adminUser] = await db.insert(users).values({ openId: `test-only-ack-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
      const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));
      await adminCaller.emergency.recordDeliveryUpdate({ communicationId: record.id, status: "delivered", providerReference: "test-only-ref" });

      const strangerCaller = appRouter.createCaller(makeUserContext(994_200_200));
      await expect(strangerCaller.emergency.acknowledgeCommunication({ communicationId: record.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

      const acknowledged = await caller.emergency.acknowledgeCommunication({ communicationId: record.id });
      expect(acknowledged.status).toBe("acknowledged");
      expect(acknowledged.acknowledgedByUserId).toBe(reporter.id);
      // Delivery and acknowledgement are genuinely separate timestamps.
      expect(acknowledged.deliveredAt).toBeTruthy();
      expect(acknowledged.acknowledgedAt).toBeTruthy();
      expect(new Date(acknowledged.acknowledgedAt!).getTime()).toBeGreaterThanOrEqual(new Date(acknowledged.deliveredAt!).getTime());

      await db.delete(users).where(eq(users.id, adminUser.id));
    } finally {
      await db.delete(communications).where(eq(communications.id, record.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("a failed communication can be retried up to a limit, and can spawn a fallback on a different channel", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident } = await makeReporterAndIncident(db, "building_collapse");
    const [adminUser] = await db.insert(users).values({ openId: `test-only-retry-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

    const record = await caller.emergency.queueCommunication({
      incidentId: incident.id, channel: "sms", recipientType: "citizen", recipientUserId: reporter.id, messageContent: "Test-only",
    });
    await adminCaller.emergency.recordDeliveryUpdate({ communicationId: record.id, status: "failed", failureReason: "Test-only: carrier rejected" });

    let fallback: Awaited<ReturnType<typeof caller.emergency.createFallbackCommunication>> | undefined;
    try {
      const retried = await caller.emergency.retryCommunication({ communicationId: record.id });
      expect(retried.status).toBe("queued");
      expect(retried.retryCount).toBe(1);

      await adminCaller.emergency.recordDeliveryUpdate({ communicationId: record.id, status: "failed", failureReason: "Test-only: still failing" });

      fallback = await caller.emergency.createFallbackCommunication({
        originalCommunicationId: record.id, channel: "voice", messageContent: "Test-only voice fallback",
      });
      expect(fallback.channel).toBe("voice");
      expect(fallback.fallbackForId).toBe(record.id);
      expect(fallback.status).toBe("queued");

      const list = await caller.emergency.listCommunications({ incidentId: incident.id });
      expect(list.length).toBe(2);
    } finally {
      if (fallback) await db.delete(communications).where(eq(communications.id, fallback.id));
      await db.delete(communications).where(eq(communications.id, record.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, adminUser.id));
    }
  });

  it("communication status stays structurally independent of the response action it references", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, dimension } = await makeReporterAndIncident(db, "landslide");
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Comms Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [responder] = await db.insert(users).values({ openId: `test-only-comms-responder-${Date.now()}`, name: "Test-only Responder" } as any).returning();
    const membership = await db.insert(organizationMemberships).values({ organizationId: org.id, userId: responder.id, role: "editor", status: "active" } as any).returning();
    const [technicalRescue] = await db.select().from(capabilities).where(eq(capabilities.key, "technical_rescue")).limit(1);
    if (!technicalRescue) throw new Error("technical_rescue capability fixture unavailable");
    const [claim] = await db.insert(organizationCapabilities).values({
      organizationId: org.id, capabilityId: technicalRescue.id,
    } as any).returning();

    const responderCaller = appRouter.createCaller(makeUserContext(responder.id));
    const action = await responderCaller.emergency.assignResponse({ dimensionId: dimension.id, organizationId: org.id, capabilityKey: "technical_rescue" });
    const record = await caller.emergency.queueCommunication({
      incidentId: incident.id, dimensionId: dimension.id, responseActionId: action.id, channel: "sms",
      recipientType: "organization", recipientOrganizationId: org.id, messageContent: "Test-only",
    });

    try {
      await responderCaller.emergency.updateResponseStatus({ responseActionId: action.id, status: "dispatched" });
      const [reloadedComm] = await db.select().from(communications).where(eq(communications.id, record.id)).limit(1);
      expect(reloadedComm!.status).toBe("queued"); // unaffected by the response_action's own status change
    } finally {
      await db.delete(communications).where(eq(communications.id, record.id));
      await db.delete(responseActions).where(eq(responseActions.id, action.id));
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizationMemberships).where(eq(organizationMemberships.id, membership[0]!.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, responder.id));
    }
  });

  it("deleting the incident cascades to its communications", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident } = await makeReporterAndIncident(db, "structure_fire");
    const record = await caller.emergency.queueCommunication({
      incidentId: incident.id, channel: "sms", recipientType: "citizen", recipientUserId: reporter.id, messageContent: "Test-only",
    });

    await db.delete(incidents).where(eq(incidents.id, incident.id));
    const remaining = await db.select().from(communications).where(eq(communications.id, record.id));
    expect(remaining.length).toBe(0);

    await db.delete(users).where(eq(users.id, reporter.id));
  });
});
