import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authState = vi.hoisted(() => ({ isAuthenticated: true, loading: false }));
const platformState = vi.hoisted(() => ({
  savedItems: [],
  searchHistory: ["passport renewal"],
  clearSearchHistory: vi.fn(),
  toggleSaveItem: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => authState }));
vi.mock("@/const", () => ({ getLoginUrl: () => "/api/oauth/login" }));
vi.mock("@/contexts/UserPlatformContext", () => ({ useUserPlatform: () => platformState }));
vi.mock("@/components/AppLayout", () => ({ default: ({ children }: { children: ReactNode }) => createElement("div", { "data-layout": "app" }, children) }));
vi.mock("@/components/ui/button", () => ({ Button: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => createElement("button", props, children) }));
vi.mock("@/components/ui/card", () => ({
  Card: ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => createElement("div", props, children),
  CardContent: ({ children, ...props }: HTMLAttributes<HTMLDivElement>) => createElement("div", props, children),
}));
vi.mock("wouter", () => ({ Link: ({ children, href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => createElement("a", { href, ...props }, children) }));
vi.mock("@/components/AIChatBox", () => ({ AIChatBox: () => createElement("div", null, "Ask HAKI chat") }));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  DialogContent: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  DialogDescription: ({ children }: { children: ReactNode }) => createElement("p", null, children),
  DialogHeader: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  DialogTitle: ({ children }: { children: ReactNode }) => createElement("h2", null, children),
}));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ humanIntent: { suggestIntents: { fetch: vi.fn() } } }) } }));

import SavedSearches from "../client/src/pages/SavedSearches";
import { NEWS_ASK_HAKI_PROMPTS, formatNewsAskHakiReply } from "../client/src/components/NewsAskHakiDialog";
import {
  civicPollAggregates,
  civicPollNotificationSubscriptions,
  civicPollReceipts,
  civicPollResponses,
  civicPolls,
} from "../drizzle/schema";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

describe("Saved Searches, news Ask HAKI, and civic-poll type restoration", () => {
  beforeEach(() => {
    authState.isAuthenticated = true;
    authState.loading = false;
    platformState.searchHistory = ["passport renewal"];
    platformState.savedItems = [];
  });

  it("registers Saved Searches and retains the workspace and header entry points", () => {
    const appSource = projectFile("client", "src", "App.tsx");
    const workspaceSource = projectFile("client", "src", "pages", "Workspace.tsx");
    const layoutSource = projectFile("client", "src", "components", "AppLayout.tsx");

    expect(appSource).toContain('<Route path="/saved" component={SavedSearches} />');
    expect(workspaceSource).toContain('href: "/saved"');
    expect(layoutSource).toContain('<Link href="/saved">');
  });

  it("mounts local recent searches for an authenticated user", () => {
    const html = renderToStaticMarkup(createElement(SavedSearches));

    expect(html).toContain("Saved Searches");
    expect(html).toContain("passport renewal");
    expect(html).toContain('href="/search?q=passport%20renewal"');
    expect(html).toContain("Device-only for now.");
  });

  it("keeps Saved Searches behind the existing sign-in gate for anonymous visitors", () => {
    authState.isAuthenticated = false;
    const html = renderToStaticMarkup(createElement(SavedSearches));

    expect(html).toContain("Sign in to continue");
    expect(html).not.toContain("passport renewal");
  });

  it("provides notice-specific Ask HAKI prompts and safe journey guidance", () => {
    expect(NEWS_ASK_HAKI_PROMPTS).toHaveLength(3);
    expect(NEWS_ASK_HAKI_PROMPTS.join(" ")).toContain("official public notice");
    expect(formatNewsAskHakiReply([{ label: "Passport renewal", category: "Identity", description: "Prepare your renewal requirements." }])).toContain("Passport renewal");
    expect(formatNewsAskHakiReply([])).toContain("Check the notice issuer");
  });

  it("restores all five canonical civic-poll schema exports required by the retained migration", () => {
    expect(civicPolls[Symbol.for("drizzle:Name")]).toBe("civic_polls");
    expect(civicPollResponses[Symbol.for("drizzle:Name")]).toBe("civic_poll_responses");
    expect(civicPollReceipts[Symbol.for("drizzle:Name")]).toBe("civic_poll_receipts");
    expect(civicPollAggregates[Symbol.for("drizzle:Name")]).toBe("civic_poll_aggregates");
    expect(civicPollNotificationSubscriptions[Symbol.for("drizzle:Name")]).toBe("civic_poll_notification_subscriptions");
  });
});
