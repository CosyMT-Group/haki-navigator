import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authState = vi.hoisted(() => ({ isAuthenticated: false, loading: false }));

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => authState,
}));

vi.mock("@/const", () => ({
  getLoginUrl: () => "/api/oauth/login",
}));

// Workspace.tsx gained a real useUserPlatform() dependency after this test
// was written -- outside a UserPlatformProvider it throws, so this mocks
// the same way useAuth is mocked above, providing just what Workspace reads.
vi.mock("@/contexts/UserPlatformContext", () => ({
  useUserPlatform: () => ({ savedItems: [] }),
}));

// Workspace.tsx also gained a real trpc.journey.myJourneys.useQuery() call,
// which throws outside a real tRPC provider tree -- mock the one query this
// page actually reads, same minimal-surface approach as the mocks above.
vi.mock("@/lib/trpc", () => ({
  trpc: { journey: { myJourneys: { useQuery: () => ({ isError: false, isLoading: false, data: [] }) } } },
}));

vi.mock("@/components/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => createElement("div", { "data-layout": "app" }, children),
}));

vi.mock("@/components/ui/button", () => ({
  Button: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => createElement("button", props, children),
}));

vi.mock("@/components/ui/card", () => ({
  Card: ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => createElement("div", props, children),
  CardContent: ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => createElement("div", props, children),
}));

vi.mock("wouter", () => ({
  Link: ({ children, href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => createElement("a", { href, ...props }, children),
}));

import Workspace from "../client/src/pages/Workspace";

const projectFile = (...parts: string[]) =>
  readFileSync(resolve(process.cwd(), ...parts), "utf8");

describe("NAV-A canonical navigation contract", () => {
  const appSource = projectFile("client", "src", "App.tsx");
  const workspaceSource = projectFile("client", "src", "pages", "Workspace.tsx");
  const businessProfileSource = projectFile("client", "src", "pages", "BusinessProfile.tsx");

  beforeEach(() => {
    authState.loading = false;
    authState.isAuthenticated = false;
  });

  it("registers the authenticated workspace as one explicit static route", () => {
    // Track 6.1 (this session) moved Workspace from a static import to
    // lazy-loading, along with ~50 other routes, to shrink the homepage's
    // initial bundle -- the route registration itself is unchanged.
    expect(appSource).toContain('const Workspace = lazy(() => import("./pages/Workspace"));');
    expect(appSource).toContain('<Route path="/workspace" component={Workspace} />');
    expect((appSource.match(/path="\/workspace"/g) ?? [])).toHaveLength(1);
  });

  it("resolves the generic dashboard to workspace without replacing role-specific dashboards", () => {
    expect(appSource).toMatch(/<Route path="\/dashboard">\s*\{\(\) => <Redirect to="\/workspace" \/>\}\s*<\/Route>/);
    expect(appSource).toContain('<Route path="/business/dashboard" component={BusinessDashboard} />');
    expect(appSource).toContain('<Route path="/institution/dashboard" component={InstitutionDashboard} />');
    expect(appSource).toContain('<Route path="/trust/organisations/:slug/dashboard" component={TrustIntelligenceDashboardPage} />');
  });

  it("connects the public news route to the existing notice feed while retaining notices", () => {
    expect(appSource).toContain('<Route path="/notices" component={NoticeInbox} />');
    expect(appSource).toContain('<Route path="/news" component={NoticeInbox} />');
    expect(appSource).toContain('<Route path="/notices/:slug" component={NoticeDetail} />');
  });

  it("keeps the existing BusinessProfile NAV-A entry points pointed at canonical routes", () => {
    expect(businessProfileSource).toContain('<Link href="/workspace"');
    expect(businessProfileSource).toContain('href: "/news"');
    expect(businessProfileSource).toContain('href: "/dashboard"');
  });

  it("protects direct workspace loading with the existing auth state and sign-in path", () => {
    expect(workspaceSource).toContain('const { isAuthenticated, loading } = useAuth();');
    expect(workspaceSource).toContain('if (!isAuthenticated)');
    expect(workspaceSource).toContain('getLoginUrl(');
    expect(workspaceSource).toContain('Sign in to continue');
  });

  it("mounts a direct workspace visit with a sign-in gate when the visitor is anonymous", () => {
    const html = renderToStaticMarkup(createElement(Workspace));

    expect(html).toContain("Your workspace");
    expect(html).toContain("Sign in to continue");
    expect(html).not.toContain("My Household");
  });

  it("mounts an authenticated workspace with the approved canonical destination cards", () => {
    authState.isAuthenticated = true;
    const html = renderToStaticMarkup(createElement(Workspace));

    expect(html).toContain("My Journeys");
    expect(html).toContain('href="/my-journeys"');
    expect(html).toContain('href="/profile"');
    expect(html).toContain('href="/household"');
    expect(html).toContain('href="/opportunities"');
  });
});
