import React, { useState, useEffect, useRef } from "react";
import AppLayout from "@/components/AppLayout";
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
  Compass
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/contexts/NotificationContext";
import { Bell } from "lucide-react";
import { CategoryFilterBar, ActiveFiltersState } from "@/components/CategoryFilterBar";
import { getCategoryFilterDefinition } from "@/lib/categoryFilterMetadata";
import directoryHeroImage from "@/assets/directory-hero.jpg";

const SECTOR_CARDS = [
  { name: "Government", key: "government", category: "Government-owned businesses", icon: Landmark, color: "bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100" },
  { name: "Finance", key: "finance", category: "Finance", icon: Building2, color: "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100" },
  { name: "Healthcare", key: "healthcare", category: "Healthcare", icon: HeartPulse, color: "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100" },
  { name: "Education", key: "education", category: "Education", icon: GraduationCap, color: "bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100" },
  { name: "Construction", key: "construction", category: "Construction", icon: HardHat, color: "bg-orange-50 text-orange-600 border-orange-100 hover:bg-orange-100" },
  { name: "Technology", key: "technology", category: "Technology", icon: Cpu, color: "bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-100" },
  { name: "Agriculture", key: "agriculture", category: "Agriculture", icon: Leaf, color: "bg-green-50 text-green-600 border-green-100 hover:bg-green-100" },
  { name: "Legal", key: "legal", category: "Legal", icon: Scale, color: "bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100" },
  { name: "Manufacturing", key: "manufacturing", category: "Manufacturing", icon: Factory, color: "bg-sky-50 text-sky-600 border-sky-100 hover:bg-sky-100" },
  { name: "Hospitality", key: "hospitality", category: "Hospitality", icon: Bed, color: "bg-pink-50 text-pink-600 border-pink-100 hover:bg-pink-100" },
  { name: "Retail", key: "retail", category: "Retail", icon: ShoppingCart, color: "bg-teal-50 text-teal-600 border-teal-100 hover:bg-teal-100" },
  { name: "NGOs", key: "ngos", category: "NGOs", icon: Users, color: "bg-violet-50 text-violet-600 border-violet-100 hover:bg-violet-100" },
];

const TRENDING_CARDS = [
  { id: "trusted", label: "Most Trusted Organizations", icon: ShieldCheck, color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { id: "verified", label: "Recently Verified", icon: CheckCircle2, color: "bg-blue-50 text-blue-700 border-blue-200" },
  { id: "near", label: "Near You", icon: MapPin, color: "bg-purple-50 text-purple-700 border-purple-200" },
  { id: "new", label: "New Organizations", icon: Sparkles, color: "bg-amber-50 text-amber-700 border-amber-200" },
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

  // These used to set local filter state for this page's own results grid.
  // That grid duplicated the real, already-correct Directory Search
  // experience (/directory/search) one click away via "Explore by Sector",
  // so it was removed -- these now take the user straight to that same
  // real destination instead of silently updating state nothing displays
  // anymore.
  const handleTrendingClick = (filterId: string) => {
    if (filterId === "near") {
      setLocation("/directory/search?county=Nairobi");
    } else {
      setLocation("/directory/search");
    }
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
        
        {/* ==========================================
            PHASE 1: ORGANIZATION INTELLIGENCE GATEWAY
            HERO / LANDING SECTION
           ========================================== */}
        <header className="space-y-6">

          {/* Top Bar: Wordmark + Navigation Pills */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <span className="text-sm sm:text-base font-black text-slate-900 tracking-tight">Kenya's Organization Intelligence Network</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveView("directory")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border",
                  activeView === "directory"
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                )}
              >
                <Building2 className="w-3.5 h-3.5" />
                Organization Gateway
              </button>

              <button
                onClick={() => setActiveView("analytics")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border",
                  activeView === "analytics"
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                )}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Ecosystem Intelligence &amp; Analytics
              </button>

              <Link href="/directory/analytics">
                <button className="px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border bg-white text-slate-600 border-slate-200 hover:border-slate-300">
                  <PieChart className="w-3.5 h-3.5" />
                  Full Sector Analytics
                </button>
              </Link>

              <Link href="/phase5/intelligence">
                <button className="px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border bg-white text-slate-600 border-slate-200 hover:border-slate-300">
                  <TrendingUp className="w-3.5 h-3.5" />
                  View All Analytics &amp; Reports
                </button>
              </Link>

              <Link href="/notices?tab=business">
                <button className="px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border bg-white text-amber-600 border-amber-300 hover:border-amber-400">
                  <Bell className="w-3.5 h-3.5" />
                  Announcements
                  {unreadBusinessCount > 0 && (
                    <span className="ml-0.5 inline-flex items-center justify-center h-4 min-w-[16px] px-1 text-[10px] font-black rounded-full bg-amber-500 text-white">
                      {unreadBusinessCount}
                    </span>
                  )}
                </button>
              </Link>
            </div>
          </div>

          {/* Two-column hero: copy + live search (left), real organization
              photography (right, cropped from the approved reference design). */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-center">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 text-indigo-700 px-3.5 py-1 text-xs font-extrabold uppercase tracking-widest border border-indigo-100">
                <ShieldCheck className="w-3.5 h-3.5" />
                Organization Intelligence, Verified
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
                Understand the organizations that shape Kenya
              </h1>
              <p className="text-indigo-600 text-base sm:text-lg font-bold tracking-wide">
                Discover. Understand. Compare. Engage.
              </p>
              <p className="text-slate-500 text-sm max-w-lg">
                Search real, verified organizations across government, business and civil society — by sector, service or location.
              </p>

              {/* Premium Search Experience -- live, database-backed
                  search-as-you-type. Real results only: shown below the box
                  as the user types, distinct from pressing Enter (which goes
                  to the full search page). No fake/instant suggestions. */}
              <div className="space-y-2 pt-1" ref={searchBoxRef}>
                <div className="relative group">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                  <Input
                    placeholder="Search organizations, sectors, services, counties..."
                    className="h-16 pl-14 pr-14 bg-white text-slate-900 placeholder:text-slate-400 rounded-2xl text-base font-medium shadow-lg border border-slate-200 focus-visible:ring-indigo-500 focus-visible:border-indigo-400 transition-all"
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
                        className="p-2 text-slate-400 hover:text-slate-600 rounded-full"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Live results dropdown */}
                  {showSearchDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-20 text-left">
                      {quickSearchLoading ? (
                        <div className="p-5 text-center text-xs font-semibold text-slate-400">Searching…</div>
                      ) : quickSearchResults && quickSearchResults.length > 0 ? (
                        <>
                          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                            {quickSearchResults.map((org: any) => (
                              <Link
                                key={org.id ?? `org-${org.organizationId}`}
                                href={org.slug ? `/directory/${org.slug}` : "#"}
                                onClick={() => setSearchFocused(false)}
                                className="flex items-center gap-3 p-3.5 hover:bg-slate-50 transition-colors"
                              >
                                <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-500">
                                  <Building2 className="w-4.5 h-4.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-sm font-bold text-slate-900 truncate">{org.tradingName || org.name}</span>
                                    {org.verificationStatus === "verified" && (
                                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-medium truncate">
                                    {[org.category, org.county].filter(Boolean).join(" • ") || "Organization"}
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                              </Link>
                            ))}
                          </div>
                          <button
                            onClick={() => {
                              setSearchFocused(false);
                              setLocation(`/directory/search?q=${encodeURIComponent(search.trim())}`);
                            }}
                            className="w-full p-3 text-xs font-bold uppercase tracking-wider text-indigo-600 hover:bg-indigo-50 transition-colors border-t border-slate-100"
                          >
                            See all results for "{debouncedSearch}"
                          </button>
                        </>
                      ) : (
                        <div className="p-6 text-center space-y-1">
                          <p className="text-sm font-bold text-slate-700">No matching organizations found.</p>
                          <p className="text-xs text-slate-400">Try a different name, sector or county.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 font-medium px-2 flex items-center justify-between">
                  <span>Search by organization name, sector, service or county</span>
                  {activeFilterCount > 0 && (
                    <button onClick={resetFilters} className="text-indigo-600 hover:underline font-bold">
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
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <div className="text-lg font-black text-slate-900 leading-tight">
                  {liveStats ? liveStats.totalOrganizations?.toLocaleString() ?? "—" : "—"}
                </div>
                <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                  Organizations
                  {liveStats && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <PieChart className="w-5 h-5 text-purple-600 shrink-0" />
              <div>
                <div className="text-lg font-black text-slate-900 leading-tight">
                  {liveStats ? liveStats.totalSectors?.toLocaleString() ?? "—" : "—"}
                </div>
                <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                  Sectors
                  {liveStats && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <div className="text-lg font-black text-slate-900 leading-tight">
                  {liveStats ? liveStats.totalServices?.toLocaleString() ?? "—" : "—"}
                </div>
                <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                  Services
                  {liveStats && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <div className="text-lg font-black text-slate-900 leading-tight">Live</div>
                <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                  Intelligence
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <div className="text-lg font-black text-slate-900 leading-tight">
                  {liveStats ? liveStats.totalVerified?.toLocaleString() ?? "—" : "—"}
                </div>
                <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                  Verified
                  {liveStats && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* ==========================================
            ADD ORGANIZATION — real, database-connected registration
            (businesses.registerOrganization -> business_profiles +
            organizations, taxonomy-driven category/sub-category). Placed
            immediately after the header per instruction. Not a
            disconnected form: the same procedure already used by
            /organizations/register, submitted for admin review exactly
            like every other organization on the platform.
           ========================================== */}
        <section className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-white p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-black text-slate-900">Is your organization on HAKI yet?</h2>
                <p className="text-sm text-slate-500 max-w-xl">
                  Register your organization for free, then unlock a 1-month trial of the Organization Intelligence Center
                  {liveStats?.totalOrganizations ? ` — join ${liveStats.totalOrganizations.toLocaleString()} organizations already on HAKI.` : "."}
                </p>
              </div>
            </div>
            <Link href="/organizations/register">
              <Button className="h-11 px-6 font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 shrink-0 w-full sm:w-auto">
                Register your organization
              </Button>
            </Link>
          </div>
        </section>

        {activeView === "analytics" ? (
          /* ECOSYSTEM ANALYTICS VIEW */
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Top Stat Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Intelligence Profiles</span>
                <div className="text-3xl font-black text-slate-900">{analytics ? analytics.totalOrganizations.toLocaleString() : "—"}</div>
                <p className="text-xs text-slate-500 font-semibold">Verified commercial & public entities</p>
              </Card>

              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Verified State & Corporate Badges</span>
                <div className="text-3xl font-black text-indigo-700">{analytics ? analytics.totalVerified.toLocaleString() : "—"}</div>
                <p className="text-xs text-indigo-900/70 font-semibold">100% verified regulatory status</p>
              </Card>

              {/* Stage 3 civic-integrity fix: avgResolutionRate/digitalMaturityBenchmark
                  are honestly returned as null by the backend (no live tracking
                  infrastructure exists for either yet) -- this used to substitute a
                  specific, plausible-looking fake value ("94.8%", "Level 4.2 High")
                  whenever the real value was falsy, indistinguishable from real data. */}
              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">Avg Ecosystem Resolution Rate</span>
                <div className="text-3xl font-black text-emerald-700">{analytics?.avgResolutionRate ?? "Not yet tracked"}</div>
                <p className="text-xs text-emerald-900/70 font-semibold">First-contact customer resolution</p>
              </Card>

              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-amber-600 tracking-wider">Digital Maturity Index</span>
                <div className="text-xl font-black text-amber-700 truncate">{analytics?.digitalMaturityBenchmark ?? "Not yet tracked"}</div>
                <p className="text-xs text-amber-900/70 font-semibold">Self-service digital readiness</p>
              </Card>
            </div>

            {/* Top Trusted Leaderboard */}
            <Card className="border-slate-200 shadow-sm rounded-3xl bg-white overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black uppercase text-slate-900 tracking-tight flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    Top Trusted Organizations Leaderboard
                  </h3>
                  <p className="text-xs text-slate-500">Ranked by CSAT ratings, verified regulatory licenses, and customer experience</p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {(analytics?.topTrusted || []).map((org, index) => (
                  <div key={org.id} className="p-4 sm:p-6 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-black text-sm flex items-center justify-center shrink-0">
                        #{index + 1}
                      </span>
                      <div className="space-y-0.5">
                        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          {org.name}
                          {org.verificationStatus === "verified" && (
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </h4>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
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
                        <span className="text-[10px] text-slate-400 block">{org.reviewCount || 30} reviews</span>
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
                  <h2 className="text-xs font-black uppercase tracking-widest text-slate-500">
                    EXPLORE BY SECTOR
                  </h2>
                  <p className="text-sm font-extrabold text-slate-900">
                    Navigate Kenya's Core Economic & Institutional Pillars
                  </p>
                </div>
                <button
                  onClick={() => setLocation("/directory/explore")}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 uppercase tracking-wider cursor-pointer"
                >
                  Explore All Categories
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Touch-friendly Category Cards Grid -- each tile's count is
                  the real, live number of organizations under that sector
                  (analytics.categoryCounts, already fetched above), not a
                  decorative placeholder. Hidden while analytics is still
                  loading rather than flashing a fake "0". */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {SECTOR_CARDS.map((sector) => {
                  const Icon = sector.icon;
                  const isSelected = selectedCategory === sector.category;
                  const count = analytics?.categoryCounts[sector.category];

                  return (
                    <button
                      key={sector.name}
                      onClick={() => {
                        setLocation(`/directory/explore?ecosystem=${sector.key}`);
                      }}
                      className={cn(
                        "p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer group hover:scale-[1.02]",
                        isSelected
                          ? "bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-slate-900/20"
                          : "bg-white border-slate-200/80 text-slate-800 hover:border-slate-300 shadow-sm"
                      )}
                    >
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                        isSelected ? "bg-white/10 text-white" : sector.color
                      )}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-extrabold tracking-tight line-clamp-1">
                        {sector.name}
                      </span>
                      {typeof count === "number" && (
                        <span className={cn(
                          "text-[10px] font-bold tracking-tight",
                          isSelected ? "text-white/70" : "text-slate-400"
                        )}>
                          {count.toLocaleString()} {count === 1 ? "organization" : "organizations"}
                        </span>
                      )}
                    </button>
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
                  <h2 className="text-xs font-black uppercase tracking-widest text-slate-500">
                    TRENDING NOW
                  </h2>
                  <p className="text-sm font-extrabold text-slate-900">
                    Popular Organization Filters & Curated Lists
                  </p>
                </div>
                <button 
                  onClick={resetFilters}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 uppercase tracking-wider"
                >
                  View All
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable / Grid Quick Action Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {TRENDING_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      onClick={() => handleTrendingClick(card.id)}
                      className={cn(
                        "p-4 rounded-2xl border flex items-center gap-3 transition-all cursor-pointer text-left hover:shadow-md hover:scale-[1.01]",
                        card.color
                      )}
                    >
                      <div className="w-10 h-10 rounded-xl bg-white/80 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-xs">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-extrabold block leading-tight">
                          {card.label}
                        </span>
                        <span className="text-[10px] opacity-80 uppercase tracking-wider font-semibold">Instant Filter</span>
                      </div>
                    </button>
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
                  <h2 className="text-xs font-black uppercase tracking-widest text-slate-500">
                    ORGANIZATION UNIVERSE
                  </h2>
                  <p className="text-sm font-extrabold text-slate-900">
                    National Institutional & Business Coverage
                  </p>
                </div>
                <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Data
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-emerald-600">{analytics ? analytics.totalOrganizations.toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Organizations Indexed</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-indigo-600">{analytics ? analytics.totalVerified.toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Verified Organizations</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-blue-600">{analytics ? (analytics.categoryCounts["Government-owned businesses"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Public Institutions</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-cyan-600">{analytics ? (analytics.orgTypeCounts["Private"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Businesses</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-amber-600">{analytics ? (analytics.categoryCounts["NGOs"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">NGOs</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-rose-600">{analytics ? (analytics.categoryCounts["Healthcare"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Healthcare Facilities</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-purple-600">{analytics ? (analytics.categoryCounts["Education"] ?? 0).toLocaleString() : "—"}</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Educational Institutions</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-indigo-900 leading-tight">{analytics ? Object.keys(analytics.countyCounts).length : "—"}</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Counties Covered</div>
                </div>
              </div>

              {/* Action Button to switch to full ecosystem analytics */}
              <button
                onClick={() => setActiveView("analytics")}
                className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
              >
                <span>Explore All Statistics</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </section>

          </div>
        )}
	      </div>
	    </AppLayout>
	  );
}
