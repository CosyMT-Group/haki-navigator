import React, { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Search,
  MapPin,
  ShieldCheck,
  ChevronRight, 
  Filter,
  ArrowRight,
  Star,
  CheckCircle2,
  Building2,
  Phone,
  Globe,
  X,
  Sparkles,
  Accessibility,
  BarChart3,
  PieChart,
  Activity,
  Award,
  Compass,
  Plus,
  MoreHorizontal,
  Mic
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/contexts/NotificationContext";
import { Bell } from "lucide-react";
import { useVoiceDictation } from "@/hooks/useVoiceDictation";
import { CategoryFilterBar, ActiveFiltersState } from "@/components/CategoryFilterBar";
import { getCategoryFilterDefinition } from "@/lib/categoryFilterMetadata";
import { ECOSYSTEMS, ECOSYSTEM_SECTIONS } from "@/lib/ecosystemIntelligence";
import directoryHeroImage from "@/assets/directory-hero.jpg";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Presentational metadata (icon/color/short display name/explore key) for
// each real ecosystem now comes from the shared ECOSYSTEMS definitions in
// ecosystemIntelligence.ts (keyed by categoryName, which matches the real
// organization_sector_taxonomy top-level label exactly), rather than a
// second, independently-maintained map -- the previous per-page copy is
// exactly what went stale against the database twice before. This is NOT
// the source of truth for which ecosystems exist -- that's the live
// organizations.countBySector query below -- purely how each real ecosystem
// is displayed. A renamed/added ecosystem in the database with no matching
// ECOSYSTEMS entry degrades gracefully to a generic icon.
const ECOSYSTEM_BY_LABEL = new Map(ECOSYSTEMS.map((eco) => [eco.categoryName, eco]));
const FALLBACK_SECTOR_DISPLAY = { icon: Building2, color: "bg-muted text-muted-foreground border-border hover:bg-muted/80" };

// Each card's href carries a real filter/sort param BusinessDirectorySearch.tsx
// actually applies (verified status + one of its four real sort modes) --
// these previously all pointed at the same bare, unfiltered /directory/search
// despite each being labeled "Instant Filter".
const TRENDING_CARDS = [
  { id: "trusted", label: "Most Trusted Organizations", icon: ShieldCheck, color: "bg-emerald-50 text-emerald-700 border-emerald-200", href: "/directory/search?verified=true&sort=rating" },
  { id: "verified", label: "Recently Verified", icon: CheckCircle2, color: "bg-blue-50 text-blue-700 border-blue-200", href: "/directory/search?verified=true&sort=recent" },
  { id: "near", label: "Near You", icon: MapPin, color: "bg-purple-50 text-purple-700 border-purple-200", href: "/directory/search?county=Nairobi" },
  { id: "new", label: "New Organizations", icon: Sparkles, color: "bg-amber-50 text-amber-700 border-amber-200", href: "/directory/search?sort=recent&verified=false" },
];

export default function BusinessDirectory() {
  const [, setLocation] = useLocation();
  const { unreadBusinessCount } = useNotifications();
  const [activeView, setActiveView] = useState<"directory" | "analytics">("directory");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedCounty, setSelectedCounty] = useState("All");
  const [showOnlyVerified, setShowOnlyVerified] = useState(false);
  const [accessibilityOnly, setAccessibilityOnly] = useState(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [activeCategoryKey, setActiveCategoryKey] = useState("government");
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string>>({});

  // Live search-as-you-type for the hero search box -- debounced so every
  // keystroke doesn't fire a request, and only queries the real database
  // once there's enough to search on. Real results only: no fabricated
  // "instant" suggestions.
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(handle);
  }, [search]);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  // Progressive from the very first character -- typing "k" shows every
  // real match starting with/containing "k"; each further keystroke
  // re-queries (debounced) and narrows to a smaller, still-real set. Was
  // gated at length >= 2, which meant a single letter showed nothing.
  const showSearchDropdown = searchFocused && debouncedSearch.length >= 1;
  const voiceSearch = useVoiceDictation((transcript) => {
    setSearch(transcript);
    setSearchFocused(true);
  });
  // Cross-type search (business + government + institution) -- was
  // businesses.searchBusinesses, which only ever reads business_profiles.
  // Real bug this replaces: typing a real government org's name (e.g.
  // "Ministry of Health") showed "No matching organizations found" live,
  // even though pressing Enter and landing on the full Search page DID find
  // it there (that page merges in ckm/institution results separately) --
  // live search silently covered less ground than the page it hands off to,
  // which reads as broken rather than working. organizations.searchOrganizations
  // is the same ranked (exact/prefix/fuzzy/full-text) engine already used by
  // UniversalSearch.tsx, covering all three org types in one query.
  const { data: quickSearchResults, isLoading: quickSearchLoading } = trpc.organizations.searchOrganizations.useQuery(
    { query: debouncedSearch, limit: 6 },
    { enabled: showSearchDropdown }
  );

  const { data: analytics } = trpc.businesses.getEcosystemAnalytics.useQuery();
  const { data: liveStats } = trpc.businesses.getDirectoryLiveStats.useQuery();
  // The 12 real, database-backed canonical sectors (organization_sector_taxonomy)
  // with real descendant-inclusive organization counts -- replaces a
  // hardcoded sector list whose labels no longer matched real data (the
  // Government tile always showed zero because it looked up
  // "Government-owned businesses" while real data used "Government").
  const { data: sectorCounts } = trpc.organizations.countBySector.useQuery();

  const activeFilterCount = (selectedCategory !== "All" ? 1 : 0) + 
                            (selectedCounty !== "All" ? 1 : 0) + 
                            (showOnlyVerified ? 1 : 0) + 
                            (accessibilityOnly ? 1 : 0) + 
                            (minRating > 0 ? 1 : 0);

  const resetFilters = () => {
    setSelectedCategory("All");
    setSelectedCounty("All");
    setShowOnlyVerified(false);
    setAccessibilityOnly(false);
    setMinRating(0);
    setSearch("");
  };

  return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">

        {/* ==========================================
            PHASE 1: ORGANIZATION INTELLIGENCE GATEWAY
            HERO / LANDING SECTION
           ========================================== */}
        <header className="space-y-6">

          {/* Toolbar: module eyebrow (left) + actions (right). Previously a
              second full-size logo lockup duplicating the global app header
              (which already shows the Haki Navigator wordmark and an active
              "Organizations" tab) sat above six identically-styled pill
              buttons -- a view toggle, two secondary nav links, an alert,
              and the primary CTA all fighting for the same visual weight,
              wrapping into a ragged multi-row mess below ~900px. Redesigned
              into one row that degrades in priority order as width shrinks:
              the eyebrow shrinks to an icon-only chip, the two secondary
              links collapse into an overflow menu, and the segmented view
              toggle + primary CTA (the two things a visitor actually needs)
              stay put down to phone width. */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Compass className="w-4 h-4" />
              </div>
              <span className="truncate text-xs font-black tracking-tight text-foreground sm:text-sm">
                Kenya's Organization Intelligence Network
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {/* Gateway / Ecosystem Analytics is real page state (activeView),
                  not two navigation destinations -- styled as one segmented
                  control so that's legible at a glance instead of looking
                  like two more links in the same row as Sector Analytics /
                  All Reports. */}
              <div role="tablist" aria-label="Directory view" className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
                <button
                  role="tab"
                  aria-selected={activeView === "directory"}
                  onClick={() => setActiveView("directory")}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-extrabold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap",
                    activeView === "directory"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Building2 className="w-3 h-3" />
                  Gateway
                </button>
                <button
                  role="tab"
                  aria-selected={activeView === "analytics"}
                  onClick={() => setActiveView("analytics")}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-extrabold uppercase tracking-wide transition-all cursor-pointer whitespace-nowrap",
                    activeView === "analytics"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <BarChart3 className="w-3 h-3" />
                  <span className="hidden sm:inline">Ecosystem Analytics</span>
                  <span className="sm:hidden">Analytics</span>
                </button>
              </div>

              {/* Secondary destination: inline text link from tablet up,
                  collapsed into an overflow menu below that on a phone.
                  "All Reports" (/phase5/intelligence) removed from here --
                  it's an explicitly-labeled "Illustrative Example / Not Yet
                  Verified" design preview of a feature with no real data
                  pipeline (mock chart data that ignores its own filters,
                  fabricated-looking AI summaries) and zero access control,
                  adding no real value to a citizen looking for a real
                  organization. Sector Analytics kept -- same real
                  getEcosystemAnalytics data as the inline Ecosystem
                  Analytics toggle, genuinely public-facing. */}
              <div className="hidden items-center gap-3 px-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground md:flex">
                <Link href="/directory/analytics" className="flex items-center gap-1 hover:text-primary">
                  <PieChart className="w-3.5 h-3.5" />
                  Sector Analytics
                </Link>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    aria-label="More organization intelligence tools"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground cursor-pointer md:hidden"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href="/directory/analytics" className="flex items-center gap-2 cursor-pointer">
                      <PieChart className="w-3.5 h-3.5" />
                      Sector Analytics
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Announcements: an alert, not a navigation destination -- an
                  icon button with an unread badge reads correctly as that at
                  every width, instead of a full-width "ANNOUNCEMENTS" pill
                  competing with Register Organization for the primary-action
                  slot on the right edge. */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href="/notices?tab=business"
                    aria-label="Announcements"
                    className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-amber-300 bg-card text-amber-600 hover:border-amber-400 dark:border-amber-900 dark:text-amber-400 dark:hover:border-amber-700"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {unreadBusinessCount > 0 && (
                      <span className="absolute -right-1 -top-1 inline-flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-black text-white">
                        {unreadBusinessCount}
                      </span>
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent>Announcements</TooltipContent>
              </Tooltip>

              {/* The one true primary CTA in this row -- real, database
                  -connected (businesses.registerOrganization). */}
              <Link
                href="/organizations/register"
                className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-primary bg-primary px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-primary-foreground shadow-xs hover:bg-primary/90"
              >
                <Plus className="w-3 h-3" />
                <span className="hidden sm:inline">Register Organization</span>
                <span className="sm:hidden">Register</span>
              </Link>
            </div>
          </div>

          {/* Two-column hero: copy + live search (left), real organization
              photography (right, cropped from the approved reference design). */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-center">
            <div className="space-y-5">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-foreground leading-tight">
                Understand the organizations that shape Kenya
              </h1>
              <p className="text-primary text-sm sm:text-base font-bold tracking-wide">
                Discover. Understand. Engage.
              </p>
              <p className="text-muted-foreground text-xs sm:text-sm max-w-lg">
                Search real organizations across government, business and civil society — by sector, service or location.
              </p>

              {/* Premium Search Experience -- live, database-backed
                  search-as-you-type (now from the first character, so typing
                  "k" shows every real match, and each further keystroke
                  re-filters to a narrower, still-real set -- never a cached
                  stale list). Voice dictation via useVoiceDictation (same
                  on-device SpeechRecognition pattern as AppLayout's global
                  voice navigation, transcript goes into the search box, never
                  routed or persisted). Real results only: shown below the
                  box as the user types, distinct from pressing Enter (which
                  goes to the full search page). No fake/instant suggestions. */}
              <div className="space-y-2 pt-1" ref={searchBoxRef}>
                <div className={cn(
                  "relative group rounded-2xl transition-all",
                  searchFocused ? "ring-2 ring-primary/40 shadow-xl shadow-primary/10" : "shadow-lg"
                )}>
                  {/* Soft gradient wash behind the bar -- the "very
                      beautiful" ask, kept subtle and on-brand (forest-green
                      hue family, same as .gradient-text) rather than a loud
                      new accent color. */}
                  <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-r from-primary/15 via-transparent to-amber-400/10 opacity-70" aria-hidden="true" />
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
                  <Input
                    placeholder="Search organizations, sectors, services, counties..."
                    className="relative h-16 pl-14 pr-24 bg-card text-foreground placeholder:text-muted-foreground rounded-2xl text-base font-medium border border-border focus-visible:ring-0 focus-visible:border-primary transition-all"
                    value={search}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && search.trim()) {
                        setSearchFocused(false);
                        setLocation(`/directory/search?q=${encodeURIComponent(search.trim())}`);
                      }
                      if (e.key === "Escape") setSearchFocused(false);
                    }}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
                    {search && (
                      <button
                        onClick={() => setSearch("")}
                        aria-label="Clear search"
                        className="p-2 text-muted-foreground hover:text-foreground rounded-full"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => voiceSearch.start()}
                      aria-label="Search by voice"
                      aria-describedby="hub-voice-search-status"
                      className={cn(
                        "p-2.5 rounded-full transition-colors",
                        voiceSearch.status === "listening" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                      )}
                    >
                      <Mic className={cn("w-4.5 h-4.5", voiceSearch.status === "listening" && "animate-pulse")} />
                    </button>
                  </div>
                  <span id="hub-voice-search-status" className="sr-only" aria-live="polite">{voiceSearch.message}</span>
                  {(voiceSearch.status === "unsupported" || voiceSearch.status === "error") && (
                    <p role="status" className="absolute right-0 top-full mt-2 z-30 w-72 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950 shadow-md dark:border-amber-900 dark:bg-amber-950/80 dark:text-amber-100">
                      {voiceSearch.message}
                    </p>
                  )}

                  {/* Live results dropdown */}
                  {showSearchDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-card rounded-2xl shadow-2xl border border-border overflow-hidden z-20 text-left">
                      {quickSearchLoading ? (
                        <div className="p-5 text-center text-xs font-semibold text-muted-foreground">Searching…</div>
                      ) : quickSearchResults && quickSearchResults.length > 0 ? (
                        <>
                          <div className="max-h-96 overflow-y-auto divide-y divide-border">
                            {quickSearchResults.map((org) => (
                              <Link
                                key={org.organizationId}
                                href={org.href ?? "#"}
                                onClick={() => setSearchFocused(false)}
                                className="flex items-center gap-3 p-3.5 hover:bg-muted transition-colors"
                              >
                                <div className="w-10 h-10 rounded-xl bg-muted border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                                  <Building2 className="w-4.5 h-4.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span className="text-sm font-bold text-foreground break-words block">{org.name}</span>
                                  <div className="text-[11px] text-muted-foreground font-medium truncate">
                                    <span className="capitalize">{org.kind}</span>
                                    {org.matchedOn && ` • matched on ${org.matchedOn.type}: "${org.matchedOn.text}"`}
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                              </Link>
                            ))}
                          </div>
                          <button
                            onClick={() => {
                              setSearchFocused(false);
                              setLocation(`/directory/search?q=${encodeURIComponent(search.trim())}`);
                            }}
                            className="w-full p-3 text-xs font-bold uppercase tracking-wider text-primary hover:bg-primary/10 transition-colors border-t border-border"
                          >
                            See all results for "{debouncedSearch}"
                          </button>
                        </>
                      ) : (
                        <div className="p-6 text-center space-y-1">
                          <p className="text-sm font-bold text-foreground">No matching organizations found.</p>
                          <p className="text-xs text-muted-foreground">Try a different name, sector or county.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground font-medium px-2 flex items-center justify-between">
                  <span>Search by organization name, sector, service or county</span>
                  {activeFilterCount > 0 && (
                    <button onClick={resetFilters} className="text-primary hover:underline font-bold">
                      Clear Filters ({activeFilterCount})
                    </button>
                  )}
                </p>
              </div>
            </div>

            {/* Real organization photography, cropped from the approved
                reference design -- not a stock/generic image search. */}
            <div className="hidden lg:block rounded-3xl overflow-hidden shadow-xl">
              <img
                src={directoryHeroImage}
                alt="People engaging with organizations across sectors in Kenya"
                className="w-full h-full object-cover"
                fetchPriority="high"
              />
            </div>
          </div>

          {/* Live stats bar -- every number is a direct database count
              (businesses.getDirectoryLiveStats), never a placeholder.
              Hidden individually while still loading rather than flashing
              a fake "0". County coverage was dropped from this bar (a
              static geographic constant badged "Live" implied more than it
              meant); Verified Organizations replaces it with a real,
              current, meaningful count instead. A 2-column grid of 5 items
              leaves a lone orphaned tile on its own row on phones -- a
              horizontally swipeable strip below sm reads as one intentional
              row instead, snapping back to a full grid once there's room. */}
          <div className="no-scrollbar flex snap-x gap-4 overflow-x-auto p-4 sm:grid sm:grid-cols-6 sm:overflow-visible sm:p-5 bg-card rounded-2xl border border-border shadow-sm">
            <div className="flex shrink-0 snap-start items-center gap-2.5 min-w-[8rem] sm:min-w-0 sm:shrink">
              <Building2 className="w-5 h-5 text-primary shrink-0" />
              <div>
                <div className="text-lg font-black text-foreground leading-tight">
                  {liveStats ? liveStats.totalOrganizations?.toLocaleString() ?? "—" : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                  Organizations
                  {liveStats && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 snap-start items-center gap-2.5 min-w-[8rem] sm:min-w-0 sm:shrink">
              <PieChart className="w-5 h-5 text-primary shrink-0" />
              <div>
                <div className="text-lg font-black text-foreground leading-tight">
                  {liveStats ? liveStats.totalSectors?.toLocaleString() ?? "—" : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                  Sectors
                  {liveStats && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 snap-start items-center gap-2.5 min-w-[8rem] sm:min-w-0 sm:shrink">
              <Award className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <div className="text-lg font-black text-foreground leading-tight">
                  {liveStats ? liveStats.totalServices?.toLocaleString() ?? "—" : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                  Services
                  {liveStats && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 snap-start items-center gap-2.5 min-w-[8rem] sm:min-w-0 sm:shrink">
              <Activity className="w-5 h-5 text-primary shrink-0" />
              <div>
                <div className="text-lg font-black text-foreground leading-tight">Live</div>
                <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                  Intelligence
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
              </div>
            </div>
            <div className="flex shrink-0 snap-start items-center gap-2.5 min-w-[8rem] sm:min-w-0 sm:shrink">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <div className="text-lg font-black text-foreground leading-tight">
                  {liveStats ? liveStats.totalVerified?.toLocaleString() ?? "—" : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                  Verified
                  {liveStats && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
            {/* Counties Covered -- the one stat the old "Organization
                Universe" section below had that wasn't already shown
                somewhere else on this page (see that section's removal
                comment). Sourced from the same real analytics query,
                just surfaced here instead. */}
            <div className="flex shrink-0 snap-start items-center gap-2.5 min-w-[8rem] sm:min-w-0 sm:shrink">
              <MapPin className="w-5 h-5 text-primary shrink-0" />
              <div>
                <div className="text-lg font-black text-foreground leading-tight">
                  {analytics ? Object.keys(analytics.countyCounts).length.toLocaleString() : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                  Counties
                  {analytics && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
          </div>
        </header>

        {activeView === "analytics" ? (
          /* ECOSYSTEM ANALYTICS VIEW */
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Top Stat Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-border shadow-sm rounded-3xl p-6 bg-card space-y-2">
                <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">Total Intelligence Profiles</span>
                <div className="text-3xl font-black text-foreground">{analytics ? analytics.totalOrganizations.toLocaleString() : "—"}</div>
                <p className="text-xs text-muted-foreground font-semibold">Verified commercial & public entities</p>
              </Card>

              <Card className="border-border shadow-sm rounded-3xl p-6 bg-card space-y-2">
                <span className="text-[10px] font-black uppercase text-primary tracking-wider">Verified State & Corporate Badges</span>
                <div className="text-3xl font-black text-primary">{analytics ? analytics.totalVerified.toLocaleString() : "—"}</div>
                <p className="text-xs text-primary/70 font-semibold">100% verified regulatory status</p>
              </Card>

              {/* Stage 3 civic-integrity fix: avgResolutionRate/digitalMaturityBenchmark
                  are honestly returned as null by the backend (no live tracking
                  infrastructure exists for either yet) -- this used to substitute a
                  specific, plausible-looking fake value ("94.8%", "Level 4.2 High")
                  whenever the real value was falsy, indistinguishable from real data. */}
              <Card className="border-border shadow-sm rounded-3xl p-6 bg-card space-y-2">
                <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">Avg Ecosystem Resolution Rate</span>
                <div className="text-3xl font-black text-emerald-700">{analytics?.avgResolutionRate ?? "Not yet tracked"}</div>
                <p className="text-xs text-emerald-900/70 font-semibold">First-contact customer resolution</p>
              </Card>

              <Card className="border-border shadow-sm rounded-3xl p-6 bg-card space-y-2">
                <span className="text-[10px] font-black uppercase text-amber-600 tracking-wider">Digital Maturity Index</span>
                <div className="text-xl font-black text-amber-700 truncate">{analytics?.digitalMaturityBenchmark ?? "Not yet tracked"}</div>
                <p className="text-xs text-amber-900/70 font-semibold">Self-service digital readiness</p>
              </Card>
            </div>

            {/* Top Trusted Leaderboard */}
            <Card className="border-border shadow-sm rounded-3xl bg-card overflow-hidden">
              <div className="p-6 border-b border-border flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black uppercase text-foreground tracking-tight flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    Top Trusted Organizations Leaderboard
                  </h3>
                  <p className="text-xs text-muted-foreground">Ranked by CSAT ratings, verified regulatory licenses, and customer experience</p>
                </div>
              </div>
              {(analytics?.topTrusted || []).length > 0 ? (
                <div className="divide-y divide-border">
                  {(analytics?.topTrusted || []).map((org, index) => (
                    <div key={org.id} className="p-4 sm:p-6 flex items-center justify-between gap-4 hover:bg-muted transition-colors">
                      <div className="flex items-center gap-4">
                        <span className="w-8 h-8 rounded-full bg-muted text-foreground font-black text-sm flex items-center justify-center shrink-0">
                          #{index + 1}
                        </span>
                        <div className="space-y-0.5">
                          <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            {org.name}
                            {org.verificationStatus === "verified" && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                          </h4>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Badge variant="secondary" className="text-[9px] font-bold uppercase">{org.category}</Badge>
                            <span>{org.county}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-sm font-black text-amber-600 flex items-center justify-end gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            {(org.rating || 0).toFixed(1)}
                          </span>
                          <span className="text-[10px] text-muted-foreground block">{org.reviewCount} reviews</span>
                        </div>
                        <Button asChild size="sm" variant="outline" className="font-bold uppercase tracking-wider text-xs rounded-xl">
                          <Link href={`/directory/${org.slug}`}>View Profile</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center space-y-1">
                  <p className="text-sm font-bold text-foreground">No customer-reviewed organizations yet</p>
                  <p className="text-xs text-muted-foreground">This leaderboard fills in as real HAKI users leave verified reviews on organization profiles.</p>
                </div>
              )}
            </Card>
          </div>
        ) : (
          /* REGULAR DIRECTORY & EXPLORE GATEWAY CONTENT */
          <div className="space-y-8">

            {/* ==========================================
                4. EXPLORE BY ECOSYSTEM
               ========================================== */}
            <section className="space-y-5">
              <div>
                <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                  EXPLORE BY ECOSYSTEM
                </h2>
                <p className="text-sm font-extrabold text-foreground">
                  Navigate Kenya's 27 Organization Ecosystems
                </p>
              </div>

              {/* Ecosystem cards, grouped into the 6 real UI sections from
                  the MASTER KENYA ORGANIZATION & ECOSYSTEM CLASSIFICATION
                  spec. The 28 ecosystems themselves come from ECOSYSTEMS
                  (ecosystemIntelligence.ts); each tile's count is the real,
                  live, descendant-inclusive number of organizations under
                  that ecosystem's real top-level taxonomy node
                  (organizations.countBySector), never a decorative
                  placeholder. Hidden while the query is still loading
                  rather than flashing a fake "0". An ecosystem with zero
                  organizations still renders (an honest zero), it just
                  isn't hidden or fabricated. */}
              {ECOSYSTEM_SECTIONS.map((section) => {
                const ecosInSection = ECOSYSTEMS.filter((eco) => eco.section === section);
                return (
                  <div key={section} className="space-y-2.5">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">
                      {section}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {ecosInSection.map((eco) => {
                        const sector = (sectorCounts ?? []).find((s) => s.label === eco.categoryName);
                        if (!sectorCounts) return null;
                        const Icon = eco.icon;
                        const isSelected = selectedCategory === eco.categoryName;
                        const count = sector?.count ?? 0;

                        return (
                          <Link
                            key={eco.key}
                            href={`/directory/explore?ecosystem=${eco.key}`}
                            className={cn(
                              "p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer group hover:scale-[1.02]",
                              isSelected
                                ? "bg-primary text-primary-foreground border-primary shadow-md ring-2 ring-primary/20"
                                : "bg-card border-border text-foreground hover:border-primary/30 shadow-sm"
                            )}
                          >
                            <div className={cn(
                              "w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                              isSelected ? "bg-primary-foreground/10 text-primary-foreground" : eco.color
                            )}>
                              <Icon className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-extrabold tracking-tight line-clamp-2" title={eco.name}>
                              {eco.displayName}
                            </span>
                            <span className={cn(
                              "text-[10px] font-bold tracking-tight",
                              isSelected ? "text-primary-foreground/70" : "text-muted-foreground"
                            )}>
                              {count.toLocaleString()} {count === 1 ? "organization" : "organizations"}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Defensive fallback: any real top-level ecosystem the
                  database returns that doesn't match one of the 28 known
                  ECOSYSTEMS entries (e.g. a future ecosystem renamed/added
                  in the taxonomy before this file is updated to match)
                  still renders here with a generic icon, rather than
                  silently vanishing from the page -- the exact "counted but
                  not visible" bug class this project has hit before. */}
              {(() => {
                const unmapped = (sectorCounts ?? []).filter((s) => !ECOSYSTEM_BY_LABEL.has(s.label));
                if (unmapped.length === 0) return null;
                return (
                  <div className="space-y-2.5">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">
                      Other
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {unmapped.map((sector) => {
                        const Icon = FALLBACK_SECTOR_DISPLAY.icon;
                        const ecosystemKey = sector.label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                        return (
                          <Link
                            key={sector.label}
                            href={`/directory/explore?ecosystem=${ecosystemKey}`}
                            className="p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer group hover:scale-[1.02] bg-card border-border text-foreground hover:border-primary/30 shadow-sm"
                          >
                            <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110", FALLBACK_SECTOR_DISPLAY.color)}>
                              <Icon className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-extrabold tracking-tight line-clamp-2">{sector.label}</span>
                            <span className="text-[10px] font-bold tracking-tight text-muted-foreground">
                              {sector.count.toLocaleString()} {sector.count === 1 ? "organization" : "organizations"}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </section>

            {/* ==========================================
                5. TRENDING NOW
               ========================================== */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    TRENDING NOW
                  </h2>
                  <p className="text-sm font-extrabold text-foreground">
                    Popular Organization Filters & Curated Lists
                  </p>
                </div>
                <Link
                  href="/directory/search"
                  className="text-xs font-bold text-primary hover:text-primary/80 flex items-center gap-1 uppercase tracking-wider"
                >
                  View All
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Scrollable / Grid Quick Action Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {TRENDING_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.id}
                      href={card.href}
                      className={cn(
                        "p-4 rounded-2xl border flex items-center gap-3 transition-all cursor-pointer text-left hover:shadow-md hover:scale-[1.01]",
                        card.color
                      )}
                    >
                      {/* Fixed white overlay, not bg-card -- sits on the permanently-light
                          categorical card background (card.color), which doesn't invert
                          for dark mode, same as the sector palette below. */}
                      <div className="w-10 h-10 rounded-xl bg-white/80 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-xs">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-extrabold block leading-tight">
                          {card.label}
                        </span>
                        <span className="text-[10px] opacity-80 uppercase tracking-wider font-semibold">Instant Filter</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

          </div>
        )}
        {/* "Organization Universe" (8 stat tiles + an "Explore All
            Statistics" button) removed entirely -- it was pure repetition,
            not a second source of information: Organizations Indexed and
            Verified Organizations already duplicate the hero stats bar
            above; Public Institutions, NGOs, Healthcare Facilities, and
            Educational Institutions duplicate real counts already shown
            (with icons and working links) on the Explore by Sector cards
            directly above it. Its one non-duplicate figure, Counties
            Covered, now lives in the hero stats bar instead. Its button
            was a second, redundant path to the exact same Ecosystem
            Analytics view the Gateway/Analytics toggle at the top of the
            page already provides. */}
	      </div>
	  );
}
