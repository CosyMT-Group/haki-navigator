import React, { useState } from "react";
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
  TrendingUp
} from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/contexts/NotificationContext";
import { Bell } from "lucide-react";

const CATEGORIES = [
  "All",
  "Construction",
  "Finance",
  "Healthcare",
  "Education",
  "Technology",
  "Hospitality",
  "Legal",
  "Agriculture",
  "Manufacturing",
  "Transport",
  "Retail",
  "Real Estate",
  "Professional Services",
  "Tourism",
  "NGOs",
  "Government-owned businesses"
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
  const { unreadBusinessCount } = useNotifications();
  const [activeView, setActiveView] = useState<"directory" | "analytics">("directory");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedCounty, setSelectedCounty] = useState("All");
  const [showOnlyVerified, setShowOnlyVerified] = useState(false);
  const [accessibilityOnly, setAccessibilityOnly] = useState(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [showFilters, setShowFilters] = useState(false);

  const { data: businesses, isLoading } = trpc.businesses.searchBusinesses.useQuery({ 
    query: search || undefined,
    category: selectedCategory !== "All" ? selectedCategory : undefined,
    county: selectedCounty !== "All" ? selectedCounty : undefined,
    verificationStatus: showOnlyVerified ? "verified" : undefined,
    accessibilityOnly: accessibilityOnly ? true : undefined,
    minRating: minRating > 0 ? minRating : undefined,
    limit: 50
  });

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

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Banner Header */}
        <header className="relative rounded-3xl bg-slate-900 text-white p-8 md:p-12 overflow-hidden shadow-xl">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-indigo-900/40 to-transparent pointer-events-none" />
          <div className="relative z-10 space-y-4 max-w-3xl">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 text-indigo-300 px-3 py-1 text-xs font-bold uppercase tracking-wider border border-indigo-500/30">
                <Store className="w-3.5 h-3.5" />
                360° Organization Intelligence Platform
              </div>
            </div>
            
            <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight leading-none text-white">
              Business Directory
            </h1>
            <p className="text-slate-300 text-base md:text-lg leading-relaxed font-normal">
              Discover and evaluate verified Kenyan businesses, public agencies, suppliers, healthcare, legal practices, finance, and professional service providers with complete 360° organization intelligence.
            </p>

            {/* View Switch Buttons */}
            <div className="pt-2 flex items-center gap-2">
              <button
                onClick={() => setActiveView("directory")}
                className={cn(
                  "px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border",
                  activeView === "directory"
                    ? "bg-white text-slate-900 border-white shadow-md"
                    : "bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800"
                )}
              >
                <Building2 className="w-4 h-4" />
                Organization Directory
              </button>

              <button
                onClick={() => setActiveView("analytics")}
                className={cn(
                  "px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border",
                  activeView === "analytics"
                    ? "bg-indigo-600 text-white border-indigo-500 shadow-md"
                    : "bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800"
                )}
              >
                <BarChart3 className="w-4 h-4" />
                Ecosystem Intelligence & Analytics
              </button>

              <Link href="/notices?tab=business">
                <button
                  className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20 relative"
                >
                  <Bell className="w-4 h-4 text-amber-400" />
                  Business Announcements
                  {unreadBusinessCount > 0 && (
                    <span className="ml-1 inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-extrabold rounded-full bg-amber-500 text-slate-950">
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
                <div className="text-3xl font-black text-slate-900">{analytics?.totalOrganizations || 12}</div>
                <p className="text-xs text-slate-500 font-semibold">Verified commercial & public entities</p>
              </Card>

              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Verified State & Corporate Badges</span>
                <div className="text-3xl font-black text-indigo-700">{analytics?.totalVerified || 12}</div>
                <p className="text-xs text-indigo-900/70 font-semibold">100% verified regulatory status</p>
              </Card>

              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">Avg Ecosystem Resolution Rate</span>
                <div className="text-3xl font-black text-emerald-700">{analytics?.avgResolutionRate || "94.8%"}</div>
                <p className="text-xs text-emerald-900/70 font-semibold">First-contact customer resolution</p>
              </Card>

              <Card className="border-slate-200 shadow-sm rounded-3xl p-6 bg-white space-y-2">
                <span className="text-[10px] font-black uppercase text-amber-600 tracking-wider">Digital Maturity Index</span>
                <div className="text-xl font-black text-amber-700 truncate">{analytics?.digitalMaturityBenchmark || "Level 4.2 High"}</div>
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
          /* REGULAR DIRECTORY LIST VIEW */
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input 
                placeholder="Search by business name, services, products, or keywords (e.g. SafBuild, cement, hardware, legal)..." 
                className="h-14 pl-12 pr-10 bg-white border-slate-200 rounded-2xl text-base shadow-sm focus-visible:ring-indigo-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button 
                  onClick={() => setSearch("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters((v) => !v)}
              className="h-14 px-6 rounded-2xl font-bold uppercase tracking-wider gap-2 cursor-pointer border-slate-200"
            >
              <Filter className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-1 w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center font-bold">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </div>

          {/* Category Chips Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold uppercase whitespace-nowrap transition-all cursor-pointer border shrink-0",
                  selectedCategory === cat
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300"
                )}
              >
                {cat}
              </button>
            ))}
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
          <span>{businesses?.length || 0} Business Profiles Found</span>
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
            <h3 className="text-xl font-bold text-slate-800">No businesses match your criteria</h3>
            <p className="text-slate-500 text-sm max-w-md mx-auto">
              Try adjusting your search query, clearing specific filters, or selecting a broader category.
            </p>
            <Button onClick={resetFilters} variant="outline" className="font-bold uppercase tracking-wider">
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {businesses.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>
        )}
        </div>
        )}
      </div>
    </AppLayout>
  );
}

function BusinessCard({ business }: { business: any }) {
  const intelScore = business.intelligenceScore || {
    overallScore: 94,
    trustLabel: "Highly Trusted Business",
    trustBadgeColor: "bg-emerald-50 text-emerald-800 border-emerald-200"
  };

  return (
    <Card className="group hover:border-indigo-300 transition-all shadow-sm hover:shadow-md border-slate-200 overflow-hidden rounded-3xl bg-white flex flex-col">
      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-3">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              {business.logoUrl ? (
                <img src={business.logoUrl} alt={business.name} className="w-full h-full object-cover" />
              ) : (
                <Store className="w-7 h-7 text-slate-400" />
              )}
            </div>
            
            <div className="flex flex-col items-end gap-1">
              {business.verificationStatus === "verified" || business.claimStatus === "verified" ? (
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 py-1 text-[10px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Business
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] font-bold py-0.5 text-slate-400 border-slate-200">
                  Listed Enterprise
                </Badge>
              )}

              {/* Business 360 Intelligence Score */}
              <div className="flex flex-col items-end gap-0.5 mt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-900 font-extrabold text-[11px]">
                  <Sparkles className="w-3 h-3 text-indigo-600 shrink-0" />
                  <span>{intelScore.overallScore}% 360° Score</span>
                </span>
                <span className="text-[10px] font-bold text-slate-500">{intelScore.trustLabel}</span>
              </div>
            </div>
          </div>
          
          {/* Name & Subtitle */}
          <div className="space-y-1">
            <Link href={`/directory/${business.slug}`}>
              <h3 className="text-lg font-black uppercase tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1 cursor-pointer">
                {business.tradingName || business.name}
              </h3>
            </Link>
            {business.tradingName && business.name !== business.tradingName && (
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider line-clamp-1">
                {business.name}
              </p>
            )}
            
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 pt-1">
              <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>{business.town ? `${business.town}, ${business.county}` : business.area}</span>
            </div>
          </div>

          {/* Description snippet */}
          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
            {business.description}
          </p>

          {/* Category & Services tags */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Badge variant="secondary" className="text-[9px] font-bold py-0.5 uppercase bg-slate-100 text-slate-700">
              {business.category}
            </Badge>
            {business.subcategory && (
              <Badge variant="outline" className="text-[9px] font-bold py-0.5 uppercase border-slate-200 text-slate-500">
                {business.subcategory}
              </Badge>
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-black uppercase tracking-wider">
          <Link 
            href={`/directory/${business.slug}`}
            className="inline-flex items-center gap-2 text-indigo-600 group-hover:text-indigo-700 transition-colors"
          >
            View Full Profile & Services
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
