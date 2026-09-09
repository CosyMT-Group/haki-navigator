import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  businessProfiles,
  businessServiceOfferings,
  businessLocations,
  businessFeedback,
  opsServicePerformance,
  opsSignals,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `oic-p3-test-${userId}`, name: "OIC Phase 3 Test User" } as any,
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

// OIC Phase 3 — Services & Operations Intelligence. Verifies the new
// aggregation procedure (ops.getMyOrganizationOperations) reconnects real,
// already-live organization data (offerings/locations/feedback) with the
// entity-generic ops_* layer under entityType="business_profile", honors
// the same authorization boundary as the rest of OIC, and never fabricates
// a number for capabilities that have zero real rows.
describe("OIC Phase 3 — authorization", () => {
  it("an unauthenticated caller cannot call the procedure at all", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(caller.ops.getMyOrganizationOperations()).rejects.toThrow();
  });

  it("an authenticated user who owns no organization gets null, not an error and not another user's data", async () => {
    const caller = appRouter.createCaller(makeUserContext(444_555_666));
    const result = await caller.ops.getMyOrganizationOperations();
    expect(result).toBeNull();
  });
});

describe("OIC Phase 3 — real data reconnection and cross-organization isolation", () => {
  it("reconnects real offerings, locations, and citizen feedback for the authorized owner only", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 777_888_999;
    const otherOwnerId = 222_333_444;
    const slug = `oic-p3-test-${Date.now()}`;

    const orgOrgId = await createTestOrganization(db, "OIC Phase 3 Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgOrgId,
      name: "OIC Phase 3 Test Org",
      slug,
      area: "Test-only validation record",
      category: "Technology",
      claimedByUserId: ownerId,
      claimStatus: "verified",
      verificationStatus: "unverified",
    } as any).returning();

    const otherOrgOrgId = await createTestOrganization(db, "OIC Phase 3 Test Org (Other Owner)");
    const [otherOrg] = await db.insert(businessProfiles).values({
      organizationId: otherOrgOrgId,
      name: "OIC Phase 3 Test Org (Other Owner)",
      slug: `oic-p3-other-${Date.now()}`,
      area: "Test-only validation record",
      category: "Technology",
      claimedByUserId: otherOwnerId,
      claimStatus: "verified",
      verificationStatus: "unverified",
    } as any).returning();

    const [offering] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id,
      offeringType: "service",
      offeringName: "Test-only Consulting Service",
      isActive: true,
    } as any).returning();

    const [location] = await db.insert(businessLocations).values({
      businessProfileId: org.id,
      locationName: "Test-only Head Office",
      town: "Nairobi",
      county: "Nairobi",
      isActive: true,
    } as any).returning();

    const [feedback] = await db.insert(businessFeedback).values({
      businessProfileId: org.id,
      rating: 4,
      experienceType: "positive",
      feedbackText: "Test-only feedback record",
      moderationStatus: "approved",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      const result = await caller.ops.getMyOrganizationOperations();
      expect(result).not.toBeNull();
      expect(result!.organization.id).toBe(org.id);

      expect(result!.offeringLandscape.total).toBe(1);
      expect(result!.offeringLandscape.dataStatus).toBe("organization_provided");
      expect(result!.offeringLandscape.list.map((o: any) => o.id)).toContain(offering.id);

      expect(result!.geographicOperations.total).toBe(1);
      expect(result!.geographicOperations.list.map((l: any) => l.id)).toContain(location.id);

      expect(result!.serviceExperience.citizenFeedback.total).toBe(1);
      expect(result!.serviceExperience.citizenFeedback.avgRating).toBe(4);
      expect(result!.serviceExperience.citizenFeedback.recent.map((f: any) => f.id)).toContain(feedback.id);

      // Cross-organization isolation: the other authenticated owner must
      // never see this organization's offerings/locations/feedback.
      const otherCaller = appRouter.createCaller(makeUserContext(otherOwnerId));
      const otherResult = await otherCaller.ops.getMyOrganizationOperations();
      expect(otherResult!.organization.id).toBe(otherOrg.id);
      expect(otherResult!.offeringLandscape.total).toBe(0);
      expect(otherResult!.geographicOperations.total).toBe(0);
      expect(otherResult!.serviceExperience.citizenFeedback.total).toBe(0);
    } finally {
      await db.delete(businessFeedback).where(eq(businessFeedback.id, feedback.id));
      await db.delete(businessLocations).where(eq(businessLocations.id, location.id));
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offering.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, otherOrg.id));
      await deleteTestOrganization(db, orgOrgId);
      await deleteTestOrganization(db, otherOrgOrgId);
    }
  });

  it("honestly reports operational status, service performance, and bottlenecks as unavailable when zero ops_* rows exist — never a fabricated number", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 333_222_111;
    const orgId = await createTestOrganization(db, "OIC Phase 3 Empty-State Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "OIC Phase 3 Empty-State Test Org",
      slug: `oic-p3-empty-${Date.now()}`,
      area: "Test-only validation record",
      category: "Technology",
      claimedByUserId: ownerId,
      claimStatus: "verified",
      verificationStatus: "unverified",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      const result = await caller.ops.getMyOrganizationOperations();

      expect(result!.operationalStatus.dataStatus).toBe("unavailable");
      expect(result!.operationalStatus.status).toBeNull();
      expect(result!.servicePerformance.dataStatus).toBe("unavailable");
      expect(result!.servicePerformance.periods).toEqual([]);
      expect(result!.bottlenecks.dataStatus).toBe("unavailable");
      expect(result!.bottlenecks.total).toBe(0);
      expect(result!.trend.dataStatus).toBe("unavailable");
      expect(result!.trend.direction).toBe("insufficient_data");
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("derives a trend direction only once there are two or more real service-performance periods, and reconnects real bottleneck signals", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 111_999_222;
    const orgId = await createTestOrganization(db, "OIC Phase 3 Trend Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "OIC Phase 3 Trend Test Org",
      slug: `oic-p3-trend-${Date.now()}`,
      area: "Test-only validation record",
      category: "Technology",
      claimedByUserId: ownerId,
      claimStatus: "verified",
      verificationStatus: "unverified",
    } as any).returning();

    const [perfOlder] = await db.insert(opsServicePerformance).values({
      entityType: "business_profile",
      entityId: org.id,
      periodType: "monthly",
      periodStart: new Date("2026-06-01"),
      completionRatePct: 60,
    } as any).returning();

    const [perfNewer] = await db.insert(opsServicePerformance).values({
      entityType: "business_profile",
      entityId: org.id,
      periodType: "monthly",
      periodStart: new Date("2026-07-01"),
      completionRatePct: 90,
    } as any).returning();

    const [signal] = await db.insert(opsSignals).values({
      entityType: "business_profile",
      entityId: org.id,
      severity: "critical",
      title: "Test-only bottleneck signal",
      signalType: "delay",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      const result = await caller.ops.getMyOrganizationOperations();

      expect(result!.servicePerformance.dataStatus).toBe("calculated");
      expect(result!.servicePerformance.periods.length).toBe(2);
      expect(result!.trend.dataStatus).toBe("derived");
      expect(result!.trend.direction).toBe("improving");

      expect(result!.bottlenecks.dataStatus).toBe("observed");
      expect(result!.bottlenecks.total).toBe(1);
      expect(result!.bottlenecks.list.map((s: any) => s.id)).toContain(signal.id);
    } finally {
      await db.delete(opsSignals).where(eq(opsSignals.id, signal.id));
      await db.delete(opsServicePerformance).where(eq(opsServicePerformance.id, perfOlder.id));
      await db.delete(opsServicePerformance).where(eq(opsServicePerformance.id, perfNewer.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });
});

describe("OIC Phase 3 — UI wiring and data-honesty", () => {
  // Reconciled for the Section 3 rename (Operations & Service Intelligence,
  // per the product/UX reference mock) -- the OIC shell moved to a routed
  // OicShell + one-page-per-screen architecture (client/src/pages/oic/*Page.tsx)
  // before this rename; "OrganizationIntelligenceCenter.tsx" was a stale
  // reference to an even earlier iteration that no longer exists.
  it("the Operations & Service Intelligence screen renders the real panel, not a generic readiness card", () => {
    const source = projectFile("client", "src", "pages", "oic", "OperationsServiceIntelligencePage.tsx");
    expect(source).toContain('import { OperationsServiceIntelligencePanel } from "@/components/oic/OperationsServiceIntelligencePanel"');
    expect(source).toContain('activeScreen="operations-service-intelligence"');
    expect(source).toContain("<OperationsServiceIntelligencePanel");
  });

  it("the panel calls the real, authorization-bound tRPC procedure — no client-supplied entity id anywhere", () => {
    const source = projectFile("client", "src", "components", "oic", "OperationsServiceIntelligencePanel.tsx");
    expect(source).toContain("trpc.ops.getMyOrganizationOperations.useQuery(");
    expect(source).not.toMatch(/entityId\s*:/);
  });

  it("no hardcoded fabricated figures appear anywhere in the new panel — every number renders from the query result", () => {
    const source = projectFile("client", "src", "components", "oic", "OperationsServiceIntelligencePanel.tsx");
    expect(source).not.toMatch(/\+\d+%/);
    expect(source).not.toMatch(/KES\s?\d/);
  });

  it("the server procedure re-derives organization identity from ctx.user.id and never accepts a client-supplied entity id", () => {
    const source = projectFile("server", "routers", "ops.ts");
    const procedureStart = source.indexOf("getMyOrganizationOperations: protectedProcedure");
    expect(procedureStart).toBeGreaterThan(-1);
    const procedureSource = source.slice(procedureStart, procedureStart + 1200);
    expect(procedureSource).toContain("eq(businessProfiles.claimedByUserId, ctx.user.id)");
  });

  it("uses entityType business_profile against the same entity-generic ops tables the rest of the router already uses — no new table, no new metrics engine", () => {
    const source = projectFile("server", "routers", "ops.ts");
    expect(source).toContain('const entityType = "business_profile"');
    expect(source).toContain("getStatisticalReliability(experienceRows.length)");
  });
});
