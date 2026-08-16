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
