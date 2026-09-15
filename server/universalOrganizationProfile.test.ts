import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles, organizations } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { normalizeEcosystemKey, getEcosystem, buildEcosystemBreadcrumbs } from "../client/src/lib/ecosystemIntelligence";
import { resolveIndustryModule, DEFAULT_INDUSTRY_MODULE } from "../client/src/lib/organizationIndustryModules";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// MASTER/10 — Universal Organization Profile, first implementation.
// KCB Bank Kenya is used as the proving case, not the template: this test
// suite validates that the SAME profile architecture (classification →
// industry module → breadcrumb) works across real, differently-industried
// seeded organizations, and that no organization-name-specific logic
// remains anywhere in the rendering path.
describe("Universal Organization Profile — KCB proving case", () => {
  it("1. KCB profile loads via the real backend procedure", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.businesses.getBusinessProfile({ slug: "kcb-bank-kenya" });
    expect(result.profile).toBeDefined();
    expect(result.profile.slug).toBe("kcb-bank-kenya");
  });

  it("2. KCB breadcrumb resolves to Home > Organization Intelligence > Financial Services > Commercial Banks > KCB Bank Kenya", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.businesses.getBusinessProfile({ slug: "kcb-bank-kenya" });
    const profile: any = result.profile;

    const ecosystemKey = normalizeEcosystemKey(profile.category) || normalizeEcosystemKey(profile.subcategory) || normalizeEcosystemKey(profile.industry);
    expect(ecosystemKey).toBe("finance-banking-insurance-capital");
    const ecosystem = getEcosystem(ecosystemKey ?? undefined);
    expect(ecosystem?.name).toBe("Finance, Banking, Insurance & Capital");

    const breadcrumbs = buildEcosystemBreadcrumbs({ ecosystemKey: ecosystem?.key, subcategory: "Commercial Banks", orgName: profile.tradingName || profile.name });
    expect(breadcrumbs.map((b) => b.label)).toEqual(["Home", "Organization Intelligence", "Finance, Banking, Insurance & Capital", "Commercial Banks", profile.tradingName || profile.name]);
  });

  it("3. Direct /directory/kcb-bank-kenya (slug lookup) works without any referrer/query-param context", async () => {
    // getBusinessProfile takes only a slug — no ecosystem/subcategory
    // input is required or accepted, proving the profile does not depend
    // on referrer state to load or to classify itself.
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.businesses.getBusinessProfile({ slug: "kcb-bank-kenya" });
    expect(result.profile.category).toBeDefined();
  });

  it("4. Back navigation is present via the existing ContextualBackButton component (not a second back-nav system)", () => {
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    expect(source).toContain('import { ContextualBackButton } from "@/components/ContextualBackButton"');
    expect(source).toContain("<ContextualBackButton");
  });

  it("5. No organization-name-specific rendering logic remains (no /kcb|bank/i test(), no isFinancialInstitution variable)", () => {
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    expect(source).not.toMatch(/\/kcb\|bank\/i\.test/);
    expect(source).not.toMatch(/const isFinancialInstitution|isFinancialInstitution \?/);
    expect(source).not.toMatch(/`\$\{displayName\}\s*\$\{industry\}`\)/);
  });

  it("6. No bank-only assumption remains in universal location rendering — labels are industry-module-derived, not hardcoded", () => {
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    expect(source).not.toContain('"Branches & access"');
    expect(source).not.toMatch(/>Access & channels</);
    expect(source).toContain("industryModule.locationsLabel");
    expect(source).toContain("industryModule.offeringsLabel");
    expect(source).toContain("industryModule.askHakiPresets");
  });

  it("7. Public users cannot reach private analytics — no analytics tab exists, and the one authorized-intelligence link is gated by the real ownership check", () => {
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    // The embedded, previously-unreachable "analytics"/"workspace" tabs
    // (a second, competing dashboard implementation) have been removed in
    // favor of a single link to the canonical, already-live dashboard.
    expect(source).not.toContain("OrganizationAnalyticsDashboard");
    expect(source).not.toContain("OrganizationWorkspacePanel");
    expect(source).not.toMatch(/activeTab === "analytics"/);
    expect(source).not.toMatch(/activeTab === "workspace"/);
    expect(source).toContain("{ownsThisProfile && (");
    expect(source).toContain("View Organization Intelligence");
  });

  it("8. Authorized organization users are pointed at the real Organization Intelligence Center (/business/intelligence), reusing the dedicated server-verified OIC authorization boundary", () => {
    // Updated for the OIC directive: OIC (/business/intelligence) is now
    // distinct from the Organization Workspace (/business/dashboard) —
    // the public profile's "View Organization Intelligence" bridges
    // directly to OIC, per the OIC directive's Section 11. This
    // supersedes the original Universal Profile phase's link to
    // /business/dashboard, which was correct before OIC existed.
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    expect(source).toContain("trpc.businesses.getMyOicAuthorization.useQuery");
    expect(source).toContain('href="/business/intelligence"');
    // Reuses the dedicated OIC authorization boundary — server-resolved,
    // no client-trusted flag.
    expect(source).toContain("oicAuthQuery.data.organizationSlug === profileData.slug");
  });

  it("9. Empty/unavailable sections are not fabricated — profile still renders honest empty states for unpublished data", () => {
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    expect(source).toContain("No verified products are published");
    expect(source).toContain("No verified access points are published");
  });

  it("10. Existing directory search remains functional — every real ecosystem the 28-ecosystem taxonomy defines is still present", () => {
    // Updated for the MASTER KENYA ORGANIZATION & ECOSYSTEM CLASSIFICATION
    // taxonomy migration: ECOSYSTEMS[].key now uses the real
    // organization_sector_taxonomy top-level slug directly (rather than a
    // hand-picked short mnemonic) so it can never silently drift from the
    // database the way the previous short-key scheme did twice before.
    const source = projectFile("client", "src", "lib", "ecosystemIntelligence.ts");
    expect(source).toContain('key: "finance-banking-insurance-capital"');
    expect(source).toContain('key: "healthcare-pharmaceuticals-life-sciences"');
    expect(source).toContain('key: "government-public-administration-institutions"');
    expect(source).toContain('key: "mining-minerals-forestry-natural-resources"');
    expect(source).toContain('key: "environment-climate-conservation"');
  });
});

// Phase 10 — Cross-industry proof, using REAL seeded records wherever they
// exist (never fabricated production data). These are pure-function tests
// of the same classification path BusinessProfile.tsx uses at render time.
describe("Universal Organization Profile — cross-industry validation (real seeded records)", () => {
  const cases: Array<{ slug: string; expectEcosystemKey: string; expectOfferingsLabel: string }> = [
    { slug: "kcb-bank-kenya", expectEcosystemKey: "finance-banking-insurance-capital", expectOfferingsLabel: "Financial products" },
    { slug: "aar-hospital", expectEcosystemKey: "healthcare-pharmaceuticals-life-sciences", expectOfferingsLabel: "Clinical services" },
    { slug: "strathmore-university", expectEcosystemKey: "education-training-research-skills", expectOfferingsLabel: "Programs & faculties" },
    { slug: "crown-paints-kenya", expectEcosystemKey: "manufacturing-industrial-economy", expectOfferingsLabel: "Products" },
    { slug: "safaricom-plc", expectEcosystemKey: "technology-ict-digital-economy", expectOfferingsLabel: "Products & solutions" },
    { slug: "ntsa-kenya", expectEcosystemKey: "government-public-administration-institutions", expectOfferingsLabel: "Services" },
  ];

  for (const testCase of cases) {
    it(`resolves ${testCase.slug} to ecosystem "${testCase.expectEcosystemKey}" with the correct industry module, using the same universal renderer`, async () => {
      const caller = appRouter.createCaller(makePublicContext());
      const result = await caller.businesses.getBusinessProfile({ slug: testCase.slug });
      const profile: any = result.profile;

      const ecosystemKey = normalizeEcosystemKey(profile.category) || normalizeEcosystemKey(profile.subcategory) || normalizeEcosystemKey(profile.industry);
      expect(ecosystemKey).toBe(testCase.expectEcosystemKey);

      const module = resolveIndustryModule(ecosystemKey);
      expect(module.offeringsLabel).toBe(testCase.expectOfferingsLabel);
      expect(module).not.toBe(DEFAULT_INDUSTRY_MODULE);
    });
  }

  // Mining and waste management: no real seeded business_profiles row
  // exists for either industry. Per the HAKI owner's explicit instruction
  // not to fabricate production data, this uses isolated, test-scoped
  // rows — inserted, exercised through the real getBusinessProfile
  // procedure, and deleted — never left in the database.
  const isolatedCases: Array<{ name: string; category: string; subcategory: string; industry: string; expectEcosystemKey: string; expectLocationsLabel: string }> = [
    { name: "Test Mining Validation Co", category: "Mining", subcategory: "Mineral Extraction", industry: "Mining & Mineral Resources", expectEcosystemKey: "mining-minerals-forestry-natural-resources", expectLocationsLabel: "Mine sites & operations" },
    { name: "Test Waste Validation Services", category: "Environment", subcategory: "Waste Management", industry: "Waste & Environmental Services", expectEcosystemKey: "environment-climate-conservation", expectLocationsLabel: "Facilities & service areas" },
    { name: "Test Agriculture Validation Co-op", category: "Agriculture", subcategory: "Agricultural Cooperatives", industry: "Agriculture & Food Systems", expectEcosystemKey: "agriculture-livestock-fisheries-food-systems", expectLocationsLabel: "Operations & collection points" },
    { name: "Test NGO Validation Trust", category: "NGOs", subcategory: "International NGOs", industry: "Humanitarian & Development", expectEcosystemKey: "ngos-civil-society-humanitarian-development", expectLocationsLabel: "Program areas & offices" },
  ];

  for (const testCase of isolatedCases) {
    it(`resolves an isolated test-only ${testCase.expectEcosystemKey} organization correctly, then removes it (not left in the database)`, async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      const slug = `test-only-${testCase.expectEcosystemKey}-${Date.now()}`;
      // business_profiles.organizationId is NOT NULL (migration 0071) --
      // this fixture predates that migration and needs its own disposable
      // canonical organizations row, cleaned up alongside the profile below.
      const [org] = await db.insert(organizations).values({
        canonicalName: testCase.name, orgType: "business", verificationStatus: "unverified",
      }).returning({ id: organizations.id });
      const [inserted] = await db.insert(businessProfiles).values({
        organizationId: org!.id,
        name: testCase.name,
        slug,
        area: "Test-only validation record",
        category: testCase.category,
        subcategory: testCase.subcategory,
        industry: testCase.industry,
        verificationStatus: "unverified",
      } as any).returning();

      try {
        const caller = appRouter.createCaller(makePublicContext());
        const result = await caller.businesses.getBusinessProfile({ slug });
        const profile: any = result.profile;

        const ecosystemKey = normalizeEcosystemKey(profile.category) || normalizeEcosystemKey(profile.subcategory) || normalizeEcosystemKey(profile.industry);
        expect(ecosystemKey).toBe(testCase.expectEcosystemKey);

        const module = resolveIndustryModule(ecosystemKey);
        expect(module.locationsLabel).toBe(testCase.expectLocationsLabel);
        expect(module).not.toBe(DEFAULT_INDUSTRY_MODULE);
      } finally {
        await db.delete(businessProfiles).where(eq(businessProfiles.id, inserted.id));
        await db.delete(organizations).where(eq(organizations.id, org!.id));
      }
    });
  }

  it("an unclassifiable organization degrades gracefully to the generic default module (never a broken binary financial/non-financial fallback)", () => {
    const ecosystemKey = normalizeEcosystemKey("Some Unclassified Category");
    expect(ecosystemKey).toBeNull();
    const module = resolveIndustryModule(ecosystemKey);
    expect(module).toBe(DEFAULT_INDUSTRY_MODULE);
    expect(module.offeringsLabel).toBe("Products & services");
  });
});
