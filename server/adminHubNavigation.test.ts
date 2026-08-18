import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 6 (navigation completion): /admin (AdminDashboard.tsx)
// previously had no links to any of its 13 sibling admin tool pages — an
// admin landing on /admin had no discoverable path to CKM, governance,
// UDRE, ops, the control plane, notices, institutions, businesses,
// consultations, feedback, accessibility, or analytics; they had to
// already know and type each exact URL. Same defect class as the public
// footer transparency-page links added earlier this session.
describe("Admin hub navigation completeness", () => {
  const ADMIN_ROUTES = [
    "/admin/ckm",
    "/admin/governance",
    "/admin/architecture-audit",
    "/admin/ops",
    "/admin/udre",
    "/admin/pcp",
    "/admin/founder-roadmap",
    "/admin/notices",
    "/admin/institutions",
    "/admin/businesses",
    "/admin/consultations",
    "/admin/feedback",
    "/admin/accessibility",
    "/admin/analytics",
  ];

  it("every registered /admin/* route in App.tsx is linked from AdminDashboard.tsx", () => {
    const appSource = projectFile("client", "src", "App.tsx");
    const dashboardSource = projectFile("client", "src", "pages", "AdminDashboard.tsx");

    for (const route of ADMIN_ROUTES) {
      expect(appSource).toContain(`path="${route}"`);
      expect(dashboardSource).toContain(`"${route}"`);
    }
  });
});
