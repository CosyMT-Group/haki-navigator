import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `auth-gateway-test-${userId}`, name: "Auth Gateway Test User" } as any,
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

// Real Organization Authentication & OIC Access — this phase does not add a
// second identity system. It verifies HAKI's one real OAuth path
// (getLoginUrl -> /api/oauth/callback -> signed session cookie -> ctx.user)
// already terminates correctly at the OIC boundary, and closes the one real
// gap the audit found: the global account menu had no entry point into OIC
// at all. These tests map directly to the phase's Section 16 security
// acceptance checklist.
describe("Organization authentication gateway — no client-trusted identifiers", () => {
  it("getMyOicAuthorization accepts zero input — there is no organizationId/businessProfileId/userId field for a client to supply", async () => {
    const source = projectFile("server", "routers", "businesses.ts");
    // Widened since organizationSlug (an optional investigative-view param,
    // itself re-validated server-side via resolveOicViewTarget -- see
    // oicPhase3ServicesOperations.test.ts) was added between
    // protectedProcedure and .query -- the meaningful property (no
    // client-trusted organizationId/businessProfileId/userId field) still
    // holds; a slug is not an id and is never trusted directly.
    expect(source).toContain("getMyOicAuthorization: protectedProcedure");
    expect(source).not.toMatch(/getMyOicAuthorization:[\s\S]{0,300}z\.object\(\{[^}]*(organizationId|businessProfileId|userId)\s*:/);
  });

  it("getMyOrganizationOperations (OIC Phase 3) likewise accepts zero input", async () => {
    const source = projectFile("server", "routers", "ops.ts");
    expect(source).toContain("getMyOrganizationOperations: protectedProcedure");
    expect(source).not.toMatch(/getMyOrganizationOperations:[\s\S]{0,300}z\.object\(\{[^}]*(organizationId|businessProfileId|userId)\s*:/);
  });

  it("an unauthenticated caller is denied OIC authorization outright (Security Acceptance Test 1)", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(caller.businesses.getMyOicAuthorization()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("an authenticated user with no organization is denied, not defaulted to any organization (Security Acceptance Test 2)", async () => {
    const caller = appRouter.createCaller(makeUserContext(900_100_200));
    const result = await caller.businesses.getMyOicAuthorization();
    expect(result.authorized).toBe(false);
    expect(result.organizationId).toBeNull();
  }, 60000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("organization A cannot reach organization B's OIC authorization by any means available to it (Security Acceptance Test 4) — there is no id parameter to manipulate", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerA = 900_300_400;
    const ownerB = 900_500_600;
    const orgAOrgId = await createTestOrganization(db, "Auth Gateway Test Org A");
    const orgBOrgId = await createTestOrganization(db, "Auth Gateway Test Org B");
    const [orgA] = await db.insert(businessProfiles).values({
      organizationId: orgAOrgId,
      name: "Auth Gateway Test Org A", slug: `auth-gw-a-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerA, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [orgB] = await db.insert(businessProfiles).values({
      organizationId: orgBOrgId,
      name: "Auth Gateway Test Org B", slug: `auth-gw-b-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerB, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      // Organization A's authenticated session always resolves to A, never B —
      // there is no client input at all through which "try B instead" could
      // even be expressed.
      const callerA = appRouter.createCaller(makeUserContext(ownerA));
      const resultA = await callerA.businesses.getMyOicAuthorization();
      expect(resultA.organizationId).toBe(orgA.id);
      expect(resultA.organizationId).not.toBe(orgB.id);

      const opsA = await callerA.ops.getMyOrganizationOperations();
      expect(opsA!.organization.id).toBe(orgA.id);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orgA.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orgB.id));
      await deleteTestOrganization(db, orgAOrgId);
      await deleteTestOrganization(db, orgBOrgId);
    }
  });
});

describe("Organization authentication gateway — ownership establishment", () => {
  it("claimedByUserId is set only via the admin-gated adminApproveClaim path, never by submitClaimRequest itself", () => {
    const source = projectFile("server", "routers", "businesses.ts");
    // submitClaimRequest (authenticated, but self-service/non-admin) must
    // never itself set claimedByUserId on business_profiles — it only ever
    // creates a pending business_claims row. Scoped tightly to this one
    // procedure's own body (it ends where the next top-level procedure,
    // registerOrganization, begins) so this doesn't accidentally sweep in
    // later procedures that legitimately *write* claimedByUserId for a
    // different reason: registerOrganization sets claimedByUserId on a row
    // the caller is creating themselves, which is not the "claim an
    // existing, possibly-someone-else's row" risk this test guards against.
    const submitStart = source.indexOf("submitClaimRequest: protectedProcedure");
    const nextProcedureStart = source.indexOf("registerOrganization: protectedProcedure");
    expect(submitStart).toBeGreaterThan(-1);
    expect(nextProcedureStart).toBeGreaterThan(submitStart);
    const submitBody = source.slice(submitStart, nextProcedureStart);
    // It does update business_profiles.claimStatus to "pending" (a request
    // marker, not a grant) — the one thing it must never touch is ownership.
    expect(submitBody).not.toContain("claimedByUserId");

    const approveStart = source.indexOf("adminApproveClaim: adminProcedure");
    const approveNextStart = source.indexOf("adminVerifyBusiness: adminProcedure");
    expect(approveStart).toBeGreaterThan(-1);
    expect(approveNextStart).toBeGreaterThan(approveStart);
    const approveBody = source.slice(approveStart, approveNextStart);
    expect(approveBody).toContain("claimedByUserId: claim.userId");
  });
});

describe("Organization authentication gateway — account menu wiring", () => {
  it("the global account menu (AccountIdentityMenu) uses the canonical getMyOicAuthorization boundary to decide OIC visibility, not a duplicated inference", () => {
    const source = projectFile("client", "src", "components", "AccountIdentityMenu.tsx");
    expect(source).toContain("trpc.businesses.getMyOicAuthorization.useQuery");
    expect(source).toContain("oicAuthorization.data?.authorized");
    expect(source).toContain('href="/business/intelligence"');
  });

  it("unauthenticated users see a real sign-in trigger (getLoginUrl), never a client-side auth shortcut", () => {
    const source = projectFile("client", "src", "components", "AccountIdentityMenu.tsx");
    expect(source).toContain("getLoginUrl()");
    expect(source).not.toMatch(/dev.?login/i);
    expect(source).not.toMatch(/mockUser|fakeUser|testUser\s*=/i);
  });

  it("signed-in users with no organization see a real, honest path to represent an organization, not a fabricated one", () => {
    const source = projectFile("client", "src", "components", "AccountIdentityMenu.tsx");
    expect(source).toContain("Represent an organization on HAKI");
    expect(source).toContain('href="/directory"');
  });

  it("logout is wired to the real server-side session-clearing mutation (auth.logout), which is independently proven to clear the httpOnly session cookie", () => {
    const authHookSource = projectFile("client", "src", "_core", "hooks", "useAuth.ts");
    expect(authHookSource).toContain("trpc.auth.logout.useMutation()");
    const logoutTestSource = projectFile("server", "auth.logout.test.ts");
    expect(logoutTestSource).toContain("httpOnly: true");
    expect(logoutTestSource).toContain("secure: true");
  });
});

describe("Organization authentication gateway — no fabricated auth mechanisms exist in the codebase", () => {
  it("no dev-login, hardcoded user id, fake JWT, bypass cookie, or OWNER_OPEN_ID auth shortcut exists anywhere server-side", () => {
    const contextSource = projectFile("server", "_core", "context.ts");
    const trpcSource = projectFile("server", "_core", "trpc.ts");
    const sdkSource = projectFile("server", "_core", "sdk.ts");

    // ctx.user is derived exclusively from sdk.authenticateRequest — no
    // fallback branch that fabricates a user from an env var or header.
    expect(contextSource).toContain("await sdk.authenticateRequest(opts.req)");
    expect(contextSource).not.toMatch(/ownerOpenId/i);
    expect(trpcSource).not.toMatch(/ownerOpenId/i);

    // sdk.authenticateRequest only trusts a cryptographically verified
    // session (cookie or bearer token carrying the same signed JWT) — never
    // a raw client-supplied user/org id.
    expect(sdkSource).toContain("this.verifySession(sessionToken)");
    expect(sdkSource).not.toMatch(/req\.(query|body|headers)\[.?(userId|user_id|openId)/i);
  });
});
