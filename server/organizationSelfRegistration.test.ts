import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles, users, organizationMemberships, organizationSectorTaxonomy, organizations } from "../drizzle/schema";
import { eq, and, isNull } from "drizzle-orm";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// registerOrganization now writes a full canonical identity (organization_
// names/classifications/locations/contacts/verifications/sources, all FK'd
// to organizations.id with onDelete: cascade) rather than just a
// business_profiles row. Deleting only the business_profiles row (this
// suite's old cleanup) leaves the organizations row -- and its
// organization_names entry -- behind, which the real identity-resolution
// duplicate check (findLikelyExistingOrganization) then correctly finds on
// a later test reusing the same literal test name, producing a false
// CONFLICT that has nothing to do with whatever that later test is actually
// checking. Deleting the organizations row cascades to clean up everything
// this registration created, matching what a real deletion of a test
// fixture should do.
async function cleanupOrg(db: any, businessProfileId: number) {
  const [row] = await db.select({ organizationId: businessProfiles.organizationId }).from(businessProfiles).where(eq(businessProfiles.id, businessProfileId)).limit(1);
  if (row?.organizationId) {
    await db.delete(organizations).where(eq(organizations.id, row.organizationId));
  } else {
    await db.delete(businessProfiles).where(eq(businessProfiles.id, businessProfileId));
  }
}

// registerOrganization now creates an organization_memberships row
// (Deferred Work Audit remediation, Phase 3), which carries a real FK to
// users.id -- unlike the legacy claimedByUserId, this cannot point at a
// synthetic id with no backing row. Ensures one exists before any test
// context that will call registerOrganization.
async function ensureTestUser(id: number) {
  const db = await getDb();
  if (!db) return;
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1);
  if (!existing) {
    await db.insert(users).values({ id, openId: `self-reg-test-${id}`, name: "Self Registration Test User", role: "user" });
  }
}

function makeUserContext(userId: number, role: "citizen" | "admin" = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `self-reg-test-${userId}`, name: "Self Registration Test User" } as any,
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

const VALID_REGISTRATION = {
  name: "Test-only Self Registration Org",
  category: "Technology",
  contactPersonName: "Jane Doe",
  contactEmail: "jane@example.com",
  contactPhone: "+254712345678",
  area: "Westlands",
};

// Adapted auth/onboarding task: HAKI has no local password system (auth is
// entirely delegated to a real external OAuth provider — see
// server/_core/oauth.ts / sdk.ts) and previously had no user-facing path
// to register a genuinely NEW organization at all (every business_profiles
// row was seed data; submitClaimRequest only claims an EXISTING one). This
// suite proves the real, adapted implementation: real-auth-gated
// self-registration feeding the existing admin approval mechanism, with no
// second identity/credential system introduced.
describe("Organization self-registration — real auth required, no local credentials", () => {
  it("an unauthenticated caller cannot register an organization", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(caller.businesses.registerOrganization(VALID_REGISTRATION)).rejects.toThrow();
  });

  it("a real authenticated user can register a new organization, which starts inactive and unverified, owned by them", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 998_100_200;
    await ensureTestUser(ownerId);
    const caller = appRouter.createCaller(makeUserContext(ownerId));
    const result = await caller.businesses.registerOrganization(VALID_REGISTRATION);
    expect(result.success).toBe(true);

    try {
      const [row] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, result.id)).limit(1);
      expect(row).toBeDefined();
      expect(row!.claimedByUserId).toBe(ownerId);
      expect(row!.claimStatus).toBe("pending");
      expect(row!.verificationStatus).toBe("unverified");
      expect(row!.isActive).toBe(false);
      expect(row!.contactPersonName).toBe("Jane Doe");
      expect(row!.registrationNumber).toBeNull();
    } finally {
      await cleanupOrg(db, result.id);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts) on cold worker start

  it("a user who already manages an organization cannot register a second one", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 998_300_400;
    await ensureTestUser(ownerId);
    const caller = appRouter.createCaller(makeUserContext(ownerId));
    const first = await caller.businesses.registerOrganization(VALID_REGISTRATION);

    try {
      await expect(
        caller.businesses.registerOrganization({ ...VALID_REGISTRATION, name: "A Different Test-only Org" })
      ).rejects.toMatchObject({ code: "CONFLICT" });
    } finally {
      await cleanupOrg(db, first.id);
    }
  });

  it("rejects an invalid contact email rather than accepting it (server-side validation, never trusts the client)", async () => {
    await ensureTestUser(998_500_600);
    const caller = appRouter.createCaller(makeUserContext(998_500_600));
    await expect(
      caller.businesses.registerOrganization({ ...VALID_REGISTRATION, contactEmail: "not-an-email" })
    ).rejects.toThrow();
  });

  it("rejects a missing organization name", async () => {
    await ensureTestUser(998_700_800);
    const caller = appRouter.createCaller(makeUserContext(998_700_800));
    await expect(
      caller.businesses.registerOrganization({ ...VALID_REGISTRATION, name: "" })
    ).rejects.toThrow();
  });
});

describe("Organization self-registration — not publicly visible until approved", () => {
  it("a newly self-registered organization does not appear in public search, and becomes searchable only after admin approval", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 998_900_100;
    await ensureTestUser(ownerId);
    const caller = appRouter.createCaller(makeUserContext(ownerId));
    const uniqueName = `Test-only Findable Org ${Date.now()}`;
    const result = await caller.businesses.registerOrganization({ ...VALID_REGISTRATION, name: uniqueName });

    try {
      const publicCaller = appRouter.createCaller(makePublicContext());
      const before = await publicCaller.businesses.searchBusinesses({ query: uniqueName });
      expect(before.some((b: any) => b.id === result.id)).toBe(false);

      const adminCaller = appRouter.createCaller(makeUserContext(999_100_200, "admin"));
      await adminCaller.businesses.adminVerifyBusiness({ id: result.id });

      const after = await publicCaller.businesses.searchBusinesses({ query: uniqueName });
      expect(after.some((b: any) => b.id === result.id)).toBe(true);
    } finally {
      await cleanupOrg(db, result.id);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts) on cold worker start
});

describe("Organization self-registration — admin approval boundary", () => {
  it("a non-admin cannot approve or reject an organization registration", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 999_300_400;
    await ensureTestUser(ownerId);
    const caller = appRouter.createCaller(makeUserContext(ownerId));
    const result = await caller.businesses.registerOrganization(VALID_REGISTRATION);

    try {
      const nonAdminCaller = appRouter.createCaller(makeUserContext(999_500_600));
      await expect(nonAdminCaller.businesses.adminVerifyBusiness({ id: result.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(nonAdminCaller.businesses.adminRejectOrganization({ id: result.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await cleanupOrg(db, result.id);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts) on cold worker start

  it("an admin can reject a registration — the record is kept (not deleted) for audit, and stays inactive", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 999_700_800;
    await ensureTestUser(ownerId);
    const caller = appRouter.createCaller(makeUserContext(ownerId));
    const result = await caller.businesses.registerOrganization(VALID_REGISTRATION);

    try {
      const adminCaller = appRouter.createCaller(makeUserContext(999_900_100, "admin"));
      await adminCaller.businesses.adminRejectOrganization({ id: result.id });

      const [row] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, result.id)).limit(1);
      expect(row).toBeDefined();
      expect(row!.claimStatus).toBe("rejected");
      expect(row!.isActive).toBe(false);
    } finally {
      await cleanupOrg(db, result.id);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts) on cold worker start
});

// Organization Intelligence data-architecture fix: the registration form's
// Sector/Sub-category fields used to be free text, which is exactly how the
// existing 3,000+ organizations ended up fragmented (e.g. "Manufacturing"
// vs. "Manufacturing & Industry" as two different taxonomy nodes for the
// same real sector). A newly-registered organization must now resolve its
// real taxonomy node at creation time, not wait for a future manual
// backfill script run -- otherwise the fix made to the existing 3,000+
// organizations would just start drifting out of date again immediately.
describe("Organization self-registration — resolves the real taxonomy node at creation time", () => {
  it("a taxonomyNodeSlug matching a real, existing taxonomy node resolves sectorCategoryId/sectorSubcategoryId/sectorTaxonomyId and organization_classifications immediately", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    // organization_sector_taxonomy is populated in production by real
    // seed/backfill work (not fabricated in this test's own database), so a
    // freshly seeded dev/test database has none yet -- seed a real
    // test-only sector/sub-sector pair here rather than assuming
    // production's taxonomy content is present in whatever database this
    // test runs against.
    const marker = Date.now();
    const catSlug = `test-only-finance-${marker}`;
    const subSlug = `${catSlug}__sacco`;
    const [financeNode] = await db.insert(organizationSectorTaxonomy)
      .values({ slug: catSlug, parentSlug: null, label: `Test-only Finance ${marker}`, isCurated: true } as any)
      .returning({ id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug });
    const [saccoNode] = await db.insert(organizationSectorTaxonomy)
      .values({ slug: subSlug, parentSlug: catSlug, label: "SACCO", isCurated: false } as any)
      .returning({ id: organizationSectorTaxonomy.id });

    const ownerId = 997_100_200;
    await ensureTestUser(ownerId);
    const caller = appRouter.createCaller(makeUserContext(ownerId));
    const result = await caller.businesses.registerOrganization({
      ...VALID_REGISTRATION,
      name: "Test-only New SACCO",
      taxonomyNodeSlug: subSlug,
    });

    try {
      const [row] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, result.id)).limit(1);
      expect(row).toBeDefined();
      expect(row!.sectorCategoryId).toBe(financeNode!.id);
      expect(row!.sectorSubcategoryId).toBe(saccoNode!.id);
      expect(row!.sectorTaxonomyId).toBe(saccoNode!.id);
      expect(result.summary.classificationPath).toEqual([`Test-only Finance ${marker}`, "SACCO"]);
    } finally {
      await cleanupOrg(db, result.id);
      await db.delete(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.id, saccoNode!.id));
      await db.delete(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.id, financeNode!.id));
    }
  });

  it("no taxonomyNodeSlug stays honestly unresolved rather than being force-matched", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 997_300_400;
    await ensureTestUser(ownerId);
    const caller = appRouter.createCaller(makeUserContext(ownerId));
    const result = await caller.businesses.registerOrganization({
      ...VALID_REGISTRATION,
      name: "Test-only Unclassified Org",
    });

    try {
      const [row] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, result.id)).limit(1);
      expect(row).toBeDefined();
      expect(row!.sectorCategoryId).toBeNull();
      expect(row!.sectorSubcategoryId).toBeNull();
      expect(row!.sectorTaxonomyId).toBeNull();
    } finally {
      await cleanupOrg(db, result.id);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts) on cold worker start

  it("the registration form sources its classification from the real, cascading canonical taxonomy, not a hardcoded list", () => {
    const source = projectFile("client", "src", "pages", "RegisterOrganization.tsx");
    expect(source).toContain("TaxonomyCascadeSelect");
    expect(source).not.toContain('from "@/lib/ecosystemIntelligence"');
  });

  it("institutionType is captured as its own field, distinct from the taxonomy classification, and resolves independently of it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const marker = Date.now();
    const ownerId = 997_500_600;
    await ensureTestUser(ownerId);
    const caller = appRouter.createCaller(makeUserContext(ownerId));
    const result = await caller.businesses.registerOrganization({
      ...VALID_REGISTRATION,
      name: `Test-only Ministry Org ${marker}`,
      taxonomyNodeSlug: "government-national-ministries",
      institutionType: "Ministry",
    });

    try {
      const [row] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, result.id)).limit(1);
      expect(row).toBeDefined();
      expect(row!.institutionType).toBe("Ministry");
      expect(row!.subcategory).toBe("National Ministries & State Departments");
      // The two dimensions must never be silently concatenated back into one
      // string -- the exact bug this whole fix corrects.
      expect(row!.subcategory).not.toContain("Ministry");
    } finally {
      await cleanupOrg(db, result.id);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts) on cold worker start

  it("searchBusinesses filters correctly by institutionType, independently of subcategory, and returns only genuinely matching organizations", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const marker = Date.now();
    const ownerA = 997_700_800;
    const ownerB = 997_900_000;
    await ensureTestUser(ownerA);
    await ensureTestUser(ownerB);

    const callerA = appRouter.createCaller(makeUserContext(ownerA));
    const callerB = appRouter.createCaller(makeUserContext(ownerB));
    const orgA = await callerA.businesses.registerOrganization({
      ...VALID_REGISTRATION, name: `Test-only Ministry A ${marker}`,
      taxonomyNodeSlug: "government-national-ministries", institutionType: "Ministry",
    });
    const orgB = await callerB.businesses.registerOrganization({
      ...VALID_REGISTRATION, name: `Test-only Regulator B ${marker}`,
      taxonomyNodeSlug: "government-national-ministries", institutionType: "Regulatory Authority",
    });

    try {
      const adminCaller = appRouter.createCaller(makeUserContext(999_100_300, "admin"));
      await adminCaller.businesses.adminVerifyBusiness({ id: orgA.id });
      await adminCaller.businesses.adminVerifyBusiness({ id: orgB.id });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const ministryResults = await publicCaller.businesses.searchBusinesses({
        category: "Government & Public Administration", institutionType: "Ministry", query: `Test-only`,
      });
      const names = ministryResults.map((r: any) => r.name);
      expect(names).toContain(`Test-only Ministry A ${marker}`);
      expect(names).not.toContain(`Test-only Regulator B ${marker}`);
    } finally {
      await cleanupOrg(db, orgA.id);
      await cleanupOrg(db, orgB.id);
    }
  });
});

describe("Organization self-registration — UI wiring, no local password system introduced", () => {
  it("the registration page requires the real authenticated session before rendering the form", () => {
    const source = projectFile("client", "src", "pages", "RegisterOrganization.tsx");
    expect(source).toContain("useAuth()");
    expect(source).toContain("getLoginUrl(");
    expect(source).not.toMatch(/type=["']password["']/);
  });

  it("the registration form is reachable from the account menu, distinct from the existing claim flow", () => {
    const source = projectFile("client", "src", "components", "AccountIdentityMenu.tsx");
    expect(source).toContain('href="/organizations/register"');
    expect(source).toContain("Register a new organization");
    expect(source).toContain("Claim an existing organization listing");
  });

  it("the admin dashboard surfaces new self-registered submissions with a real approve/reject action", () => {
    const source = projectFile("client", "src", "pages", "AdminBusinesses.tsx");
    expect(source).toContain("trpc.businesses.adminRejectOrganization.useMutation");
    expect(source).toContain("New submission");
  });

  it("no password hashing library or bcrypt/argon2 usage was introduced anywhere in this work", () => {
    const source = projectFile("server", "routers", "businesses.ts");
    expect(source).not.toMatch(/bcrypt|argon2|scrypt/i);
  });

  it("the migration is additive only", () => {
    const source = projectFile("drizzle", "migrations", "0030_business_profiles_self_registration.sql");
    expect(source).toContain('ADD COLUMN IF NOT EXISTS "registrationNumber"');
    expect(source).toContain('ADD COLUMN IF NOT EXISTS "contactPersonName"');
    expect(source).toContain('ADD COLUMN IF NOT EXISTS "isActive"');
    expect(source).not.toMatch(/DROP|ALTER COLUMN|RENAME/i);
  });
});
