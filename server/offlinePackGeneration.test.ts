import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { ckmOfflinePacks, ckmWorkflows, ckmOrganisations, emergencyContacts } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Real bug found live in production: offline.generatePack checked
// pack.includedWorkflowIds.includes("organisation" | "workflow" | "law" | ...)
// -- but includedWorkflowIds is a list of real numeric workflow IDs
// (confirmed live: [1,2,3,4,5,6,7,8], matching real ckm_workflows rows),
// never the literal type-name strings being checked for. That condition
// could never be true, so every one of the 5 real production pack rows
// silently generated an empty bundle (totalEntities: 0) regardless of
// content, while the frontend's "Download" button showed a fake 1.5s
// delay and a false "Pack downloaded for offline use" success toast over
// nothing. Fixed to resolve the real ID/slug lists the schema and its
// metadata actually carry.
describe("offline.generatePack resolves real content, not the broken string-vs-number check", () => {
  it("resolves workflows by real numeric ID, organisations by real metadata slug, and emergency contacts by real ID", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const marker = Date.now();

    const [workflow] = await db.insert(ckmWorkflows).values({
      slug: `test-only-offline-workflow-${marker}`, title: "Test-only Offline Workflow",
      situation: "Test-only situation", purpose: "Test-only purpose",
      jurisdictionCode: "KE", isActive: true, offlineAvailable: true,
    } as any).returning();
    const [org] = await db.insert(ckmOrganisations).values({
      slug: `test-only-offline-org-${marker}`, name: "Test-only Offline Org",
    } as any).returning();
    const [contact] = await db.insert(emergencyContacts).values({
      name: `Test-only Offline Contact ${marker}`, category: "medical", phone: "999",
    } as any).returning();
    const [pack] = await db.insert(ckmOfflinePacks).values({
      version: `test-only-${marker}`,
      jurisdictionCode: "KE",
      sizeKb: 100,
      includedWorkflowIds: [workflow.id],
      includedEmergencyIds: [contact.id],
      includedContactIds: [],
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      isActive: true,
      metadata: { label: "Test-only Pack", packSlug: `test-only-pack-${marker}`, organisations: [org.slug] },
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicContext());
      const result = await caller.offline.generatePack({ packSlug: pack.version, jurisdictionCode: "KE" });

      expect(result.totalEntities).toBe(3);
      expect((result.bundle.workflows as any[]).map((w) => w.id)).toContain(workflow.id);
      expect((result.bundle.organisations as any[]).map((o) => o.id)).toContain(org.id);
      expect((result.bundle.emergencyContacts as any[]).map((c) => c.id)).toContain(contact.id);
    } finally {
      await db.delete(ckmOfflinePacks).where(eq(ckmOfflinePacks.id, pack.id));
      await db.delete(ckmWorkflows).where(eq(ckmWorkflows.id, workflow.id));
      await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, org.id));
      await db.delete(emergencyContacts).where(eq(emergencyContacts.id, contact.id));
    }
  });

  it("returns an honest zero-entity bundle (not an error) for a pack with no real ID references", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const marker = Date.now();
    const [pack] = await db.insert(ckmOfflinePacks).values({
      version: `test-only-empty-${marker}`,
      jurisdictionCode: "KE",
      sizeKb: 0,
      includedWorkflowIds: [],
      includedEmergencyIds: [],
      includedContactIds: [],
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      isActive: true,
      metadata: {},
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicContext());
      const result = await caller.offline.generatePack({ packSlug: pack.version, jurisdictionCode: "KE" });
      expect(result.totalEntities).toBe(0);
    } finally {
      await db.delete(ckmOfflinePacks).where(eq(ckmOfflinePacks.id, pack.id));
    }
  });
});
