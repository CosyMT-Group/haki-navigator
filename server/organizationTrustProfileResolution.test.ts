import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations, ckmOrganisations, businessProfiles, institutions,
  opsEntityStatus, opsQualityScores,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

// 2026-08-27: proves ops.getTrustProfileForOrganization -- the new
// canonical-organization-id entry point added to fold Trust Profile into
// the organization profile for every org type, not just the 34
// ckm_organisations government bodies the old entityType/entityId-only
// procedure required the caller to already know about. Covers:
//   - identity resolution to the right (entityType, entityId) per org kind
//   - honest assessmentStatus states (not a fabricated score when there's
//     no evidence, which is the real state of virtually every organization
//     today -- every ops_* table is empty except 17 unrelated telemetry rows)
//   - zero cross-organization identity contamination
//   - the "no profile extension" edge case

function makeContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("ops.getTrustProfileForOrganization — organization-wide identity resolution", () => {
  it("resolves a government (ckm_organisations), a business, and an institution organization to distinct OPS identities, with zero cross-contamination", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const suffix = Date.now();
    const caller = appRouter.createCaller(makeContext());

    // Three canonical organizations, one of each domain profile type.
    const [govOrg] = await db.insert(organizations).values({ canonicalName: "Test Gov Org", orgType: "government" }).returning();
    const [bizOrg] = await db.insert(organizations).values({ canonicalName: "Test Biz Org", orgType: "business" }).returning();
    const [instOrg] = await db.insert(organizations).values({ canonicalName: "Test Inst Org", orgType: "institution" }).returning();

    const [ckmRow] = await db.insert(ckmOrganisations).values({
      organizationId: govOrg.id, slug: `test-trust-gov-${suffix}`, name: "Test Gov Org", orgType: "government", jurisdictionCode: "KE",
    }).returning();
    const [bizRow] = await db.insert(businessProfiles).values({
      organizationId: bizOrg.id, name: "Test Biz Org", slug: `test-trust-biz-${suffix}`, category: "Technology", area: "Nairobi",
    }).returning();
    const [instRow] = await db.insert(institutions).values({
      organizationId: instOrg.id, name: "Test Inst Org", slug: `test-trust-inst-${suffix}`,
    }).returning();

    // Only the government org gets real OPS evidence -- the other two must
    // honestly report "not yet assessed", not an error and not a fabricated
    // score, since that's genuinely their real state.
    await db.insert(opsEntityStatus).values({
      jurisdictionCode: "KE", entityType: "organisation", entityId: ckmRow.id,
      operationalStatus: "operational", availabilityPct: 95, operationalConfidence: 90,
    });
    await db.insert(opsQualityScores).values({
      jurisdictionCode: "KE", entityType: "organisation", entityId: ckmRow.id, score: 88,
    });

    try {
      const govProfile = await caller.ops.getTrustProfileForOrganization({ organizationId: govOrg.id });
      expect(govProfile.organizationKind).toBe("government");
      expect(govProfile.entityType).toBe("organisation");
      expect(govProfile.entityId).toBe(ckmRow.id);
      expect(govProfile.assessmentStatus).toBe("assessed");
      expect(govProfile.qualityScore?.score).toBe(88);

      const bizProfile = await caller.ops.getTrustProfileForOrganization({ organizationId: bizOrg.id });
      expect(bizProfile.organizationKind).toBe("business");
      expect(bizProfile.entityType).toBe("business_profile");
      expect(bizProfile.entityId).toBe(bizRow.id);
      expect(bizProfile.assessmentStatus).toBe("not_yet_assessed");
      // Cross-contamination check: the business org must never see the
      // government org's real score.
      expect(bizProfile.qualityScore).toBeNull();
      expect(bizProfile.status).toBeNull();

      const instProfile = await caller.ops.getTrustProfileForOrganization({ organizationId: instOrg.id });
      expect(instProfile.organizationKind).toBe("institution");
      expect(instProfile.entityType).toBe("institution");
      expect(instProfile.entityId).toBe(instRow.id);
      expect(instProfile.assessmentStatus).toBe("not_yet_assessed");
      expect(instProfile.qualityScore).toBeNull();

      // Old entityType/entityId-based procedure must still work unchanged
      // (backward compatibility) and now also carries assessmentStatus.
      const legacyCall = await caller.ops.getOrganisationTrustProfile({ entityType: "organisation", entityId: ckmRow.id });
      expect(legacyCall?.assessmentStatus).toBe("assessed");
    } finally {
      await db.delete(opsQualityScores).where(eq(opsQualityScores.entityId, ckmRow.id));
      await db.delete(opsEntityStatus).where(eq(opsEntityStatus.entityId, ckmRow.id));
      await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, ckmRow.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, bizRow.id));
      await db.delete(institutions).where(eq(institutions.id, instRow.id));
      await db.delete(organizations).where(eq(organizations.id, govOrg.id));
      await db.delete(organizations).where(eq(organizations.id, bizOrg.id));
      await db.delete(organizations).where(eq(organizations.id, instOrg.id));
    }
  }, 60000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts) on top of 8 real inserts + 3 procedure calls

  it("reports an honest 'unavailable' state, not an error or fabricated data, for a canonical organization with no domain profile at all", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const caller = appRouter.createCaller(makeContext());

    const [bareOrg] = await db.insert(organizations).values({ canonicalName: "Test Bare Org", orgType: "other" }).returning();
    try {
      const result = await caller.ops.getTrustProfileForOrganization({ organizationId: bareOrg.id });
      expect(result.assessmentStatus).toBe("unavailable");
      expect((result as any).unavailableReason).toBe("no_organization_profile");
    } finally {
      await db.delete(organizations).where(eq(organizations.id, bareOrg.id));
    }
  }, 30000);
});
