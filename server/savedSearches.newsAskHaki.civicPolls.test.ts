import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authState = vi.hoisted(() => ({ isAuthenticated: true, loading: false }));
const platformState = vi.hoisted(() => ({
  savedItems: [] as Array<{ id: string; title: string; url: string; type: "search" | "workflow" | "organisation" | "law" | "article" | "opportunity"; savedAt: string }>,
  searchHistory: ["passport renewal"],
  clearSearchHistory: vi.fn(),
  toggleSaveItem: vi.fn(),
  isItemSaved: vi.fn(() => false),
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
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

import SavedSearches from "../client/src/pages/SavedSearches";
import { filterAndSortSavedItems } from "../client/src/pages/SavedSearches";
import {
  NEWS_ASK_HAKI_HISTORY_LIMIT,
  NEWS_ASK_HAKI_PROMPTS,
  formatNewsAskHakiReply,
  readNewsAskHakiHistory,
} from "../client/src/components/NewsAskHakiDialog";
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

  it("restores valid local Ask HAKI history and safely bounds it for device review", () => {
    const messages = Array.from({ length: NEWS_ASK_HAKI_HISTORY_LIMIT + 2 }, (_, index) => ({
      role: index % 2 === 0 ? "user" : "assistant",
      content: `message ${index}`,
    }));
    const restored = readNewsAskHakiHistory(JSON.stringify([...messages, { role: "system", content: "exclude" }, { invalid: true }]));

    expect(restored).toHaveLength(NEWS_ASK_HAKI_HISTORY_LIMIT);
    expect(restored[0]?.content).toBe("message 2");
    expect(readNewsAskHakiHistory("not json")).toEqual([]);
  });

  it("filters and sorts saved resources by text, type, and saved date", () => {
    const items = [
      { id: "1", title: "Zebra workflow", url: "/workflows/zebra", type: "workflow" as const, savedAt: "2026-08-01T00:00:00.000Z" },
      { id: "2", title: "Alpha search", url: "/search?q=alpha", type: "search" as const, savedAt: "2026-08-03T00:00:00.000Z" },
      { id: "3", title: "County notice", url: "/notices/3", type: "article" as const, savedAt: "2026-08-02T00:00:00.000Z" },
    ];

    expect(filterAndSortSavedItems(items, "", "all", "recent").map((item) => item.id)).toEqual(["2", "3", "1"]);
    expect(filterAndSortSavedItems(items, "", "all", "oldest").map((item) => item.id)).toEqual(["1", "3", "2"]);
    expect(filterAndSortSavedItems(items, "", "all", "title").map((item) => item.id)).toEqual(["2", "3", "1"]);
    expect(filterAndSortSavedItems(items, "search", "search", "recent").map((item) => item.id)).toEqual(["2"]);
  });

  it("wires immediate toast feedback for saving and removing local resources", () => {
    const savedSearchesSource = projectFile("client", "src", "pages", "SavedSearches.tsx");
    expect(savedSearchesSource).toContain('toast.success(isAlreadySaved ? "Saved search removed." : "Search saved to your resources.")');
    expect(savedSearchesSource).toContain('toast.success("Removed from saved resources.")');
  });

  it("restores all five canonical civic-poll schema exports required by the retained migration", () => {
    expect(civicPolls[Symbol.for("drizzle:Name")]).toBe("civic_polls");
    expect(civicPollResponses[Symbol.for("drizzle:Name")]).toBe("civic_poll_responses");
    expect(civicPollReceipts[Symbol.for("drizzle:Name")]).toBe("civic_poll_receipts");
    expect(civicPollAggregates[Symbol.for("drizzle:Name")]).toBe("civic_poll_aggregates");
    expect(civicPollNotificationSubscriptions[Symbol.for("drizzle:Name")]).toBe("civic_poll_notification_subscriptions");
  });
});
