import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 6 (navigation completion): /preventive
// (PreventiveGuidance.tsx) is a complete, real, backend-driven feature
// (trpc.situation.listPreventiveDomains / getPreventiveGuidanceByDomain /
// getProactivePreventiveAI) with zero inbound links anywhere in the
// codebase — no user could ever discover it. Added to the highest-traffic
// page (Home.tsx) instead of leaving it undiscoverable.
describe("Preventive guidance discoverability", () => {
  it("is linked from the home page's featured journeys section", () => {
    const source = projectFile("client", "src", "pages", "Home.tsx");
    expect(source).toContain('href="/preventive"');
  });

  it("the linked route actually renders the real PreventiveGuidance page", () => {
    const appSource = projectFile("client", "src", "App.tsx");
    expect(appSource).toContain('path="/preventive" component={PreventiveGuidance}');
  });
});
