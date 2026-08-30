import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// registerOrganization creates an organization_memberships row with a real
// FK to users.id -- a synthetic id with no backing row fails that insert,
// same pattern already established in organizationSelfRegistration.test.ts.
async function ensureTestUser(id: number) {
  const db = await getDb();
  if (!db) return;
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1);
  if (!existing) {
    await db.insert(users).values({ id, openId: `dedup-test-${id}`, name: "Dedup Test User", role: "user" });
  }
}

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `dedup-test-${userId}`, name: "Dedup Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

const baseInput = {
  category: "Business",
  contactPersonName: "Test Contact",
  contactEmail: "dedup-test@example.com",
  contactPhone: "0712345678",
  area: "Nairobi",
};

describe("Organization dedup guard (registerOrganization)", () => {
  it("rejects registering a name matching an existing seeded organization", async () => {
    await ensureTestUser(900_100_001);
    const caller = appRouter.createCaller(makeUserContext(900_100_001));
    await expect(
      caller.businesses.registerOrganization({
        ...baseInput,
        name: "Kenya Revenue Authority",
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("allows registering a genuinely unique organization name", async () => {
    await ensureTestUser(900_100_002);
    const uniqueName = `Dedup Test Org ${Date.now()}`;
    const caller = appRouter.createCaller(makeUserContext(900_100_002));
    const result = await caller.businesses.registerOrganization({
      ...baseInput,
      name: uniqueName,
    });
    expect(result.success).toBe(true);
    expect(typeof result.id).toBe("number");
  });
});

describe("/pulse regression: participation.listOpenPulses", () => {
  it("resolves without throwing (consultations.isDemo column present)", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
    });
    const pulses = await caller.participation.listOpenPulses();
    expect(Array.isArray(pulses)).toBe(true);
  });
});
