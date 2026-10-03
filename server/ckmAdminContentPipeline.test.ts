/**
 * Regression coverage for the CKM admin content pipeline added during the
 * Life Services entity-by-entity effort (2026-10). Before this pipeline
 * existed, every new service required a one-off script writing directly to
 * ckm_workflows/ckm_workflow_steps/ckm_services -- and the real production
 * data already had two "verified" services with zero workflow steps behind
 * them (ke-svc-kra-pin-registration, ke-svc-tax-compliance-cert), found and
 * fixed in this same effort. These tests lock in the two structural
 * guarantees that make that bug class impossible to reintroduce through
 * this pipeline going forward: a service can't be created with zero steps,
 * and newly created content never claims verification on its own say-so.
 */
import { describe, expect, it, afterEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { ckmWorkflows, ckmWorkflowSteps, ckmServices } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeAdminContext(): TrpcContext {
  return {
    user: { id: 900_200_001, role: "admin", openId: "ckm-admin-pipeline-test", name: "CKM Pipeline Test Admin" } as any,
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

const TEST_SLUG = `ckm-pipeline-test-${Date.now()}`;

describe("ckm admin content pipeline", () => {
  afterEach(async () => {
    const db = await getDb();
    if (!db) return;
    await db.delete(ckmServices).where(eq(ckmServices.slug, `ke-svc-${TEST_SLUG}`));
    const [wf] = await db.select({ id: ckmWorkflows.id }).from(ckmWorkflows).where(eq(ckmWorkflows.slug, `wf-${TEST_SLUG}`));
    if (wf) {
      await db.delete(ckmWorkflowSteps).where(eq(ckmWorkflowSteps.workflowId, wf.id));
      await db.delete(ckmWorkflows).where(eq(ckmWorkflows.id, wf.id));
    }
  });

  it("rejects a service created with zero workflow steps -- the exact bug class found in production", async () => {
    const caller = appRouter.createCaller(makeAdminContext());
    await expect(
      caller.ckm.createServiceWithWorkflow({
        service: { slug: `ke-svc-${TEST_SLUG}`, name: "Pipeline Test Service" },
        workflow: { slug: `wf-${TEST_SLUG}`, title: "Pipeline Test", situation: "test", purpose: "test" },
        steps: [],
      } as any)
    ).rejects.toThrow();
  });

  it("never marks newly created content verified by default, even when the caller omits verificationStatus", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const caller = appRouter.createCaller(makeAdminContext());

    const result = await caller.ckm.createServiceWithWorkflow({
      service: { slug: `ke-svc-${TEST_SLUG}`, name: "Pipeline Test Service" },
      workflow: { slug: `wf-${TEST_SLUG}`, title: "Pipeline Test", situation: "test", purpose: "test" },
      steps: [{ title: "Step one", description: "Do the thing", stepOrder: 1 }],
    });

    expect(result.service.verificationStatus).toBe("unverified");

    const steps = await db.select().from(ckmWorkflowSteps).where(eq(ckmWorkflowSteps.workflowId, result.workflowId));
    expect(steps.length).toBe(1);
  });

  it("blocks a non-admin caller from writing to the content pipeline", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(
      caller.ckm.createServiceWithWorkflow({
        service: { slug: `ke-svc-${TEST_SLUG}`, name: "Pipeline Test Service" },
        workflow: { slug: `wf-${TEST_SLUG}`, title: "Pipeline Test", situation: "test", purpose: "test" },
        steps: [{ title: "Step one", description: "Do the thing", stepOrder: 1 }],
      })
    ).rejects.toThrow();
  });
});
