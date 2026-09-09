import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("database-first organization remediation", () => {
  it("keeps organization seed fixtures out of production routers", async () => {
    const [businessRouter, notificationRouter] = await Promise.all([
      readFile(new URL("./routers/businesses.ts", import.meta.url), "utf8"),
      readFile(new URL("./routers/notifications.ts", import.meta.url), "utf8"),
    ]);
    expect(businessRouter).not.toContain("SAMPLE_BUSINESSES");
    expect(notificationRouter).not.toContain("SAMPLE_BUSINESSES");
    expect(notificationRouter).not.toContain("SAMPLE_ANNOUNCEMENTS");
  });

  it("keeps static catalogue records out of Phase 4 render components", async () => {
    const [offerings, locations, documents, profile] = await Promise.all([
      readFile(new URL("../client/src/components/AdaptiveProductsServicesCatalogue.tsx", import.meta.url), "utf8"),
      readFile(new URL("../client/src/components/OrganizationLocationsNetwork.tsx", import.meta.url), "utf8"),
      readFile(new URL("../client/src/components/OrganizationDocumentsRepository.tsx", import.meta.url), "utf8"),
      readFile(new URL("../client/src/pages/BusinessProfile.tsx", import.meta.url), "utf8"),
    ]);
    expect(offerings).not.toContain("Muthokonjo 32.5R");
    expect(locations).not.toContain("Muthokonjo National Headquarters");
    expect(documents).not.toContain("Muthokonjo Paints & Cement 2026 Official Master Product Catalogue");
    expect(profile).not.toContain("haki-financial-services-showcase");
  });

  it("keeps all catalogue response records scoped to the requested organization", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const [kcb, safaricom, muthokonjo] = await Promise.all([
      caller.businesses.getBusinessProfile({ slug: "kcb-bank-kenya" }),
      caller.businesses.getBusinessProfile({ slug: "safaricom-plc" }),
      caller.businesses.getBusinessProfile({ slug: "muthokonjo-paints-cement" }),
    ]);
    const results = [kcb, safaricom, muthokonjo];
    for (const result of results) {
      const profileId = result.profile.id;
      expect(result.offerings.every((record: any) => record.businessProfileId === profileId)).toBe(true);
      expect(result.locations.every((record: any) => record.businessProfileId === profileId)).toBe(true);
      expect(result.documents.every((record: any) => record.businessProfileId === profileId)).toBe(true);
      expect(result.media.every((record: any) => record.businessProfileId === profileId)).toBe(true);
      expect(result.announcements.every((record: any) => record.businessProfileId === profileId)).toBe(true);
    }
    expect(new Set(results.map((result) => result.profile.id)).size).toBe(3);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
