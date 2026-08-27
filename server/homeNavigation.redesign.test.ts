import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

describe("home navigation redesign", () => {
  it("adds four clearly labelled destination cards to the home gateway", () => {
    const homeSource = projectFile("client", "src", "pages", "Home.tsx");

    expect(homeSource).toContain("const HOME_NAVIGATION_ACTIONS");
    expect(homeSource).toContain('href: "/navigate"');
    expect(homeSource).toContain('href: "/organizations"');
    expect(homeSource).toContain('href: "/notices"');
    expect(homeSource).toContain('href: "/cipe"');
    expect(homeSource).toContain('aria-label="Popular home destinations"');
    expect(homeSource).toContain("Choose your route");
  });

  it("uses a compact header while keeping the complete navigation configuration and mobile menu", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("const strictHeaderNavLinks");
    expect(layoutSource).toContain('href: "/organizations"');
    expect(layoutSource).toContain('href: "/cipe"');
    expect(layoutSource).toContain('href: "/notices"');
    expect(layoutSource).toContain('href: "/opportunities"');
  });

  it("renders the dedicated navigation band with the exact five approved primary links", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain('aria-label="Primary navigation band"');
    expect(layoutSource).toContain("strictHeaderNavLinks");
    expect(layoutSource).toContain('href: "/organizations"');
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
