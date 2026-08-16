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

describe("Browse taxonomy regression", () => {
  it("merges partial database taxonomy rows with canonical top-level and child categories", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const categories = await caller.taxonomy.list({ jurisdiction: "KE", includeChildren: true });
    const topLevel = categories.filter((category: any) => !category.parentSlug);
    const children = categories.filter((category: any) => Boolean(category.parentSlug));

    expect(categories.length).toBeGreaterThan(0);
    expect(topLevel.length).toBeGreaterThan(0);
    expect(children.length).toBeGreaterThan(0);
    expect(topLevel.some((category: any) => category.slug === "identity")).toBe(true);
    expect(children.some((category: any) => category.slug === "identity-passport")).toBe(true);
  }, 15000);

  it("preserves top-level filtering and taxonomy search contracts", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const topLevel = await caller.taxonomy.list({ jurisdiction: "KE", parentSlug: null, includeChildren: false });
    const passportResults = await caller.taxonomy.search({ query: "passport", jurisdiction: "KE" });
    const passport = await caller.taxonomy.getBySlug({ slug: "identity-passport" });

    expect(topLevel.length).toBeGreaterThan(0);
    expect(topLevel.every((category: any) => category.parentSlug === null)).toBe(true);
    expect(passportResults.some((category: any) => category.slug === "identity-passport")).toBe(true);
    expect(passport?.label).toBe("Passport");
  }, 15000);
});
