import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function source(relativePath: string) {
  return readFileSync(resolve(process.cwd(), relativePath), "utf8");
}

describe("P0 database-first remediation guard", () => {
  it("keeps notices, CKM, journeys, and civic polls free of production seed fallbacks", () => {
    const notices = source("server/routers/notices.ts");
    const ckm = source("server/routers/ckm.ts");
    const journeys = source("server/routers/journey.ts");
    const polls = source("server/routers/polls.ts");

    expect(notices).not.toMatch(/FALLBACK_(SOURCES|NOTICES)|using fallback/i);
    expect(ckm).not.toMatch(/from\s+["']\.\.\/seeds\/ckm["']|VERIFIED_(ORGANISATIONS|LAWS|WORKFLOWS|LOCATIONS|SERVICES|LIFE_EVENTS|KNOWLEDGE_ARTICLES)/);
    expect(journeys).not.toMatch(/SEED_JOURNEY_TEMPLATES|seed fallback|stale_fallback/i);
    expect(polls).not.toMatch(/DEMO_POLLS|poll-001|finance-bill-2026-digital-tax|getSeededPolls/i);
  });

  it("keeps Business Directory presentation free of static organization catalogues and fabricated result fields", () => {
    const directory = source("client/src/pages/BusinessDirectory.tsx");
    const search = source("client/src/pages/BusinessDirectorySearch.tsx");

    expect(directory).not.toMatch(/SECTOR_CARDS|TRENDING_CARDS|COUNTIES|FALLBACK_ORGANIZATIONS_DATABASE/);
    expect(search).not.toMatch(/FALLBACK_ORGANIZATIONS_DATABASE|COUNTIES_LIST|reviewsCount|intelligenceScore/);
    expect(directory).toContain("trpc.businesses.searchBusinesses.useQuery");
    expect(search).toContain("trpc.businesses.searchBusinesses.useQuery");
  });

  it("preserves truth-first unavailable-state language in the database-only interfaces", () => {
    expect(source("client/src/pages/BusinessDirectory.tsx")).toContain("No static organization catalogue is shown");
    expect(source("client/src/pages/BusinessDirectorySearch.tsx")).toContain("No substitute organization information is shown");
    expect(source("client/src/components/IntelligentPollExperience.tsx")).toContain("No replacement poll is displayed");
  });
});
