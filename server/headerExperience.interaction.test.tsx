// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ navigate: vi.fn() }));
const civicData = vi.hoisted(() => ({
  consultations: [{ id: 1, title: "County budget consultation", slug: "county-budget", verifiedIssuerName: "County Assembly" }],
  notices: [{ id: 2, title: "Public procurement notice", slug: "public-procurement", sourceName: "Public Procurement Authority" }],
  consultationError: false,
  noticeError: false,
}));

vi.mock("wouter", () => ({ useLocation: () => ["/", navigation.navigate] }));
vi.mock("@/hooks/useVoiceNavigation", () => ({ useVoiceNavigation: () => ({ start: vi.fn(), status: "idle", message: "" }) }));
vi.mock("@shared/voiceNavigation", () => ({ hasVoiceNavigationFallback: () => false }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    cipe: { listConsultations: { useQuery: () => ({ data: civicData.consultations, isLoading: false, isError: civicData.consultationError }) } },
    notices: { getHomeNotices: { useQuery: () => ({ data: civicData.notices, isLoading: false, isError: civicData.noticeError }) } },
  },
}));
vi.mock("@/components/ui/button", () => ({ Button: (props: any) => <button {...props} /> }));
vi.mock("@/components/ui/skeleton", () => ({ Skeleton: () => <div data-testid="skeleton" /> }));
vi.mock("@/components/ui/command", () => ({
  CommandDialog: ({ open, children }: any) => open ? <div data-testid="command-dialog">{children}</div> : null,
  CommandInput: ({ onValueChange, ...props }: any) => <input {...props} onChange={(event) => onValueChange(event.target.value)} />,
  CommandList: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ heading, children }: any) => <section aria-label={heading}>{children}</section>,
  CommandItem: ({ children, onSelect }: any) => <button type="button" onClick={onSelect}>{children}</button>,
  CommandSeparator: () => <hr />,
}));

import { GlobalSearchTrigger } from "../client/src/components/AppLayout";
import { useI18n } from "../client/src/lib/i18n";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("GlobalSearchTrigger interactions", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;

  afterEach(async () => {
    await act(async () => root?.unmount());
    container?.remove();
    root = undefined;
    container = undefined;
    navigation.navigate.mockReset();
    civicData.consultationError = false;
    civicData.noticeError = false;
  });

  it("opens, filters, and routes a canonical civic suggestion", async () => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root?.render(<GlobalSearchTrigger />));

    const openButton = container.querySelector('button[aria-label="Open search"]') as HTMLButtonElement;
    await act(async () => openButton.click());
    expect(container.querySelector('[data-testid="command-dialog"]')).not.toBeNull();
    expect(container.textContent).toContain("County budget consultation");
    expect(container.textContent).toContain("Public procurement notice");

    const input = container.querySelector('input[aria-label="Search public participation and public notices"]') as HTMLInputElement;
    await act(async () => {
      const nativeValueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      nativeValueSetter?.call(input, "procurement");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(container.textContent).not.toContain("County budget consultation");
    expect(container.textContent).toContain("Public procurement notice");

    const suggestion = [...container.querySelectorAll("button")].find((button) => button.textContent?.includes("Public procurement notice")) as HTMLButtonElement;
    await act(async () => suggestion.click());
    expect(navigation.navigate).toHaveBeenCalledWith("/notices/public-procurement");
  });

  it("states when an upstream civic source is unavailable without fabricating a suggestion", async () => {
    civicData.consultationError = true;
    civicData.consultations = [];
    civicData.notices = [];
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root?.render(<GlobalSearchTrigger />));

    const openButton = container.querySelector('button[aria-label="Open search"]') as HTMLButtonElement;
    await act(async () => openButton.click());
    expect(container.querySelector('[role="status"]')?.textContent).toContain("temporarily unavailable");
    expect(container.textContent).toContain("No matching civic records found.");
  });
});

function LocaleToggleHarness() {
  const { locale, setLocale } = useI18n();
  return <button type="button" onClick={() => setLocale(locale === "en" ? "sw" : "en")}>{locale}</button>;
}

describe("useI18n locale interactions", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;

  afterEach(async () => {
    await act(async () => root?.unmount());
    container?.remove();
    localStorage.clear();
    root = undefined;
    container = undefined;
  });

  it("updates locale state and persists the selected language without a page reload", async () => {
    localStorage.setItem("haki_locale", "en");
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root?.render(<LocaleToggleHarness />));

    const toggle = container.querySelector("button") as HTMLButtonElement;
    expect(toggle.textContent).toBe("en");
    await act(async () => toggle.click());
    expect(toggle.textContent).toBe("sw");
    expect(localStorage.getItem("haki_locale")).toBe("sw");
  });
});
