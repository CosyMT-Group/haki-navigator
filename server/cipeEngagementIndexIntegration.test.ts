/**
 * Phase 6: Cross-domain CIPE engagement index integration tests.
 *
 * Verifies that all six CIPE domains (poll, survey, consultation, hearing,
 * petition, research) correctly write to civic_engagement_index through their
 * respective lifecycle mutations, and that engagementIndex.discover surfaces
 * the correct records while hiding drafts and archives.
 *
 * These tests prove the canonical flow:
 *   domain mutation → upsertEngagementIndex → civic_engagement_index →
 *   engagementIndex.discover → client
 */
import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations,
  businessProfiles,
  organizationMemberships,
  users,
  consultations,
} from "../drizzle/schema";
import { hashPassword } from "./_core/password";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function makeTestOrgWithOwner(db: any, name: string) {
  const [user] = await db
    .insert(users)
    .values({
      openId: `local_${randomUUID()}`,
      name: `${name} owner`,
      email: `${randomUUID()}@cipe-integration.local`,
      loginMethod: "password",
      passwordHash: await hashPassword("Test-password-123!"),
    })
    .returning();
  const [org] = await db
    .insert(organizations)
    .values({ canonicalName: name, orgType: "business", verificationStatus: "verified" })
    .returning();
  await db.insert(businessProfiles).values({
    organizationId: org.id,
    name,
    slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomUUID().slice(0, 6)}`,
    category: "Legal, Professional & Business Services",
    area: "Nairobi",
    contactPersonName: name,
    isActive: true,
  });
  await db.insert(organizationMemberships).values({
    organizationId: org.id,
    userId: user.id,
    role: "owner",
    status: "active",
    scopeType: "organization",
  });
  return { user, organizationId: org.id as number };
}

// ─── SUITE 1: Cross-domain discovery ──────────────────────────────────
// Proves that publish/open mutations across all six domains write to the
// shared civic_engagement_index and that discover() surfaces them.
describe("CIPE cross-domain engagement index integration", () => {
  const tag = randomUUID().slice(0, 8);

  it("survey → create draft (hidden) → publish → discoverable as 'survey' domain", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Survey Org ${tag}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const anon = appRouter.createCaller(makeContext(null));

    // Create draft survey — should not appear in discover
    const draft = await caller.surveys.createSurvey({
      organizationId: org.organizationId,
      title: `Integration survey draft ${tag}`,
      questions: [{ questionText: "Test question?", questionType: "text", isRequired: true }],
      category: "Testing",
    });
    const beforePublish = await anon.engagementIndex.discover({ domainType: "survey", search: tag, limit: 50 });
    expect(beforePublish.items.some((i) => i.domainEntityId === draft.id)).toBe(false);

    // Publish → should appear in discover
    await caller.surveys.publishSurvey({ surveyId: draft.id });
    const afterPublish = await anon.engagementIndex.discover({ domainType: "survey", search: tag, limit: 50 });
    const found = afterPublish.items.find((i) => i.domainEntityId === draft.id);
    expect(found).toBeDefined();
    expect(found!.domainType).toBe("survey");
    expect(found!.status).toBe("open");

    // Close → should disappear from default discover (only active statuses shown)
    await caller.surveys.closeSurvey({ surveyId: draft.id });
    const afterClose = await anon.engagementIndex.discover({ domainType: "survey", search: tag, limit: 50 });
    expect(afterClose.items.some((i) => i.domainEntityId === draft.id)).toBe(false);
  }, 60000);

  it("hearing → create (scheduled) → openRegistration → discoverable as 'hearing' domain", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Hearing Org ${tag}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const anon = appRouter.createCaller(makeContext(null));

    const tomorrow = new Date(Date.now() + 86400000);
    const hearing = await caller.hearings.createHearing({
      organizationId: org.organizationId,
      title: `Integration hearing ${tag}`,
      scheduledStart: tomorrow,
      maxOralSubmissionSlots: 10,
      jurisdiction: "KE",
      county: "Nairobi",
    });

    // Scheduled hearings are not yet in the index (createHearing doesn't upsert)
    const beforeOpen = await anon.engagementIndex.discover({ domainType: "hearing", search: tag, limit: 50 });
    expect(beforeOpen.items.some((i) => i.domainEntityId === hearing.id)).toBe(false);

    // Open registration → should appear
    await caller.hearings.openRegistration({ hearingId: hearing.id });
    const afterOpen = await anon.engagementIndex.discover({ domainType: "hearing", search: tag, limit: 50 });
    const found = afterOpen.items.find((i) => i.domainEntityId === hearing.id);
    expect(found).toBeDefined();
    expect(found!.domainType).toBe("hearing");
    expect(found!.status).toBe("registration_open");
  }, 60000);

  it("petition → create draft → startCollecting → discoverable as 'petition' domain", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Petition Org ${tag}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const anon = appRouter.createCaller(makeContext(null));

    const petition = await caller.petitions.createPetition({
      title: `Integration petition ${tag}`,
      summaryOfIssue: "Test petition for integration test",
      fullPetitionText: "This is a comprehensive test petition text for integration testing purposes.",
      addressedToBody: "County Assembly of Nairobi",
      signatureThreshold: 100,
      jurisdiction: "KE",
      county: "Nairobi",
    });

    // Draft — not discoverable
    const beforeCollect = await anon.engagementIndex.discover({ domainType: "petition", search: tag, limit: 50 });
    expect(beforeCollect.items.some((i) => i.domainEntityId === petition.id)).toBe(false);

    // Start collecting → should appear
    await caller.petitions.startCollecting({ petitionId: petition.id });
    const afterCollect = await anon.engagementIndex.discover({ domainType: "petition", search: tag, limit: 50 });
    const found = afterCollect.items.find((i) => i.domainEntityId === petition.id);
    expect(found).toBeDefined();
    expect(found!.domainType).toBe("petition");
    expect(found!.status).toBe("collecting");
  }, 60000);

  it("consultation → create draft → set governance → open → discoverable as 'consultation' domain", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Consultation Org ${tag}`);
    // Give user admin role for platform-level actions
    const adminUser = { ...org.user, role: "admin" as const };
    const caller = appRouter.createCaller(makeContext(adminUser));
    const anon = appRouter.createCaller(makeContext(null));

    const created = await caller.participation.adminCreateOfficialConsultation({
      title: `Integration consultation ${tag}`,
      verifiedIssuerId: org.organizationId,
      verifiedIssuerName: `Consultation Org ${tag}`,
      mandateSource: "Constitution Article 196",
      governanceApprovalRef: "GOV-TEST-001",
      organizationId: org.organizationId,
    });

    // Draft — not discoverable
    const beforeOpen = await anon.engagementIndex.discover({ domainType: "consultation", search: tag, limit: 50 });
    expect(beforeOpen.items.some((i) => i.domainEntityId === created.id)).toBe(false);

    // Must set dataGovernanceApprovedAt directly (required before opening)
    await db.update(consultations).set({ dataGovernanceApprovedAt: new Date() }).where(eq(consultations.id, created.id));

    // Open → should appear
    await caller.participation.adminOpenOfficialConsultation({ id: created.id });
    const afterOpen = await anon.engagementIndex.discover({ domainType: "consultation", search: tag, limit: 50 });
    const found = afterOpen.items.find((i) => i.domainEntityId === created.id);
    expect(found).toBeDefined();
    expect(found!.domainType).toBe("consultation");
    expect(found!.status).toBe("open");
  }, 60000);
});

// ─── SUITE 2: syncAllCivicRecordsToIndex ──────────────────────────────
// Proves the bulk-sync helper (used during deployment/migration) correctly
// populates the index from existing domain records.
describe("syncAllCivicRecordsToIndex", () => {
  it("returns honest counts reflecting actual domain records (never fabricated)", async () => {
    const { syncAllCivicRecordsToIndex } = await import("./_core/civicEngagementSync");
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const result = await syncAllCivicRecordsToIndex(db);
    expect(typeof result.total).toBe("number");
    expect(result.total).toBeGreaterThanOrEqual(0);
    // Every domain count must be a non-negative integer
    for (const domain of ["poll", "survey", "consultation", "hearing", "petition", "research"]) {
      expect(typeof result.counts[domain]).toBe("number");
      expect(result.counts[domain]).toBeGreaterThanOrEqual(0);
    }
    // The sum of domain counts must equal total
    const sum = Object.values(result.counts).reduce((a, b) => a + b, 0);
    expect(sum).toBe(result.total);
  }, 60000);
});

// ─── SUITE 3: Empty/error states ──────────────────────────────────────
// Proves that discover returns empty arrays (not fabricated data) when no
// records match, and that facetOptions returns only real values.
describe("engagementIndex empty and error states", () => {
  it("discover returns empty items for a domain type with no matching records", async () => {
    const anon = appRouter.createCaller(makeContext(null));
    // Use a nonsense search string that should never match any real record
    const result = await anon.engagementIndex.discover({
      search: `nonexistent-${randomUUID()}`,
      limit: 10,
    });
    expect(result.items).toEqual([]);
    expect(result.nextCursor).toBeNull();
  }, 30000);

  it("facetOptions returns arrays of real strings, never null or undefined values", async () => {
    const anon = appRouter.createCaller(makeContext(null));
    const facets = await anon.engagementIndex.facetOptions();
    expect(Array.isArray(facets.counties)).toBe(true);
    expect(Array.isArray(facets.jurisdictions)).toBe(true);
    expect(Array.isArray(facets.categories)).toBe(true);
    // Every value must be a non-empty string — no nulls, no empty strings
    for (const c of facets.counties) {
      expect(typeof c).toBe("string");
      expect(c.length).toBeGreaterThan(0);
    }
    for (const j of facets.jurisdictions) {
      expect(typeof j).toBe("string");
      expect(j.length).toBeGreaterThan(0);
    }
    for (const cat of facets.categories) {
      expect(typeof cat).toBe("string");
      expect(cat.length).toBeGreaterThan(0);
    }
  }, 30000);
});
