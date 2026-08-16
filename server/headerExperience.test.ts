import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../client/src/lib/i18n";
import { buildCivicSearchSuggestions, filterCivicSearchSuggestions } from "../client/src/lib/civicSearchSuggestions";

const projectFile = (...parts: string[]) =>
  readFileSync(resolve(process.cwd(), ...parts), "utf8");

describe("header experience refinements", () => {
  const appLayoutSource = projectFile("client", "src", "components", "AppLayout.tsx");
  const i18nSource = projectFile("client", "src", "lib", "i18n.ts");

  it("provides English and Swahili labels for each prioritized civic navigation destination", () => {
    expect(translate("nav.home", "sw")).toBe("Nyumbani");
    expect(translate("nav.participation", "sw")).toBe("Ushiriki wa Umma");
    expect(translate("nav.notices", "sw")).toBe("Matangazo");
    expect(translate("nav.directory", "sw")).toBe("Orodha ya Biashara");
    expect(translate("nav.opportunities", "sw")).toBe("Fursa");
  });

  it("persists locale changes without reloading the application", () => {
    expect(i18nSource).toContain('localStorage.setItem(LOCALE_KEY, locale)');
    expect(i18nSource).toContain('new CustomEvent<SupportedLocale>("haki:locale-change"');
    expect(appLayoutSource).toContain('const { locale, setLocale, t } = useI18n();');
    expect(appLayoutSource).toContain('onClick={() => setLocale("en")}');
    expect(appLayoutSource).toContain('onClick={() => setLocale("sw")}');
    expect(appLayoutSource).toContain('onClick={() => setLocale(locale === "en" ? "sw" : "en")}');
    expect(appLayoutSource).not.toContain("window.location.reload()");
  });

  it("renders an accessible, animated active-page underline for the prioritized navigation", () => {
    expect(appLayoutSource).toContain('aria-current={active ? "page" : undefined}');
    expect(appLayoutSource).toContain("after:scale-x-100");
    expect(appLayoutSource).toContain("after:scale-x-0");
    expect(appLayoutSource).toContain('"/cipe", label: "Public Participation"');
    expect(appLayoutSource).toContain('"/notices", label: "Notices"');
    expect(appLayoutSource).toContain('"/directory", label: "Business Directory"');
  });

  it("opens a command-modal search with canonical participation and notices suggestions", () => {
    expect(appLayoutSource).toContain("CommandDialog");
    expect(appLayoutSource).toContain("trpc.cipe.listConsultations.useQuery({})");
    expect(appLayoutSource).toContain("trpc.notices.getHomeNotices.useQuery({ includeHistory: true })");
    expect(appLayoutSource).toContain('heading="Public Participation"');
    expect(appLayoutSource).toContain('heading="Notices"');
    expect(appLayoutSource).toContain("selectSuggestion");
    expect(appLayoutSource).toContain("/search?q=${encodeURIComponent(query.trim())}");
    expect(appLayoutSource).toContain("Some live civic suggestions are temporarily unavailable");
  });

  it("filters only usable database records and preserves their canonical destinations", () => {
    const suggestions = buildCivicSearchSuggestions(
      [
        { id: 1, title: "County budget consultation", slug: "county-budget", verifiedIssuerName: "County Assembly" },
        { id: 2, title: "Incomplete record" },
      ],
      [{ id: 3, title: "Public procurement notice", slug: "public-procurement", sourceName: "Public Procurement Authority" }]
    );

    expect(suggestions).toEqual([
      expect.objectContaining({ href: "/cipe/county-budget", group: "participation" }),
      expect.objectContaining({ href: "/notices/public-procurement", group: "notices" }),
    ]);
    expect(filterCivicSearchSuggestions(suggestions, "procurement")).toEqual([
      expect.objectContaining({ href: "/notices/public-procurement" }),
    ]);
    expect(filterCivicSearchSuggestions(suggestions, "missing")).toEqual([]);
  });
});
