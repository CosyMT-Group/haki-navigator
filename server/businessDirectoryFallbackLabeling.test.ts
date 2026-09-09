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
  it("no longer concatenates a hardcoded fallback database at all -- real results only, no illustrative entries to mislabel", () => {
    // Went further than labeling: the count-integrity fix (see the file's own
    // comment) removed FALLBACK_ORGANIZATIONS_DATABASE -- including a
    // fabricated duplicate "KCB Bank Kenya" with invented rating/reviews --
    // entirely, rather than just tagging it. BusinessCard.tsx (checked below)
    // still supports rendering an "illustrative" dataStatus generically, for
    // any other caller that legitimately needs it.
    const source = projectFile("client", "src", "pages", "BusinessDirectorySearch.tsx");
    expect(source).toContain('dataStatus: "recorded" as const');
    // The name survives only in a comment explaining the fix -- not as a
    // live import or reference anymore.
    expect(source).not.toMatch(/\bimport\b[^;]*FALLBACK_ORGANIZATIONS_DATABASE/);
    expect(source).not.toMatch(/\.\.\.FALLBACK_ORGANIZATIONS_DATABASE|FALLBACK_ORGANIZATIONS_DATABASE\s*[,.[]/);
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
