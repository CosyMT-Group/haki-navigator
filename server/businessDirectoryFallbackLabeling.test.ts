import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 1.5: FALLBACK_ORGANIZATIONS_DATABASE entries were
// previously concatenated with real, database-sourced businesses with no
// field distinguishing the two — a user browsing the directory could not
// tell a real registered business apart from a hardcoded illustrative
// institution. Both must now carry an explicit dataStatus, and the
// rendering layer must disclose "illustrative" entries to the user.
describe("Business directory fallback provenance labeling", () => {
  it("tags real and illustrative organizations with distinct dataStatus values", () => {
    const source = projectFile("client", "src", "pages", "BusinessDirectorySearch.tsx");

    expect(source).toContain('dataStatus: "illustrative" as const');
    expect(source).toContain('dataStatus: "recorded" as const');
  });

  it("no longer fabricates directory summary metrics from a multiplier/offset formula", () => {
    const source = projectFile("client", "src", "pages", "BusinessDirectorySearch.tsx");

    expect(source).not.toContain("displayedOrganizations.length * 12 + 140");
    expect(source).not.toContain("94% Verification Rate");
    expect(source).toContain("directoryMetrics.totalCount");
    expect(source).toContain("directoryMetrics.verifiedCount");
  });

  it("visually discloses illustrative entries in the rendered business card", () => {
    const source = projectFile("client", "src", "components", "BusinessCard.tsx");

    expect(source).toContain('business.dataStatus === "illustrative"');
    expect(source).toContain("Illustrative — Not Yet Verified");
  });
});
