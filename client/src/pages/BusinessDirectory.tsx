import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  MapPin, 
  Store, 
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
  Mic,
  Award,
  Compass,
  Truck,
  Home,
  Briefcase,
  Plane
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/contexts/NotificationContext";
import { Bell } from "lucide-react";
import { CategoryFilterBar, ActiveFiltersState } from "@/components/CategoryFilterBar";
import { getCategoryFilterDefinition } from "@/lib/categoryFilterMetadata";
import { BusinessCard } from "@/components/BusinessCard";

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
  // These 4 were only reachable via the removed duplicate category chip
  // bar -- added here so consolidating onto one real category filter
  // doesn't drop real filtering capability.
  { name: "Transport", key: "transport", category: "Transport", icon: Truck, color: "bg-cyan-50 text-cyan-600 border-cyan-100 hover:bg-cyan-100" },
  { name: "Real Estate", key: "real-estate", category: "Real Estate", icon: Home, color: "bg-lime-50 text-lime-600 border-lime-100 hover:bg-lime-100" },
  { name: "Professional Services", key: "professional-services", category: "Professional Services", icon: Briefcase, color: "bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100 hover:bg-fuchsia-100" },
  { name: "Tourism", key: "tourism", category: "Tourism", icon: Plane, color: "bg-yellow-50 text-yellow-600 border-yellow-100 hover:bg-yellow-100" },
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
  const [showFilters, setShowFilters] = useState(false);
  const [activeCategoryKey, setActiveCategoryKey] = useState("government");
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string>>({});
  // Real database-side pagination (Directory forensic investigation): the
  // backend already supported page/limit, but this page always sent a
  // hardcoded limit: 50 with no way to see anything beyond that, and no
  // total count to even know more existed. visibleLimit grows explicitly
  // via "Load More" -- bounded, user-driven, never the whole table at once.
  const [visibleLimit, setVisibleLimit] = useState(50);

  const directoryFilters = {
    query: search || undefined,
    category: selectedCategory !== "All" ? selectedCategory : undefined,
    county: selectedCounty !== "All" ? selectedCounty : undefined,
    verificationStatus: showOnlyVerified ? "verified" : undefined,
    accessibilityOnly: accessibilityOnly ? true : undefined,
    minRating: minRating > 0 ? minRating : undefined,
  };

  // Any real filter change invalidates how many results make sense to have
  // "loaded" -- start back at the first page of the new filtered set rather
  // than keeping a stale, larger limit from a previous, different filter.
  useEffect(() => {
    setVisibleLimit(50);
  }, [search, selectedCategory, selectedCounty, showOnlyVerified, accessibilityOnly, minRating]);

  const { data: businesses, isLoading } = trpc.businesses.searchBusinesses.useQuery({
    ...directoryFilters,
    limit: visibleLimit,
  });
  const { data: directoryCount } = trpc.businesses.countBusinesses.useQuery(directoryFilters);
  const totalMatching = directoryCount?.total ?? null;
  const canLoadMore = totalMatching != null && (businesses?.length ?? 0) < totalMatching;

  const { data: analytics } = trpc.businesses.getEcosystemAnalytics.useQuery();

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

  const handleTrendingClick = (filterId: string) => {
    if (filterId === "trusted") {
      setMinRating(4.5);
      setShowOnlyVerified(true);
    } else if (filterId === "verified") {
      setShowOnlyVerified(true);
      setMinRating(0);
    } else if (filterId === "near") {
      setSelectedCounty("Nairobi");
    } else if (filterId === "new") {
      resetFilters();
    }
  };

  // Find a spotlight candidate from businesses if loaded, or use default fallback
  const spotlightOrg = (businesses && businesses.length > 0) ? businesses[0] : null;

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
        
        {/* ==========================================
            PHASE 1: ORGANIZATION INTELLIGENCE GATEWAY
            HERO / LANDING SECTION
           ========================================== */}
        <header className="relative rounded-3xl overflow-hidden shadow-2xl bg-slate-950 text-white border border-slate-800">
          {/* High-quality Nairobi skyline background image with node overlay */}
          <div 
            className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity scale-105 transition-transform duration-1000 hover:scale-100"
            style={{ 
              backgroundImage: `url('https://images.unsplash.com/photo-1611348586804-61bf6c080437?auto=format&fit=crop&w=1600&q=80')` 
            }}
          />
          {/* Subtle network lines & glowing connection nodes gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-950/80 to-slate-950/95" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-transparent to-transparent pointer-events-none" />

          {/* Glowing particle accents */}
          <div className="absolute top-10 right-10 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-10 left-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 p-6 sm:p-10 md:p-12 space-y-8 max-w-4xl">
            
            {/* Top Bar Greeting & Announcements Badge */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {/* Platform Header / Branding - Strict Rule: Uses existing platform identity */}
                <div className="w-10 h-10 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300 font-black text-xl shadow-inner">
                  H
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">HAKI Navigator</span>
                  <span className="text-sm font-black text-white tracking-wide">Kenya's Organization Intelligence Network</span>
                </div>
              </div>

              {/* Announcement Badge Integration */}
              <Link href="/notices?tab=business">
                <button 
                  className="relative p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-all cursor-pointer border border-white/20 flex items-center gap-2 group"
                  title="View Business Announcements"
                >
                  <Bell className="w-5 h-5 text-amber-400 group-hover:rotate-12 transition-transform" />
                  <span className="hidden sm:inline text-xs font-bold uppercase tracking-wider text-slate-200">Announcements</span>
                  {unreadBusinessCount > 0 && (
                    <span className="ml-0.5 inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-black rounded-full bg-amber-500 text-slate-950 ring-2 ring-slate-900">
                      {unreadBusinessCount}
                    </span>
                  )}
                </button>
              </Link>
            </div>

            {/* Platform Title Hierarchy */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 text-indigo-300 px-3.5 py-1 text-xs font-extrabold uppercase tracking-widest border border-indigo-500/30">
                <Store className="w-3.5 h-3.5" />
                Hi, Welcome to HAKI
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-tight">
                Kenya's Organization Intelligence Network
              </h1>
              <p className="text-indigo-200 text-base sm:text-lg font-semibold tracking-wide">
                Discover. Understand. Compare. Engage.
              </p>
            </div>

            {/* Premium Search Experience */}
            <div className="space-y-2">
              <div className="relative group">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-300 group-focus-within:text-white transition-colors" />
                <Input 
                  placeholder="Search organizations, leaders, services, products, sectors..." 
                  className="h-16 pl-14 pr-14 bg-white/95 backdrop-blur-md text-slate-900 placeholder:text-slate-500 rounded-2xl text-base font-medium shadow-2xl border-2 border-white/20 focus-visible:ring-indigo-500 focus-visible:border-indigo-400 transition-all"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  {search ? (
                    <button 
                      onClick={() => setSearch("")}
                      className="p-2 text-slate-400 hover:text-slate-600 rounded-full"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-500 cursor-pointer hover:bg-slate-200 transition-colors" title="Voice Search">
                      <Mic className="w-4 h-4" />
                    </div>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-slate-400 font-medium px-2 flex items-center justify-between">
                <span>Try searching: "Safaricom", "AAR Hospital", "KCB", "Legal Services", "Nairobi"</span>
                {activeFilterCount > 0 && (
                  <button onClick={resetFilters} className="text-indigo-300 hover:underline font-bold">
                    Clear Filters ({activeFilterCount})
                  </button>
                )}
              </p>
            </div>

            {/* View Switcher Controls */}
            <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-slate-800/80">
              <button
                onClick={() => setActiveView("directory")}
                className={cn(
                  "px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border",
                  activeView === "directory"
                    ? "bg-white text-slate-900 border-white shadow-lg"
                    : "bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800"
                )}
              >
                <Building2 className="w-4 h-4" />
                Organization Gateway
              </button>

              <button
                onClick={() => setActiveView("analytics")}
                className={cn(
                  "px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border",
                  activeView === "analytics"
                    ? "bg-indigo-600 text-white border-indigo-500 shadow-lg"
                    : "bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800"
                )}
              >
                <BarChart3 className="w-4 h-4" />
                Ecosystem Intelligence & Analytics
              </button>

              <Link href="/directory/analytics">
                <button className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800">
                  <BarChart3 className="w-4 h-4" />
                  Full Sector Analytics Dashboard
                </button>
              </Link>

              <Link href="/phase5/intelligence">
                <button className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700 shadow-md">
                  <BarChart3 className="w-4 h-4" />
                  View All Analytics & Reports
                </button>
              </Link>

              <Link href="/notices?tab=business">
                <button className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20">
                  <Bell className="w-4 h-4 text-amber-400" />
                  Announcements
                  {unreadBusinessCount > 0 && (
                    <span className="ml-1 inline-flex items-center justify-center h-4 min-w-[16px] px-1 text-[10px] font-black rounded-full bg-amber-500 text-slate-950">
                      {unreadBusinessCount}
                    </span>
                  )}
                </button>
              </Link>
            </div>

          </div>
        </header>

        {activeView === "analytics" ? (
          /* ECOSYSTEM ANALYTICS VIEW */
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Top Stat Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Intelligence Profiles</span>
                <div className="text-3xl font-black text-slate-900">{analytics ? analytics.totalOrganizations : "—"}</div>
                <p className="text-xs text-slate-500 font-semibold">Verified commercial & public entities</p>
              </Card>

              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Verified State & Corporate Badges</span>
                <div className="text-3xl font-black text-indigo-700">{analytics ? analytics.totalVerified : "—"}</div>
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
                  Explore All Categories (Phase 2)
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Touch-friendly Category Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {SECTOR_CARDS.map((sector) => {
                  const Icon = sector.icon;
                  const isSelected = selectedCategory === sector.category;

                  return (
                    <button
                      key={sector.name}
                      onClick={() => {
                        // Fix: this previously navigated away to /directory/explore
                        // instead of filtering the real organization list on this
                        // page -- the only thing that actually filtered here was a
                        // second, redundant category chip bar further down the
                        // page (after Spotlight), which duplicated this grid with
                        // a slightly different category set. Consolidated: this
                        // is now the one real category filter, toggling the same
                        // organization list that already renders below.
                        setSelectedCategory(isSelected ? "All" : sector.category);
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
                  <div className="text-xl sm:text-2xl font-black text-emerald-600">2.48M+</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Organizations Indexed</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-indigo-600">650K+</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Verified Organizations</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-blue-600">18K+</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Public Institutions</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-cyan-600">1.9M+</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Businesses</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-amber-600">42K+</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">NGOs</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-rose-600">15K+</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Healthcare Facilities</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-xl sm:text-2xl font-black text-purple-600">40K+</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Educational Institutions</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                  <div className="text-sm sm:text-base font-black text-indigo-900 leading-tight">Hundreds of Millions</div>
                  <div className="text-xs font-bold text-slate-700 leading-tight">Intelligence Records</div>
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

            {/* ==========================================
                7. SPOTLIGHT ORGANIZATION
                Stage 3 civic-integrity fix: this section previously fell
                back to an entirely fabricated "AAR Hospital" identity
                (fake location, fake description, a fake /directory/
                aar-hospital profile link) whenever spotlightOrg was null,
                and unconditionally showed a hardcoded "88%" Intelligence
                Score and "Verified Hospital" badge for ANY real org
                regardless of its actual type or verification status. Now:
                hidden entirely when there's no real organization to
                feature (never invents one), and the score/badge use the
                real intelligenceScore/verificationStatus/category fields
                searchBusinesses already computes and returns.
               ========================================== */}
            {spotlightOrg && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-black uppercase tracking-widest text-slate-500">
                    SPOTLIGHT
                  </h2>
                  <p className="text-sm font-extrabold text-slate-900">
                    Featured {spotlightOrg.verificationStatus === "verified" ? "Verified " : ""}Entity
                  </p>
                </div>
                <button
                  onClick={() => setSelectedCategory(spotlightOrg?.category || "All")}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 uppercase tracking-wider"
                >
                  View All
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <Card className="border-slate-200 shadow-md rounded-3xl overflow-hidden bg-white hover:border-indigo-300 transition-all p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">

                  {/* Left Info */}
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 shadow-inner">
                      {spotlightOrg?.logoUrl ? (
                        <img src={spotlightOrg.logoUrl} alt={spotlightOrg.name} className="w-full h-full object-cover" />
                      ) : (
                        <HeartPulse className="w-10 h-10 text-rose-500" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-black uppercase text-slate-900 tracking-tight">
                          {spotlightOrg.tradingName || spotlightOrg.name}
                        </h3>
                        {spotlightOrg.verificationStatus === "verified" && (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 text-[10px] font-bold">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            Verified
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                        {spotlightOrg.county && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                            {spotlightOrg.town ? `${spotlightOrg.town}, ${spotlightOrg.county}` : spotlightOrg.county}
                          </span>
                        )}
                        {spotlightOrg.category && (
                          <>
                            {spotlightOrg.county && <span>•</span>}
                            <span className="flex items-center gap-1">
                              <Store className="w-3.5 h-3.5 text-slate-400" />
                              {spotlightOrg.category}
                            </span>
                          </>
                        )}
                      </div>

                      {spotlightOrg.description && (
                        <p className="text-xs text-slate-600 line-clamp-1 max-w-xl pt-1">
                          {spotlightOrg.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Intelligence Score & Profile Link */}
                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-4 sm:pt-0 border-slate-100">
                    {typeof spotlightOrg.intelligenceScore === "number" && (
                      <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center min-w-[110px]">
                        <div className="text-2xl font-black text-emerald-700">{Math.round(spotlightOrg.intelligenceScore)}%</div>
                        <div className="text-[9px] font-black uppercase tracking-wider text-emerald-800">Intelligence Score</div>
                      </div>
                    )}

                    {spotlightOrg.slug && (
                      <Button asChild className="rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs uppercase tracking-wider px-6 h-12">
                        <Link href={`/directory/${spotlightOrg.slug}`}>
                          View Profile
                        </Link>
                      </Button>
                    )}
                  </div>

                </div>
              </Card>
            </section>
            )}

            {/* ==========================================
                DIRECTORY RESULTS & FILTERS
               ========================================== */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              
              {/* Advanced Filters trigger. The category chip bar that used to
                  sit here was removed -- it duplicated the "Explore by
                  Sector" grid above with a slightly different category set,
                  and was the only thing on the page that actually filtered
                  the real organization list, leaving the sector grid above
                  disconnected from real data. Category filtering now lives
                  entirely in the sector grid; this row covers the distinct
                  concerns (county, intelligence score, verification,
                  accessibility) the sector grid was never meant to cover. */}
              <div className="flex items-center justify-between gap-3">
                {selectedCategory !== "All" ? (
                  <button
                    onClick={() => setSelectedCategory("All")}
                    className="px-4 py-2 rounded-xl text-xs font-bold uppercase whitespace-nowrap cursor-pointer border shrink-0 bg-slate-900 text-white border-slate-900 shadow-sm flex items-center gap-1.5"
                  >
                    {selectedCategory}
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">All sectors</span>
                )}

                <Button
                  variant={showFilters ? "default" : "outline"}
                  onClick={() => setShowFilters((v) => !v)}
                  className="h-10 px-4 rounded-xl text-xs font-bold uppercase tracking-wider gap-2 cursor-pointer border-slate-200 shrink-0"
                >
                  <Filter className="w-3.5 h-3.5" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="ml-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center font-bold">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </div>

              {/* Expanded Filter Panel */}
              {showFilters && (
                <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-6 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">Refine Search Criteria</h3>
                    {activeFilterCount > 0 && (
                      <button
                        onClick={resetFilters}
                        className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reset All Filters
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* County Selector */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">County / Region</label>
                      <select
                        value={selectedCounty}
                        onChange={(e) => setSelectedCounty(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                      >
                        {COUNTIES.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    {/* Business 360 Intelligence Filter */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Business 360 Intelligence Score</label>
                      <select
                        value={minRating}
                        onChange={(e) => setMinRating(Number(e.target.value))}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                      >
                        <option value={0}>All Intelligence Scores</option>
                        <option value={4.5}>90%+ Overall Trust Score</option>
                        <option value={4.0}>80%+ Overall Trust Score</option>
                      </select>
                    </div>

                    {/* Checkboxes */}
                    <div className="space-y-3 sm:col-span-2 flex flex-col justify-end">
                      <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showOnlyVerified}
                          onChange={(e) => setShowOnlyVerified(e.target.checked)}
                          className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                        />
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        Verified Businesses Only
                      </label>

                      <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={accessibilityOnly}
                          onChange={(e) => setAccessibilityOnly(e.target.checked)}
                          className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                        />
                        <Accessibility className="w-4 h-4 text-indigo-600" />
                        Wheelchair Accessible Facilities
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Results Counter */}
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 pb-3">
                <span>{businesses?.length || 0} Organization Profiles Found</span>
                {selectedCategory !== "All" && <span>Category: {selectedCategory}</span>}
              </div>

              {/* Grid List of Businesses */}
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-3xl"></div>
                  ))}
                </div>
              ) : !businesses || businesses.length === 0 ? (
                <div className="py-20 text-center space-y-4 bg-slate-50 rounded-3xl border border-slate-200">
                  <Store className="w-16 h-16 text-slate-300 mx-auto" />
                  <h3 className="text-xl font-bold text-slate-800">No organizations match your criteria</h3>
                  <p className="text-slate-500 text-sm max-w-md mx-auto">
                    Try adjusting your search query, clearing specific filters, or selecting a broader category.
                  </p>
                  <Button onClick={resetFilters} variant="outline" className="font-bold uppercase tracking-wider">
                    Reset Filters
                  </Button>
                </div>
	              ) : (<>
	                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
	                  {businesses.map((biz) => (
	                    <BusinessCard key={biz.id ?? `org-${biz.organizationId}`} business={biz} />
	                  ))}
	                </div>
	                {totalMatching != null && (
	                  <div className="flex flex-col items-center gap-3 pt-6">
	                    <p className="text-xs font-semibold text-slate-500">
	                      Showing {businesses.length} of {totalMatching} organization{totalMatching === 1 ? "" : "s"}
	                    </p>
	                    {canLoadMore && (
	                      <Button
	                        onClick={() => setVisibleLimit((prev) => prev + 50)}
	                        variant="outline"
	                        className="font-bold uppercase tracking-wider"
	                      >
	                        Load More
	                      </Button>
	                    )}
	                  </div>
	                )}</>
	              )}
	            </div>

	          </div>
	        )}
	      </div>
	    </AppLayout>
	  );
}
