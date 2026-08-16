import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

describe("home navigation redesign", () => {
  it("adds four clearly labelled destination cards to the home gateway", () => {
    const homeSource = projectFile("client", "src", "pages", "Home.tsx");

    expect(homeSource).toContain("const HOME_NAVIGATION_ACTIONS");
    expect(homeSource).toContain('href: "/navigate"');
    expect(homeSource).toContain('href: "/directory"');
    expect(homeSource).toContain('href: "/notices"');
    expect(homeSource).toContain('href: "/cipe"');
    expect(homeSource).toContain('aria-label="Popular home destinations"');
    expect(homeSource).toContain("Choose your route");
  });

  it("uses a compact home header while keeping the complete navigation configuration and mobile menu", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("const isHomeRoute = location === \"/\"");
    expect(layoutSource).toContain("const homeHeaderNavLinks");
    expect(layoutSource).toContain("const visibleHeaderNavLinks = isHomeRoute ? homeHeaderNavLinks : headerNavLinks");
    expect(layoutSource).toContain('aria-label={isHomeRoute ? "Home navigation" : "Primary navigation"}');
    expect(layoutSource).toContain("{NAV_CONFIG.map(({ href, label, icon: Icon }) => {");
    expect(layoutSource).toContain('href: "/knowledge"');
    expect(layoutSource).toContain('href: "/opportunities"');
  });

  it("renders the full home navigation ribbon from every configured route alongside the concise menu", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain('aria-label="Full home navigation"');
    expect(layoutSource).toContain("{NAV_CONFIG.map(({ href, label, icon: Icon }) => {");
    expect(layoutSource).toContain("Explore HAKI");
    expect(layoutSource).toContain("setBrowseOpen(true)");
  });

  it("adds direct-search, sticky, keyboard-accessible quick-link behavior to the Explore HAKI ribbon", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("EXPLORE_HAKI_QUICK_LINKS");
    expect(layoutSource).toContain('aria-label="Full home navigation"');
    expect(layoutSource).toContain("sticky top-16");
    expect(layoutSource).toContain("DropdownMenuTrigger");
    expect(layoutSource).toContain("quick links");
    expect(layoutSource).toContain("Search HAKI…");
    expect(layoutSource).toContain("/search?q=${encodeURIComponent(normalizedQuery)}");
    expect(layoutSource).toContain('window.matchMedia("(min-width: 640px)")');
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

    expect(layoutSource).toContain("<GlobalSearchTrigger />");
    expect(layoutSource).toContain("setEmergencyOpen(true)");
    expect(layoutSource).toContain("setBrowseOpen(true)");
    expect(layoutSource).toContain("setMobileMenuOpen(true)");
    expect(layoutSource).toContain("getLoginUrl()");
  });
});
