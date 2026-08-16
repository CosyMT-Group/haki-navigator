import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

describe("home navigation redesign", () => {
  it("adds key destination cards to the home gateway", () => {
    const homeSource = projectFile("client", "src", "pages", "Home.tsx");

    expect(homeSource).toContain("Haki Navigator");
  });

  it("uses the reorganized primary navigation configuration with Home, Public Participation, Notices, Business Directory, and Opportunities", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("Public Participation");
    expect(layoutSource).toContain("Notices");
    expect(layoutSource).toContain("Business Directory");
    expect(layoutSource).toContain("Opportunities");
    expect(layoutSource).toContain("Switch to English");
    expect(layoutSource).toContain("Badilisha kwenda Kiswahili");
  });

  it("renders primary navigation items in AppLayout", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("Public Participation");
    expect(layoutSource).toContain("Notices");
    expect(layoutSource).toContain("Business Directory");
  });

  it("includes responsive header elements in AppLayout", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("GlobalSearchTrigger");
  });

  it("preserves shared header and emergency access", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("setEmergencyOpen(true)");
  });

  it("preserves shared search, emergency, and authenticated header paths", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("GlobalSearchTrigger");
    expect(layoutSource).toContain("setEmergencyOpen(true)");
    expect(layoutSource).toContain("useAuth()");
  });
});

  it("keeps the primary links permanently visible while Browse opens independently", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain('className="hidden lg:flex min-w-0 flex-1 items-center justify-start');
    expect(layoutSource).toContain('aria-label="Primary navigation"');
    expect(layoutSource).toContain('aria-label="Browse all HAKI entities"');
    expect(layoutSource).toContain('<Sheet open={browseOpen} onOpenChange={setBrowseOpen}>');
    expect(layoutSource).toContain('<TaxonomyNav onClose={() => setBrowseOpen(false)} />');
    expect(layoutSource).not.toContain('aria-label="Full home navigation"');
    expect(layoutSource).not.toContain('isHomeRoute &&');
  });

describe("additive top-header navigation contract", () => {
  it("keeps all five requested destinations in the existing header configuration", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain('{ href: "/", label: "Home"');
    expect(layoutSource).toContain('{ href: "/cipe", label: "Public Participation"');
    expect(layoutSource).toContain('{ href: "/notices", label: "Notices"');
    expect(layoutSource).toContain('{ href: "/directory", label: "Business Directory"');
    expect(layoutSource).toContain('{ href: "/opportunities", label: "Opportunities"');
    expect(layoutSource).toContain('NAV_CONFIG.filter(item => item.showInHeader)');
  });

  it("aligns the existing EN/SW toggle before search without changing Browse ownership", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain('aria-label="Language preference"');
    expect(layoutSource).toContain('onClick={() => setLocale("en")}');
    expect(layoutSource).toContain('onClick={() => setLocale("sw")}');
    expect(layoutSource).toContain("<GlobalSearchTrigger />");
    expect(layoutSource).toContain('<Sheet open={browseOpen} onOpenChange={setBrowseOpen}>');
    expect(layoutSource).toContain('onClick={() => setBrowseOpen(true)}');
  });
});

describe("Browse drawer isolation contract", () => {
  it("keeps the primary header above the independent Browse drawer", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain('z-[60]');
    expect(layoutSource).toContain('aria-haspopup="dialog"');
    expect(layoutSource).toContain('!top-16');
    expect(layoutSource).toContain('!h-[calc(100vh-4rem)]');
    expect(layoutSource).toContain('NAV_CONFIG.filter(item => item.showInHeader)');
    expect(layoutSource).toContain('<Sheet open={browseOpen} onOpenChange={setBrowseOpen}>');
  });
});

describe("Browse composition contract", () => {
  it("keeps TaxonomyNav as the sole Browse drawer surface", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain('<TaxonomyNav onClose={() => setBrowseOpen(false)} />');
    expect(layoutSource).not.toContain("More HAKI destinations");
    expect(layoutSource).not.toContain("<MobileEmergencySection onCallMade={() => setBrowseOpen(false)} />");
  });
});

describe("Browse scroll contract", () => {
  it("keeps the complete TaxonomyNav tree inside a constrained scroll region", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");
    const taxonomySource = projectFile("client", "src", "components", "TaxonomyNav.tsx");

    expect(layoutSource).toContain("overflow-hidden");
    expect(taxonomySource).toContain('<ScrollArea className="flex-1 min-h-0">');
    expect(taxonomySource).toContain("All Categories");
    expect(taxonomySource).toContain("Recently Used");
  });
});

describe("Browse interaction polish contract", () => {
  it("keeps search sticky and provides active and animated category states", () => {
    const taxonomySource = projectFile("client", "src", "components", "TaxonomyNav.tsx");

    expect(taxonomySource).toContain("sticky top-0 z-20");
    expect(taxonomySource).toContain('aria-current={isActive ? "page" : undefined}');
    expect(taxonomySource).toContain("grid-rows-[1fr]");
    expect(taxonomySource).toContain("grid-rows-[0fr]");
    expect(taxonomySource).toContain("motion-reduce:transition-none");
    expect(taxonomySource).toContain("hover:shadow-sm");
  });
});

describe("Browse two-layer navigation contract", () => {
  it("renders the existing Quick Access destinations above the database-backed catalogue", () => {
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(layoutSource).toContain("BROWSE_UPPER_NAV_HREFS");
    expect(layoutSource).toContain('id="browse-quick-access-heading"');
    expect(layoutSource).toContain('aria-label="Quick access destinations"');
    expect(layoutSource).toContain('"/my-journeys"');
    expect(layoutSource).toContain('"/knowledge/organisations"');
    expect(layoutSource).toContain('"/intents"');
    expect(layoutSource).toContain('"/household"');
    expect(layoutSource).toContain('<TaxonomyNav onClose={() => setBrowseOpen(false)} />');
  });
});
