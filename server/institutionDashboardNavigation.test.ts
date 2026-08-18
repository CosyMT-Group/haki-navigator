import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 6 (navigation completion): /institution/dashboard is
// the institutional counterpart to /business/dashboard — both resolve
// ownership server-side (institutions.getDashboard via
// institutions.adminUserId === ctx.user.id, same real pattern as
// businesses.getMyBusinessDashboard) — but only the business workspace
// was discoverable from the account menu. An institution administrator
// had no way to find their own workspace short of typing the URL.
describe("Institution workspace discoverability", () => {
  it("AccountIdentityMenu links to the institution workspace when the user administers one", () => {
    const source = projectFile("client", "src", "components", "AccountIdentityMenu.tsx");

    expect(source).toContain("trpc.institutions.getDashboard.useQuery");
    expect(source).toContain('href="/institution/dashboard"');
  });

  it("the linked route renders the real InstitutionDashboard component", () => {
    const appSource = projectFile("client", "src", "App.tsx");
    expect(appSource).toContain('path="/institution/dashboard" component={InstitutionDashboard}');
  });
});
