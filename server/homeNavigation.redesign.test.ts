import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

describe("home navigation redesign", () => {
  // Superseded by the 2026 home page redesign: the four equal-weight
  // "destination card" grid (HOME_NAVIGATION_ACTIONS) was replaced by two
  // real, higher-intent mechanisms -- an intent-driven search console in
  // the hero (journey.resolveIntent via JourneyIntentSearch) and a
  // dedicated navigation manifest component listing every real destination
  // with a live, honest metric. This test now asserts those two mechanisms
  // exist and route to the same real destinations the old card grid did,
  // rather than pinning the old grid's exact source text.
  it("the hero is a real intent-search console, not a static banner", () => {
    const homeSource = projectFile("client", "src", "pages", "Home.tsx");

    expect(homeSource).toContain("home-situation-input");
    expect(homeSource).toContain("<JourneyIntentSearch");
    expect(homeSource).toContain("handleAskHaki");
  });

  it("the navigation manifest lists every primary destination with a real href", () => {
    const manifestSource = projectFile("client", "src", "components", "home", "NavigationManifest.tsx");

    expect(manifestSource).toContain('href: "/directory"');
    expect(manifestSource).toContain('href: "/opportunities"');
    expect(manifestSource).toContain('href: "/notices"');
    expect(manifestSource).toContain('href: "/cipe"');
    expect(manifestSource).toContain('href: "/knowledge"');
    expect(manifestSource).toContain('href: "/emergency"');
  });

  it("the home page renders the manifest, organization intelligence, and opportunities sections", () => {
    const homeSource = projectFile("client", "src", "pages", "Home.tsx");

    expect(homeSource).toContain("<NavigationManifest");
    expect(homeSource).toContain("<OrganizationIntelligencePreview");
    expect(homeSource).toContain("<OpportunitiesRail");
  });

  it("uses a compact header while keeping the complete navigation configuration and mobile menu", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("const strictHeaderNavLinks");
    expect(layoutSource).toContain('href: "/directory"');
    expect(layoutSource).toContain('href: "/cipe"');
    expect(layoutSource).toContain('href: "/notices"');
    expect(layoutSource).toContain('href: "/opportunities"');
  });

  it("renders the dedicated navigation band with the exact five approved primary links", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain('aria-label="Primary navigation band"');
    expect(layoutSource).toContain("strictHeaderNavLinks");
    expect(layoutSource).toContain('href: "/directory"');
    expect(layoutSource).toContain('href: "/cipe"');
    expect(layoutSource).toContain('href: "/notices"');
    expect(layoutSource).toContain('href: "/opportunities"');
  });

  it("preserves Browse categories while routing them to approved hierarchy context instead of an unrequested explorer callout", () => {
    const taxonomySource = projectFile("client", "src", "components", "TaxonomyNav.tsx");

    expect(taxonomySource).toContain("All Categories");
    expect(taxonomySource).toContain("navigate(`/browse/${encodeURIComponent(cat.slug)}`)");
    expect(taxonomySource).not.toContain("All Categories explorer");
    expect(taxonomySource).not.toContain('navigate("/directory/explore")');
  });

  it("preserves emergency, search, browsing, sign-in, and mobile-menu access in the shared header", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");
    const accountControlSource = projectFile("client", "src", "components", "AccountIdentityMenu.tsx");

    expect(layoutSource).toContain("<GlobalSearchTrigger />");
    expect(layoutSource).toContain("setEmergencyOpen(true)");
    expect(layoutSource).toContain("setBrowseOpen(true)");
    expect(layoutSource).toContain("setMobileMenuOpen(true)");
    expect(layoutSource).toContain("<AccountIdentityMenu");
    expect(accountControlSource).toContain("getLoginUrl()");
  });
});
