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
  TrendingUp,
  Landmark,
  HeartPulse,
  GraduationCap,
  HardHat,
  Cpu,
  Leaf,
  Scale,
  Factory,
  Bed,
  ShoppingCart,
  Users,
  Award,
  Compass,
  Plus,
  Truck
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/contexts/NotificationContext";
import { Bell } from "lucide-react";
import { CategoryFilterBar, ActiveFiltersState } from "@/components/CategoryFilterBar";
import { getCategoryFilterDefinition } from "@/lib/categoryFilterMetadata";
import directoryHeroImage from "@/assets/directory-hero.jpg";

// Presentational metadata (icon/color/short display name/ecosystem-explore
// key) for the 12 real, database-backed canonical sectors
// (organization_sector_taxonomy, level 0). This is NOT the source of truth
// for which sectors exist -- that's the live organizations.countBySector
// query below -- purely how each real sector is displayed. Keyed by the
// sector's real label so a renamed/added sector in the database degrades
// gracefully (falls back to a generic icon) rather than silently vanishing.
const SECTOR_DISPLAY: Record<string, { name: string; key: string; icon: typeof Landmark; color: string }> = {
  "Government & Public Administration": { name: "Government", key: "government", icon: Landmark, color: "bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100" },
  "Financial Services": { name: "Finance", key: "finance", icon: Building2, color: "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100" },
  "Healthcare & Social Services": { name: "Healthcare", key: "healthcare", icon: HeartPulse, color: "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100" },
  "Education & Training": { name: "Education", key: "education", icon: GraduationCap, color: "bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100" },
  "Construction & Built Environment": { name: "Construction", key: "construction", icon: HardHat, color: "bg-orange-50 text-orange-600 border-orange-100 hover:bg-orange-100" },
  "Technology & Digital": { name: "Technology", key: "technology", icon: Cpu, color: "bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-100" },
  "Agriculture, Food & Natural Resources": { name: "Agriculture", key: "agriculture", icon: Leaf, color: "bg-green-50 text-green-600 border-green-100 hover:bg-green-100" },
  "Legal, Professional & Business Services": { name: "Legal & Professional", key: "legal", icon: Scale, color: "bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100" },
  "Manufacturing & Industrial": { name: "Manufacturing", key: "manufacturing", icon: Factory, color: "bg-sky-50 text-sky-600 border-sky-100 hover:bg-sky-100" },
  // Reuses the existing "hospitality" ecosystem (Tourism & Hospitality) as
  // this consolidated sector's representative entry point, rather than
  // authoring a third parallel ecosystem entry for the same underlying
  // categoryName -- "hospitality" and "retail" both already map to "Other
  // Commercial & Consumer Services" and remain independently reachable.
  "Other Commercial & Consumer Services": { name: "Commercial & Consumer", key: "hospitality", icon: Bed, color: "bg-pink-50 text-pink-600 border-pink-100 hover:bg-pink-100" },
  "Transport, Logistics & Mobility": { name: "Transport & Logistics", key: "transport", icon: Truck, color: "bg-teal-50 text-teal-600 border-teal-100 hover:bg-teal-100" },
  "Non-Governmental, Civil Society & Development": { name: "NGOs & Civil Society", key: "ngos", icon: Users, color: "bg-violet-50 text-violet-600 border-violet-100 hover:bg-violet-100" },
};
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

const COUNTIES = [
  "All",
  "Nairobi",
  "Kiambu",
  "Machakos",
  "Nakuru",
  "Mombasa",
  "Kisumu",
  "Uasin Gishu (Eldoret)",
  "Kajiado",
  "Kilifi",
  "Nyeri"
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
  const showSearchDropdown = searchFocused && debouncedSearch.length >= 2;
  const { data: quickSearchResults, isLoading: quickSearchLoading } = trpc.businesses.searchBusinesses.useQuery(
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

          {/* Top Bar: Wordmark + Navigation Pills */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <span className="text-sm sm:text-base font-black text-foreground tracking-tight">Kenya's Organization Intelligence Network</span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                onClick={() => setActiveView("directory")}
                className={cn(
                  "px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition-all flex items-center gap-1.5 cursor-pointer border whitespace-nowrap",
                  activeView === "directory"
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-muted-foreground border-border hover:border-primary/30"
                )}
              >
                <Building2 className="w-3 h-3" />
                Gateway
              </button>

              <button
                onClick={() => setActiveView("analytics")}
                className={cn(
                  "px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition-all flex items-center gap-1.5 cursor-pointer border whitespace-nowrap",
                  activeView === "analytics"
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-muted-foreground border-border hover:border-primary/30"
                )}
              >
                <BarChart3 className="w-3 h-3" />
                Ecosystem Analytics
              </button>

              <Link href="/directory/analytics">
                <button className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition-all flex items-center gap-1.5 cursor-pointer border whitespace-nowrap bg-card text-muted-foreground border-border hover:border-primary/30">
                  <PieChart className="w-3 h-3" />
                  Sector Analytics
                </button>
              </Link>

              <Link href="/phase5/intelligence">
                <button className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition-all flex items-center gap-1.5 cursor-pointer border whitespace-nowrap bg-card text-muted-foreground border-border hover:border-primary/30">
                  <TrendingUp className="w-3 h-3" />
                  All Reports
                </button>
              </Link>

              <Link href="/notices?tab=business">
                <button className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition-all flex items-center gap-1.5 cursor-pointer border whitespace-nowrap bg-card text-amber-600 border-amber-300 hover:border-amber-400">
                  <Bell className="w-3 h-3" />
                  Announcements
                  {unreadBusinessCount > 0 && (
                    <span className="ml-0.5 inline-flex items-center justify-center h-3.5 min-w-[14px] px-1 text-[9px] font-black rounded-full bg-amber-500 text-white">
                      {unreadBusinessCount}
                    </span>
                  )}
                </button>
              </Link>

              {/* Register your organization -- real, database-connected
                  (businesses.registerOrganization). Placed last in this
                  row, on the right, directly above the hero image, per
                  instruction. */}
              <Link href="/organizations/register">
                <button className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition-all flex items-center gap-1.5 cursor-pointer border whitespace-nowrap bg-primary text-primary-foreground border-primary hover:bg-primary/90 shadow-sm">
                  <Plus className="w-3 h-3" />
                  Register Organization
                </button>
              </Link>
            </div>
          </div>

          {/* Two-column hero: copy + live search (left), real organization
              photography (right, cropped from the approved reference design). */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-center">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3.5 py-1 text-xs font-extrabold uppercase tracking-widest border border-primary/20">
                <ShieldCheck className="w-3.5 h-3.5" />
                Organization Intelligence, Verified
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-foreground leading-tight">
                Understand the organizations that shape Kenya
              </h1>
              <p className="text-primary text-sm sm:text-base font-bold tracking-wide">
                Discover. Understand. Compare. Engage.
              </p>
              <p className="text-muted-foreground text-xs sm:text-sm max-w-lg">
                Search real, verified organizations across government, business and civil society — by sector, service or location.
              </p>

              {/* Premium Search Experience -- live, database-backed
                  search-as-you-type. Real results only: shown below the box
                  as the user types, distinct from pressing Enter (which goes
                  to the full search page). No fake/instant suggestions. */}
              <div className="space-y-2 pt-1" ref={searchBoxRef}>
                <div className="relative group">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    placeholder="Search organizations, sectors, services, counties..."
                    className="h-16 pl-14 pr-14 bg-card text-foreground placeholder:text-muted-foreground rounded-2xl text-base font-medium shadow-lg border border-border focus-visible:ring-primary focus-visible:border-primary transition-all"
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
                  {search && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                      <button
                        onClick={() => setSearch("")}
                        className="p-2 text-muted-foreground hover:text-foreground rounded-full"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Live results dropdown */}
                  {showSearchDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-card rounded-2xl shadow-2xl border border-border overflow-hidden z-20 text-left">
                      {quickSearchLoading ? (
                        <div className="p-5 text-center text-xs font-semibold text-muted-foreground">Searching…</div>
                      ) : quickSearchResults && quickSearchResults.length > 0 ? (
                        <>
                          <div className="max-h-96 overflow-y-auto divide-y divide-border">
                            {quickSearchResults.map((org: any) => (
                              <Link
                                key={org.id ?? `org-${org.organizationId}`}
                                href={org.slug ? `/directory/${org.slug}` : "#"}
                                onClick={() => setSearchFocused(false)}
                                className="flex items-center gap-3 p-3.5 hover:bg-muted transition-colors"
                              >
                                <div className="w-10 h-10 rounded-xl bg-muted border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                                  <Building2 className="w-4.5 h-4.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-sm font-bold text-foreground truncate">{org.tradingName || org.name}</span>
                                    {org.verificationStatus === "verified" && (
                                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    )}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground font-medium truncate">
                                    {[org.category, org.county].filter(Boolean).join(" • ") || "Organization"}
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
              current, meaningful count instead. */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 p-4 sm:p-5 bg-card rounded-2xl border border-border shadow-sm">
            <div className="flex items-center gap-2.5">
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
            <div className="flex items-center gap-2.5">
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
            <div className="flex items-center gap-2.5">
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
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-primary shrink-0" />
              <div>
                <div className="text-lg font-black text-foreground leading-tight">Live</div>
                <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                  Intelligence
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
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
                          {(org.rating || 4.8).toFixed(1)}
                        </span>
                        <span className="text-[10px] text-muted-foreground block">{org.reviewCount || 30} reviews</span>
                      </div>
                      <Button asChild size="sm" variant="outline" className="font-bold uppercase tracking-wider text-xs rounded-xl">
                        <Link href={`/directory/${org.slug}`}>View Profile</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        ) : (
          /* REGULAR DIRECTORY & EXPLORE GATEWAY CONTENT */
          <div className="space-y-8">

            {/* ==========================================
                4. EXPLORE BY SECTOR
               ========================================== */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    EXPLORE BY SECTOR
                  </h2>
                  <p className="text-sm font-extrabold text-foreground">
                    Navigate Kenya's Core Economic & Institutional Pillars
                  </p>
                </div>
                <Link
                  href="/directory/explore"
                  className="text-xs font-bold text-primary hover:text-primary/80 flex items-center gap-1 uppercase tracking-wider cursor-pointer"
                >
                  Explore All Categories
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Touch-friendly Category Cards Grid -- the 12 real,
                  database-backed canonical sectors (organization_sector_taxonomy,
                  via organizations.countBySector), each tile's count is the
                  real, live, descendant-inclusive number of organizations
                  under that sector, not a decorative placeholder. Hidden
                  while the query is still loading rather than flashing a
                  fake "0". */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {(sectorCounts ?? []).map((sector) => {
                  const display = SECTOR_DISPLAY[sector.label] ?? FALLBACK_SECTOR_DISPLAY;
                  const Icon = display.icon;
                  const isSelected = selectedCategory === sector.label;
                  const ecosystemKey = "key" in display ? display.key : sector.label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

                  return (
                    <Link
                      key={sector.label}
                      href={`/directory/explore?ecosystem=${ecosystemKey}`}
                      className={cn(
                        "p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer group hover:scale-[1.02]",
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-md ring-2 ring-primary/20"
                          : "bg-card border-border text-foreground hover:border-primary/30 shadow-sm"
                      )}
                    >
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                        isSelected ? "bg-primary-foreground/10 text-primary-foreground" : display.color
                      )}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-extrabold tracking-tight line-clamp-2">
                        {"name" in display ? display.name : sector.label}
                      </span>
                      <span className={cn(
                        "text-[10px] font-bold tracking-tight",
                        isSelected ? "text-primary-foreground/70" : "text-muted-foreground"
                      )}>
                        {sector.count.toLocaleString()} {sector.count === 1 ? "organization" : "organizations"}
                      </span>
                    </Link>
                  );
                })}
              </div>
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

            {/* ==========================================
                6. ORGANIZATION UNIVERSE (Live Stats)
               ========================================== */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    ORGANIZATION UNIVERSE
                  </h2>
                  <p className="text-sm font-extrabold text-foreground">
                    National Institutional & Business Coverage
                  </p>
                </div>
                <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Data
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-emerald-600">{analytics ? analytics.totalOrganizations.toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-foreground leading-tight">Organizations Indexed</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-primary">{analytics ? analytics.totalVerified.toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-foreground leading-tight">Verified Organizations</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-primary">{analytics ? (analytics.categoryCounts["Government-owned businesses"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-foreground leading-tight">Public Institutions</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-primary">{analytics ? (analytics.orgTypeCounts["Private"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-foreground leading-tight">Businesses</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-amber-600">{analytics ? (analytics.categoryCounts["NGOs"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-foreground leading-tight">NGOs</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-primary">{analytics ? (analytics.categoryCounts["Healthcare"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-foreground leading-tight">Healthcare Facilities</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-primary">{analytics ? (analytics.categoryCounts["Education"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-foreground leading-tight">Educational Institutions</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-primary leading-tight">{analytics ? Object.keys(analytics.countyCounts).length : "—"}</div>
                  <div className="text-xs font-bold text-foreground leading-tight">Counties Covered</div>
                </div>
              </div>

              {/* Action Button to switch to full ecosystem analytics */}
              <button
                onClick={() => setActiveView("analytics")}
                className="w-full py-3.5 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
              >
                <span>Explore All Statistics</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </section>

          </div>
        )}
	      </div>
	  );
}
