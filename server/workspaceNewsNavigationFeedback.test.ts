import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => createElement("div", { "data-layout": "app" }, children),
}));

import {
  WORKSPACE_NEWS_TRANSITION_MS,
  WorkspaceNewsNavigationFeedback,
  getWorkspaceNewsRoute,
} from "../client/src/components/WorkspaceNewsNavigationFeedback";

describe("workspace-news navigation feedback", () => {
  it("limits route feedback to the approved workspace and news destinations", () => {
    expect(getWorkspaceNewsRoute("/workspace")).toBe("workspace");
    expect(getWorkspaceNewsRoute("/news")).toBe("news");
    expect(getWorkspaceNewsRoute("/dashboard")).toBeNull();
    expect(getWorkspaceNewsRoute("/saved")).toBeNull();
  });

  it("uses a short transition interval consistent with responsive navigation feedback", () => {
    expect(WORKSPACE_NEWS_TRANSITION_MS).toBeGreaterThan(0);
    expect(WORKSPACE_NEWS_TRANSITION_MS).toBeLessThanOrEqual(300);
  });

  it("renders a workspace-specific loading skeleton before the workspace becomes ready", () => {
    const html = renderToStaticMarkup(
      createElement(WorkspaceNewsNavigationFeedback, { path: "/workspace" }, createElement("div", null, "workspace content")),
    );

    expect(html).toContain("Loading your workspace");
    expect(html).toContain("route-feedback-skeleton");
    expect(html).not.toContain("workspace content");
  });

  it("renders a Notice Inbox-specific loading skeleton before the news route becomes ready", () => {
    const html = renderToStaticMarkup(
      createElement(WorkspaceNewsNavigationFeedback, { path: "/news" }, createElement("div", null, "notice content")),
    );

    expect(html).toContain("Loading notice inbox");
    expect(html).toContain("route-feedback-skeleton");
    expect(html).not.toContain("notice content");
  });

  it("does not delay unrelated routes", () => {
    const html = renderToStaticMarkup(
      createElement(WorkspaceNewsNavigationFeedback, { path: "/profile" }, createElement("div", null, "profile content")),
    );

    expect(html).toContain("profile content");
    expect(html).not.toContain("route-feedback-skeleton");
  });
});
