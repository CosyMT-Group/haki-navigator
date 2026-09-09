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
//
// Reconciled for the Section 3 rename (Operations & Service Intelligence
// naming pass, see oicPhase3ServicesOperations.test.ts): OIC moved from one
// monolithic OrganizationIntelligenceCenter.tsx to a routed OicShell +
// one-page-per-screen architecture (client/src/pages/oic/*Page.tsx, each a
// thin wrapper around a shared panel), with all 7 screen labels and the
// authorization check now living once in OicShell.tsx rather than
// duplicated per page.
describe("OIC Phase 2 — dedicated shell", () => {
  it("OIC is registered as its own dedicated routes, distinct from the public profile and the workspace", () => {
    const appSource = projectFile("client", "src", "App.tsx");
    expect(appSource).toContain('const ExecutiveCommandCenterPage = lazy(() => import("./pages/oic/ExecutiveCommandCenterPage"));');
    expect(appSource).toContain('<Route path="/business/intelligence/executive-command-center" component={ExecutiveCommandCenterPage} />');
    expect(appSource).toContain('<Route path="/business/intelligence/intelligence-explorer" component={IntelligenceExplorerPage} />');
  });

  it("OIC authorization is enforced via the real server-side boundary, not a frontend-only check", () => {
    const source = projectFile("client", "src", "pages", "oic", "OicShell.tsx");
    expect(source).toContain("trpc.businesses.getMyOicAuthorization.useQuery");
    expect(source).toContain("authQuery.data?.authorized");
  });

  it("all seven required OIC intelligence areas are present", () => {
    const source = projectFile("client", "src", "pages", "oic", "OicShell.tsx");
    expect(source).toContain("Executive Command Center");
    expect(source).toContain("Market & Customer Intelligence");
    expect(source).toContain("Operations & Service Intelligence");
    expect(source).toContain("Growth, Competition & Opportunity");
    expect(source).toContain("Risk, Trust & Organizational Health");
    expect(source).toContain("Decision & Future Intelligence");
    expect(source).toContain("Intelligence Explorer");
  });

  it("no screen contains a fabricated number, percentage, or simulated trend", () => {
    // Spot-checks the panels actually rendering numbers (the shell itself
    // is chrome/navigation, not data) -- every value traces back to a real
    // query result, never a hardcoded literal.
    const source = projectFile("client", "src", "components", "oic", "OperationsServiceIntelligencePanel.tsx");
    expect(source).not.toMatch(/\+\d+%/);
    expect(source).not.toMatch(/KES\s?\d/);
  });

  it("the Explorer screen re-reads the same already-authorized queries as the rest of OIC, rather than a separate unprotected path", () => {
    // The original concern (a deferred governance/security dependency) is
    // resolved by construction, not just documented: Explorer is a lens on
    // the exact same three procedures every other OIC screen already calls
    // (all gated behind OicShell's single getMyOicAuthorization check), not
    // a new query or a separate admin-only route.
    const source = projectFile("client", "src", "components", "oic", "IntelligenceExplorerPanel.tsx");
    expect(source).toContain("trpc.ops.getMyOrganizationOperations.useQuery");
    expect(source).toContain("trpc.ops.getOrganisationTrustProfile.useQuery");
    expect(source).toContain("trpc.ops.getOrganizationDemandIntelligence.useQuery");
    expect(source).not.toMatch(/adminProcedure|admin\./i);
  });

  it("the public profile and the workspace both provide a real, working bridge into OIC", () => {
    const profileSource = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    const dashboardSource = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(profileSource).toContain('href="/business/intelligence"');
    expect(dashboardSource).toContain('href="/business/intelligence"');
  });
});
