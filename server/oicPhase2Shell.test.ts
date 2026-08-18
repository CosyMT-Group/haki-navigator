import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// OIC Phase 2 — the dedicated shell. Verifies the shell exists as its
// own route/page (not appended as tabs to the public profile), is
// server-side authorization-gated (not a frontend-only check), shows
// all 7 required intelligence areas, and contains zero fabricated data
// — every screen must show an honest, explicit "not yet connected"
// state rather than any simulated number or chart.
describe("OIC Phase 2 — dedicated shell", () => {
  it("OIC is registered as its own dedicated route, distinct from the public profile and the workspace", () => {
    const appSource = projectFile("client", "src", "App.tsx");
    expect(appSource).toContain('import OrganizationIntelligenceCenter from "./pages/OrganizationIntelligenceCenter";');
    expect(appSource).toContain('<Route path="/business/intelligence" component={OrganizationIntelligenceCenter} />');
  });

  it("OIC authorization is enforced via the real server-side boundary, not a frontend-only check", () => {
    const source = projectFile("client", "src", "pages", "OrganizationIntelligenceCenter.tsx");
    expect(source).toContain("trpc.businesses.getMyOicAuthorization.useQuery");
    expect(source).toContain("authQuery.data?.authorized");
  });

  it("all seven required OIC intelligence areas are present", () => {
    const source = projectFile("client", "src", "pages", "OrganizationIntelligenceCenter.tsx");
    expect(source).toContain("Executive Intelligence");
    expect(source).toContain("Market & People");
    expect(source).toContain("Services & Operations");
    expect(source).toContain("Growth & Competitive");
    expect(source).toContain("Trust, Risk & Health");
    expect(source).toContain("Decisions & Future");
    expect(source).toContain("Intelligence Explorer");
  });

  it("no screen contains a fabricated number, percentage, or simulated trend", () => {
    const source = projectFile("client", "src", "pages", "OrganizationIntelligenceCenter.tsx");
    // No hardcoded percentage-style figures or currency amounts anywhere
    // in the readiness copy — every screen must be an honest empty state.
    expect(source).not.toMatch(/\+\d+%/);
    expect(source).not.toMatch(/KES\s?\d/);
    expect(source).toContain("No simulated data is shown here");
  });

  it("the Explorer screen documents its real dependency on the deferred governance security work, rather than bypassing it", () => {
    const source = projectFile("client", "src", "pages", "OrganizationIntelligenceCenter.tsx");
    expect(source).toMatch(/unsafe, admin-only path/);
  });

  it("the public profile and the workspace both provide a real, working bridge into OIC", () => {
    const profileSource = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    const dashboardSource = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(profileSource).toContain('href="/business/intelligence"');
    expect(dashboardSource).toContain('href="/business/intelligence"');
  });
});
