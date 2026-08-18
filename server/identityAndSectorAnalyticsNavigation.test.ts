import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 6 (navigation completion): /knowledge/identity
// (IdentityDomain.tsx, a real curated ID/passport workflow hub) and
// /directory/analytics (SectorAnalyticsDashboard.tsx, backed by real
// businesses.getEcosystemAnalytics data) both had zero inbound links
// anywhere in the app.
describe("Identity domain and sector analytics discoverability", () => {
  it("KnowledgeBase links to the Identity domain hub", () => {
    const source = projectFile("client", "src", "pages", "KnowledgeBase.tsx");
    expect(source).toContain('href="/knowledge/identity"');
  });

  it("BusinessDirectory links to the full sector analytics dashboard", () => {
    const source = projectFile("client", "src", "pages", "BusinessDirectory.tsx");
    expect(source).toContain('href="/directory/analytics"');
  });

  it("both routes render their real backing components", () => {
    const appSource = projectFile("client", "src", "App.tsx");
    expect(appSource).toContain('path="/knowledge/identity" component={IdentityDomain}');
    expect(appSource).toContain('path="/directory/analytics" component={SectorAnalyticsDashboard}');
  });
});
