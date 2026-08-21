import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { requireOrgAccess } from "./_core/orgAccess";
import { organizations, organizationJurisdictionalPresences, organizationMemberships, jurisdictions, users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

// Foundational Remediation reconciliation, Section 13/17 — real, direct
// tests of the shared requireOrgAccess primitive (not wired into any
// procedure yet; see server/_core/orgAccess.ts's own header comment for
// why). Creates its own isolated test fixtures rather than relying on
// seeded data, since organization_memberships is empty by design.
describe("organization membership authorization primitive", () => {
  async function makeFixture() {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [orgA] = await db.insert(organizations).values({ canonicalName: "Org A Membership Test", orgType: "business" }).returning();
    const [orgB] = await db.insert(organizations).values({ canonicalName: "Org B Membership Test", orgType: "business" }).returning();

    const [jurisdiction] = await db.select().from(jurisdictions).limit(1);

    const [presence1] = await db.insert(organizationJurisdictionalPresences).values({
      organizationId: orgA!.id,
      jurisdictionId: jurisdiction!.id,
      presenceType: "headquarters",
    }).returning();
    const [presence2] = await db.insert(organizationJurisdictionalPresences).values({
      organizationId: orgA!.id,
      jurisdictionId: jurisdiction!.id,
      presenceType: "branch",
      isPrimary: false,
    }).returning();

    const [testUser] = await db.insert(users).values({ openId: `org-access-test-${Date.now()}`, name: "Org Access Test User", role: "citizen" }).returning();

    return { db, orgA: orgA!, orgB: orgB!, presence1: presence1!, presence2: presence2!, user: testUser! };
  }

  it("grants access to an active, sufficiently-privileged organization-scoped member", async () => {
    const { db, orgA, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "editor", status: "active", scopeType: "organization",
    });

    const result = await requireOrgAccess(db, user.id, orgA.id, "contributor");
    expect(result.role).toBe("editor");
    expect(result.scopeType).toBe("organization");
  });

  it("denies a user with no membership at all (Org A user cannot access Org B)", async () => {
    const { db, orgA, orgB, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "owner", status: "active", scopeType: "organization",
    });

    await expect(requireOrgAccess(db, user.id, orgB.id, "viewer")).rejects.toThrow(TRPCError);
  });

  it("denies a revoked member", async () => {
    const { db, orgA, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "owner", status: "revoked", scopeType: "organization",
    });

    await expect(requireOrgAccess(db, user.id, orgA.id, "viewer")).rejects.toThrow(TRPCError);
  });

  it("denies a pending (not-yet-active) member", async () => {
    const { db, orgA, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "owner", status: "pending", scopeType: "organization",
    });

    await expect(requireOrgAccess(db, user.id, orgA.id, "viewer")).rejects.toThrow(TRPCError);
  });

  it("denies a presence-scoped member from accessing a different presence", async () => {
    const { db, orgA, presence1, presence2, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "editor", status: "active",
      scopeType: "presence", scopePresenceId: presence1.id,
    });

    await expect(requireOrgAccess(db, user.id, orgA.id, "viewer", presence2.id)).rejects.toThrow(TRPCError);
    // But the correct presence succeeds.
    const ok = await requireOrgAccess(db, user.id, orgA.id, "viewer", presence1.id);
    expect(ok.scopeType).toBe("presence");
  });

  it("lets an organization-scoped member access any child presence (inherits down)", async () => {
    const { db, orgA, presence1, presence2, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "admin", status: "active", scopeType: "organization",
    });

    const r1 = await requireOrgAccess(db, user.id, orgA.id, "viewer", presence1.id);
    const r2 = await requireOrgAccess(db, user.id, orgA.id, "viewer", presence2.id);
    expect(r1.scopeType).toBe("organization");
    expect(r2.scopeType).toBe("organization");
  });

  it("denies a presence-scoped member from acting org-wide (does not inherit up)", async () => {
    const { db, orgA, presence1, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "owner", status: "active",
      scopeType: "presence", scopePresenceId: presence1.id,
    });

    // No presenceId supplied -> cannot satisfy a presence-scoped membership.
    await expect(requireOrgAccess(db, user.id, orgA.id, "viewer")).rejects.toThrow(TRPCError);
  });

  it("enforces role rank (a viewer cannot perform an editor-level action)", async () => {
    const { db, orgA, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "viewer", status: "active", scopeType: "organization",
    });

    await expect(requireOrgAccess(db, user.id, orgA.id, "editor")).rejects.toThrow(TRPCError);
    const ok = await requireOrgAccess(db, user.id, orgA.id, "viewer");
    expect(ok.role).toBe("viewer");
  });

  it("distinguishes delegated from editor as peers, both below admin", async () => {
    const { db, orgA, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "delegated", status: "active", scopeType: "organization",
    });

    const ok = await requireOrgAccess(db, user.id, orgA.id, "editor");
    expect(ok.role).toBe("delegated");
    await expect(requireOrgAccess(db, user.id, orgA.id, "admin")).rejects.toThrow(TRPCError);
  });

  it("enforces the unique (organizationId, userId) membership constraint", async () => {
    const { db, orgA, user } = await makeFixture();
    await db.insert(organizationMemberships).values({
      organizationId: orgA.id, userId: user.id, role: "viewer", status: "active", scopeType: "organization",
    });

    await expect(
      db.insert(organizationMemberships).values({
        organizationId: orgA.id, userId: user.id, role: "owner", status: "active", scopeType: "organization",
      }),
    ).rejects.toThrow();
  });
});
