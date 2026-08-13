import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

describe("Universal Browse directory preservation", () => {
  it("keeps the existing Business Directory and profile routes registered independently", () => {
    const appSource = projectFile("client", "src", "App.tsx");

    expect(appSource).toContain('path="/directory" component={BusinessDirectory}');
    expect(appSource).toContain('path="/directory/explore" component={BusinessDirectoryExplore}');
    expect(appSource).toContain('path="/directory/search" component={BusinessDirectorySearch}');
    expect(appSource).toContain('path="/directory/:slug" component={BusinessProfile}');
  });

  it("does not fabricate directory, organization, knowledge, service, or journey targets from a taxonomy category", () => {
    const resolverSource = projectFile("shared", "browseDestination.ts");

    expect(resolverSource).toContain('kind: "guidance"');
    expect(resolverSource).toContain('kind: "hierarchy"');
    expect(resolverSource).not.toContain('kind: "directory_ecosystem"');
    expect(resolverSource).not.toContain('kind: "organization_profile"');
    expect(resolverSource).not.toContain('kind: "journey_template"');
  });
});
