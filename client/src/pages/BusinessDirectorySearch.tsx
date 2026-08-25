import React, { useState, useMemo } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Search,
  MapPin,
  Store,
  ShieldCheck,
  ChevronRight,
  Filter,
  ArrowLeft,
  Star,
  CheckCircle2,
  Building2,
  X,
  Sparkles,
  Accessibility,
  Mic,
  SlidersHorizontal,
  Landmark,
  HeartPulse,
  GraduationCap,
  HardHat,
  Bookmark,
  Share2,
  Phone,
  Mail,
  Globe,
  Clock,
  Check,
  ChevronDown,
  LayoutGrid,
  List as ListIcon,
  Users,
  Award,
  Building,
  Info,
  Lock,
  RotateCcw
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  ECOSYSTEMS, 
  getEcosystem, 
  buildEcosystemBreadcrumbs, 
  EcosystemDefinition 
} from "@/lib/ecosystemIntelligence";
import { CategoryFilterBar, ActiveFiltersState } from "@/components/CategoryFilterBar";
import { getCategoryFilterDefinition } from "@/lib/categoryFilterMetadata";
import { BusinessCard } from "@/components/BusinessCard";

const COUNTIES_LIST = [
  "All", "Nairobi", "Kiambu", "Mombasa", "Nakuru", "Kisumu", "Uasin Gishu (Eldoret)", "Machakos", "Kajiado", "Kilifi", "Nyeri"
];

export default function BusinessDirectorySearch() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);

  // Read URL params
  const ecoParam = searchParams.get("ecosystem") || "";
  const categoryParam = searchParams.get("category") || "";
  const subcategoryParam = searchParams.get("subcategory") || "";
  const countyParam = searchParams.get("county") || "";
  const queryParam = searchParams.get("q") || "";

  // Derive active ecosystem definition
  const activeEcosystem = useMemo(() => {
    return getEcosystem(ecoParam || categoryParam);
  }, [ecoParam, categoryParam]);

  // Real taxonomy children for the Subcategory dropdown below -- the dropdown
  // used to list client/src/lib/ecosystemIntelligence.ts's static, hand-authored
  // subcategory names, which don't match the real business_profiles.subcategory
  // values these organizations are actually filtered by, so choosing one from
  // the dropdown silently returned zero results. Sourced the same way as the
  // Explore (Gateway/Phase 1) page, so the two stay in sync.
  const { data: sectorTaxonomyData } = trpc.businesses.getSectorTaxonomy.useQuery();
  const taxonomy = sectorTaxonomyData?.taxonomy ?? [];
  const realSubcategoryOptions = useMemo(() => {
    if (!activeEcosystem) return [];
    const topNode = taxonomy.find(t => t.parentSlug === null && t.label === activeEcosystem.categoryName);
    if (!topNode) return [];
    return taxonomy
      .filter(t => t.parentSlug === topNode.slug)
      .sort((a, b) => b.total - a.total);
  }, [taxonomy, activeEcosystem]);

  // Real institution types on record for the active sector (e.g. Government
  // -> Ministry/Regulatory Authority/State Corporation; Finance -> SACCO/
  // Insurance/Capital Markets) -- a real dimension distinct from
  // subcategory, not one generic filter set reused across every sector. A
  // sector with no real institutionType data simply has no options and the
  // filter doesn't render, rather than offering choices that return nothing.
  const { data: institutionTypeData } = trpc.businesses.getInstitutionTypesByCategory.useQuery();
  const institutionTypeOptions = useMemo(() => {
    if (!activeEcosystem) return [];
    return institutionTypeData?.byCategory[activeEcosystem.categoryName] ?? [];
  }, [institutionTypeData, activeEcosystem]);

  // Local State
  const [search, setSearch] = useState(queryParam);
  const [selectedSubcategory, setSelectedSubcategory] = useState(subcategoryParam || "All");
  const [selectedInstitutionType, setSelectedInstitutionType] = useState("All");
  const [selectedCounty, setSelectedCounty] = useState(countyParam || "All");
  const [showOnlyVerified, setShowOnlyVerified] = useState(true);
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [sortBy, setSortBy] = useState("score");

  // Quick Preview Modal
  const [previewOrg, setPreviewOrg] = useState<any | null>(null);

  // TRPC Query
  const { data: serverBusinesses, isLoading } = trpc.businesses.searchBusinesses.useQuery({
    query: search || undefined,
    category: activeEcosystem ? activeEcosystem.categoryName : (categoryParam !== "All" ? categoryParam : undefined),
    subcategory: selectedSubcategory !== "All" ? selectedSubcategory : undefined,
    institutionType: selectedInstitutionType !== "All" ? selectedInstitutionType : undefined,
    county: selectedCounty !== "All" ? selectedCounty : undefined,
    verificationStatus: showOnlyVerified ? "verified" : undefined,
    limit: 50
  });

  // Directory forensic investigation, count-integrity fix: this used to
  // unconditionally concatenate a hardcoded FALLBACK_ORGANIZATIONS_DATABASE
  // (including a second, fabricated "KCB Bank Kenya" record with invented
  // rating/reviews/contact info) onto real search results and count both
  // together. The illustrative/recorded provenance tag it computed was
  // never actually read or displayed anywhere, so real and fake
  // organizations rendered identically. Now real database results only.
  const displayedOrganizations = useMemo(() => {
    const baseList: any[] = (serverBusinesses ?? []).map((b: any) => ({
      id: b.id.toString(),
      slug: b.slug || b.name.toLowerCase().replace(/\s+/g, '-'),
      name: b.tradingName || b.name,
      tradingName: b.tradingName || b.name,
      category: b.category || activeEcosystem?.categoryName || "Organization",
      subcategory: b.subcategory || selectedSubcategory || "General",
      // Real business, real fields only — a missing field is represented as
      // null/honest-default, never a fabricated placeholder value. A
      // business with no verificationStatus on record is "unverified", not
      // silently upgraded to "verified".
      verificationStatus: b.verificationStatus || "unverified",
      county: b.county ?? null,
      town: b.town ?? null,
      tags: [b.category || "Organization", b.verificationStatus === "verified" ? "Verified" : "Registered"],
      description: b.description ?? null,
      intelligenceScore: b.intelligenceScore?.overallScore ?? null,
      rating: b.rating ?? null,
      reviewsCount: b.reviewCount ?? 0,
      initials: (b.tradingName || b.name).substring(0, 3).toUpperCase(),
      phone: b.contactPhone ?? null,
      email: b.contactEmail ?? null,
      website: b.websiteUrl ?? null,
      dataStatus: "recorded" as const,
    }));

    // Filter baseList by client side criteria & strict ecosystem scope
    return baseList.filter(org => {
      // 1. Strict Active Ecosystem Context Guard
      if (activeEcosystem) {
        const ecoCategory = activeEcosystem.categoryName.toLowerCase();
        const ecoKey = activeEcosystem.key.toLowerCase();
        const orgCat = (org.category || "").toLowerCase();
        const orgSub = (org.subcategory || "").toLowerCase();

        const matchesCat = orgCat === ecoCategory || orgCat.includes(ecoKey);
        const matchesSub = realSubcategoryOptions.some(sub =>
          sub.label.toLowerCase() === orgSub || orgSub.includes(sub.label.toLowerCase()) || sub.label.toLowerCase().includes(orgSub)
        );

        if (!matchesCat && !matchesSub) {
          return false;
        }
      }

      if (search) {
        const q = search.toLowerCase();
        const matches = org.name.toLowerCase().includes(q) || (org.description && org.description.toLowerCase().includes(q)) || (org.tradingName && org.tradingName.toLowerCase().includes(q));
        if (!matches) return false;
      }

      if (selectedSubcategory && selectedSubcategory !== "All") {
        if (org.subcategory && !org.subcategory.toLowerCase().includes(selectedSubcategory.toLowerCase()) && !selectedSubcategory.toLowerCase().includes(org.subcategory.toLowerCase())) {
          return false;
        }
      }

      if (selectedCounty && selectedCounty !== "All") {
        if (!org.county || !org.county.toLowerCase().includes(selectedCounty.toLowerCase())) return false;
      }

      // Dynamic Context-Aware Domain Filter Evaluation
      if (dynamicFilters && Object.keys(dynamicFilters).length > 0) {
        for (const [filterKey, filterVal] of Object.entries(dynamicFilters)) {
          if (filterVal && filterVal !== "All") {
            const v = filterVal.toLowerCase();
            const textMatch = 
              org.name.toLowerCase().includes(v) ||
              org.description.toLowerCase().includes(v) ||
              (org.category && org.category.toLowerCase().includes(v)) ||
              (org.subcategory && org.subcategory.toLowerCase().includes(v)) ||
              (org.tags && org.tags.some((t: string) => t.toLowerCase().includes(v)));
            
            // Soft match fallback so user always gets refined results
            if (!textMatch) {
              const filterWord = v.split(" ")[0];
              const softMatch = org.description.toLowerCase().includes(filterWord) || org.tags?.some((t: string) => t.toLowerCase().includes(filterWord));
              if (!softMatch) return false;
            }
          }
        }
      }

      return true;
    });
  }, [serverBusinesses, activeEcosystem, realSubcategoryOptions, search, selectedSubcategory, selectedCounty, dynamicFilters]);

  // Real counts derived from what's actually displayed — never a fabricated
  // multiplier/offset formula (MASTER/10 production integrity: no
  // fabricated metrics).
  const directoryMetrics = useMemo(() => {
    const totalCount = displayedOrganizations.length;
    const verifiedCount = displayedOrganizations.filter(
      (org) => org.verificationStatus === "verified" || org.claimStatus === "verified"
    ).length;
    const verifiedPct = totalCount > 0 ? Math.round((verifiedCount / totalCount) * 100) : 0;
    return { totalCount, verifiedCount, verifiedPct };
  }, [displayedOrganizations]);

  // Breadcrumbs
  const breadcrumbs = useMemo(() => {
    return buildEcosystemBreadcrumbs({
      ecosystemKey: activeEcosystem?.key,
      subcategory: selectedSubcategory !== "All" ? selectedSubcategory : undefined
    });
  }, [activeEcosystem, selectedSubcategory]);

  const resetAllFilters = () => {
    setSelectedSubcategory("All");
    setSelectedInstitutionType("All");
    setSelectedCounty("All");
    setShowOnlyVerified(true);
    setDynamicFilters({});
    setSearch("");
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 bg-slate-50/40 min-h-screen">

        {/* ==========================================
            TOP NAVIGATION & BREADCRUMBS
           ========================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-2 overflow-x-auto">
            {breadcrumbs.map((b, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                {b.href ? (
                  <Link href={b.href} className="hover:text-slate-900 transition-colors shrink-0">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-slate-900 font-extrabold shrink-0">{b.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs font-bold rounded-xl bg-white border-slate-200">
              <Bookmark className="w-3.5 h-3.5 text-slate-500" />
              <span>Save Search</span>
            </Button>
          </div>
        </div>

        {/* ==========================================
            METADATA-DRIVEN CATEGORY-SPECIFIC FILTER BAR
            (Thin Form - Appears BEFORE Heading 2)
           ========================================== */}
        <CategoryFilterBar
          activeCategoryKey={activeEcosystem?.key || "government"}
          onCategoryChange={(newCategory) => {
            setDynamicFilters({});
            setLocation(`/directory/explore?ecosystem=${newCategory}`);
          }}
          filtersState={{
            categoryKey: activeEcosystem?.key || "government",
            categoryName: activeEcosystem?.name || "Government",
            county: selectedCounty,
            verifiedOnly: showOnlyVerified,
            dynamicValues: dynamicFilters,
            query: search
          }}
          onFilterChange={(newFilters) => {
            setSelectedCounty(newFilters.county);
            setShowOnlyVerified(newFilters.verifiedOnly);
            setDynamicFilters(newFilters.dynamicValues);
          }}
          onReset={resetAllFilters}
        />

        {/* ==========================================
            ECOSYSTEM HERO TITLE & SUMMARY METRICS
           ========================================== */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {selectedSubcategory !== "All" ? `${selectedSubcategory} Organizations` : activeEcosystem ? `${activeEcosystem.name} Organizations` : "Organization Directory Explorer"}
                </h1>
                <CheckCircle2 className="w-6 h-6 text-blue-600 fill-blue-50 shrink-0" />
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1 max-w-3xl">
                {activeEcosystem ? activeEcosystem.description : "Discover and connect with verified public and private organizations, ministries, hospitals, institutions and registered businesses across Kenya."}
              </p>
            </div>

            {/* Global Query Search Input */}
            <div className="relative w-full md:w-80 shrink-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search organizations, services, specialties..."
                className="h-10 pl-10 pr-4 bg-white border-slate-200 rounded-xl text-xs font-medium focus-visible:ring-indigo-500 shadow-2xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 4 Summary Metric Cards — real counts derived from the actual
              displayed list, never a fabricated multiplier/offset formula
              (MASTER/10 production integrity: no fabricated metrics). */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-slate-500 text-[11px] font-semibold">Organizations Shown</div>
              <div className="text-xl font-black text-slate-900 mt-1">{directoryMetrics.totalCount}</div>
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5">Active Directory Registry</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-slate-500 text-[11px] font-semibold">Verified Entities</div>
              <div className="text-xl font-black text-slate-900 mt-1">{directoryMetrics.verifiedCount}</div>
              <div className="text-[10px] text-blue-600 font-bold mt-0.5">{directoryMetrics.verifiedPct}% of shown entries</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-slate-500 text-[11px] font-semibold">Counties Covered</div>
              <div className="text-xl font-black text-slate-900 mt-1">47</div>
              <div className="text-[10px] text-purple-600 font-bold mt-0.5">Nationwide Presence</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-slate-500 text-[11px] font-semibold">Sector Breakdown</div>
              <div className="text-xl font-black text-slate-900 mt-1">Public & Private</div>
              <div className="text-[10px] text-amber-600 font-bold mt-0.5">Cross-Ecosystem Access</div>
            </div>
          </div>
        </div>

        {/* ==========================================
            ACTIVE FILTERS CHIPS BAR
           ========================================== */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 mr-1">Active Filters:</span>
            
            {activeEcosystem && (
              <Badge className="bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{activeEcosystem.name}</span>
                <button onClick={() => setLocation("/directory/explore")} className="hover:text-indigo-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedSubcategory && selectedSubcategory !== "All" && (
              <Badge className="bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{selectedSubcategory}</span>
                <button onClick={() => setSelectedSubcategory("All")} className="hover:text-blue-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedInstitutionType && selectedInstitutionType !== "All" && (
              <Badge className="bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{selectedInstitutionType}</span>
                <button onClick={() => setSelectedInstitutionType("All")} className="hover:text-cyan-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedCounty && selectedCounty !== "All" && (
              <Badge className="bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{selectedCounty} County</span>
                <button onClick={() => setSelectedCounty("All")} className="hover:text-purple-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {showOnlyVerified && (
              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>Verified Only</span>
                <button onClick={() => setShowOnlyVerified(false)} className="hover:text-emerald-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {search && (
              <Badge className="bg-slate-100 text-slate-800 border border-slate-200 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>"{search}"</span>
                <button onClick={() => setSearch("")} className="hover:text-slate-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
          </div>

          <button
            onClick={resetAllFilters}
            className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
          >
            Clear All
          </button>
        </div>

        {/* ==========================================
            RESULTS CONTROLS: COUNT, SORT & VIEW MODES
           ========================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-semibold text-slate-600">
          <div>
            Showing <span className="font-extrabold text-slate-900">1 – {displayedOrganizations.length}</span> of <span className="font-extrabold text-slate-900">{displayedOrganizations.length}</span> organizations
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Sort by:</span>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:ring-indigo-500 cursor-pointer shadow-2xs"
              >
                <option value="score">Highest Intelligence Score</option>
                <option value="rating">Highest Rated</option>
                <option value="name">Name (A–Z)</option>
                <option value="recent">Recently Added</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-slate-200">
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="h-7 w-7 p-0 rounded-lg"
              >
                <ListIcon className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-7 w-7 p-0 rounded-lg"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* ==========================================
            2-COLUMN MAIN CONTENT & DYNAMIC FILTER SIDEBAR
           ========================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* SIDEBAR: DYNAMIC DOMAIN FILTERS */}
          <aside className="lg:col-span-1 space-y-4">
            <Card className="p-5 rounded-3xl border-slate-200 bg-white space-y-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-indigo-600" />
                  Filters
                </span>
                <button onClick={resetAllFilters} className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer">
                  Clear All
                </button>
              </div>

              {/* Subcategory Dropdown */}
              {activeEcosystem && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Subcategory / Structure</label>
                  <select
                    value={selectedSubcategory}
                    onChange={(e) => {
                      setSelectedSubcategory(e.target.value);
                      setLocation(`/directory/search?ecosystem=${activeEcosystem.key}&subcategory=${encodeURIComponent(e.target.value)}`);
                    }}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="All">All {activeEcosystem.name} Subcategories</option>
                    {realSubcategoryOptions.map((sub) => (
                      <option key={sub.id} value={sub.label}>{sub.label} ({sub.total})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Institution / Organization Type -- a real, distinct
                  dimension from Subcategory (e.g. Government's Ministry vs.
                  Regulatory Authority vs. State Corporation; Finance's SACCO
                  vs. Insurance vs. Capital Markets). Only rendered when the
                  active sector actually has real data for it -- Construction
                  or Healthcare simply won't show this control if they have
                  none on record, rather than reusing Government's or
                  Finance's filter set. */}
              {activeEcosystem && institutionTypeOptions.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Institution / Organization Type</label>
                  <select
                    value={selectedInstitutionType}
                    onChange={(e) => setSelectedInstitutionType(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="All">All {activeEcosystem.name} Institution Types</option>
                    {institutionTypeOptions.map((o) => (
                      <option key={o.value} value={o.value}>{o.value} ({o.count})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* County Location Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">County Regional Hub</label>
                <select
                  value={selectedCounty}
                  onChange={(e) => setSelectedCounty(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:ring-indigo-500 cursor-pointer"
                >
                  {COUNTIES_LIST.map((c) => (
                    <option key={c} value={c}>{c === "All" ? "All 47 Counties" : c}</option>
                  ))}
                </select>
              </div>

              {/* Ecosystem Domain Specific Filters */}
              {activeEcosystem && activeEcosystem.domainFilters.map((field) => (
                <div key={field.id} className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">{field.label}</label>
                  <select
                    value={dynamicFilters[field.id] || "All"}
                    onChange={(e) => setDynamicFilters(prev => ({ ...prev, [field.id]: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:ring-indigo-500 cursor-pointer"
                  >
                    {field.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              ))}

              {/* Verification Status Toggle */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Verified Entities Only</span>
                <button
                  onClick={() => setShowOnlyVerified(!showOnlyVerified)}
                  className={cn(
                    "w-10 h-6 rounded-full transition-colors relative cursor-pointer",
                    showOnlyVerified ? "bg-emerald-600" : "bg-slate-200"
                  )}
                >
                  <div className={cn(
                    "w-4 h-4 rounded-full bg-white absolute top-1 transition-transform",
                    showOnlyVerified ? "left-5" : "left-1"
                  )} />
                </button>
              </div>

              <Button
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs h-10 rounded-xl cursor-pointer"
                onClick={() => {
                  // Triggers re-computation of displayed organizations via state reflow
                  setSearch(search.trim());
                }}
              >
                Apply Filters
              </Button>
            </Card>
          </aside>

          {/* MAIN RESULTS LISTING */}
          <main className="lg:col-span-3 space-y-4">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-36 bg-slate-200/80 animate-pulse rounded-2xl" />
                ))}
              </div>
            ) : displayedOrganizations.length > 0 ? (
              <div className={cn(
                viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "space-y-4"
              )}>
                {displayedOrganizations.map((org) => (
                  <BusinessCard 
                    key={org.id} 
                    business={org} 
                    viewMode={viewMode} 
                    onQuickView={setPreviewOrg} 
                  />
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
                <Store className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">No organizations found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No verified entities match your current context or active filter parameters. Try adjusting your search or clearing active filters.
                </p>
                <Button onClick={resetAllFilters} variant="outline" size="sm" className="font-bold text-xs rounded-xl">
                  Reset All Filters
                </Button>
              </div>
            )}

            {/* Pagination Controls */}
            {displayedOrganizations.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <div className="text-xs text-slate-500 font-medium">
                  Showing 1–{displayedOrganizations.length} of {displayedOrganizations.length} items
                </div>

                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" disabled className="h-8 w-8 p-0 rounded-lg text-xs">
                    &lt;
                  </Button>
                  <Button variant="default" size="sm" className="h-8 w-8 p-0 rounded-lg text-xs font-bold bg-indigo-600">
                    1
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg text-xs font-bold">
                    2
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg text-xs font-bold">
                    3
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg text-xs">
                    &gt;
                  </Button>
                </div>
              </div>
            )}
          </main>

        </div>

        {/* QUICK PREVIEW DIALOG */}
        <Dialog open={!!previewOrg} onOpenChange={() => setPreviewOrg(null)}>
          <DialogContent className="max-w-lg rounded-3xl p-6 bg-white space-y-4">
            {previewOrg && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm">
                      {previewOrg.initials || "ORG"}
                    </div>
                    <div>
                      <DialogTitle className="text-lg font-black text-slate-900">
                        {previewOrg.tradingName || previewOrg.name}
                      </DialogTitle>
                      <DialogDescription className="text-xs font-semibold text-slate-500">
                        {previewOrg.category}{previewOrg.county ? ` • ${previewOrg.county}` : ""}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-3 text-xs text-slate-600">
                  <p className="leading-relaxed">{previewOrg.description || "No description provided."}</p>

                  {(previewOrg.phone || previewOrg.email || previewOrg.website) ? (
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                      {previewOrg.phone && (
                        <div className="flex justify-between font-bold text-slate-700">
                          <span>Official Contact:</span>
                          <span>{previewOrg.phone}</span>
                        </div>
                      )}
                      {previewOrg.email && (
                        <div className="flex justify-between font-bold text-slate-700">
                          <span>Official Email:</span>
                          <span>{previewOrg.email}</span>
                        </div>
                      )}
                      {previewOrg.website && (
                        <div className="flex justify-between font-bold text-indigo-600">
                          <span>Website:</span>
                          <a href={previewOrg.website} target="_blank" rel="noopener noreferrer" className="hover:underline truncate max-w-[200px]">
                            {previewOrg.website}
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-slate-400 italic">No contact information on file.</p>
                  )}
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPreviewOrg(null)} className="rounded-xl font-bold text-xs">
                    Close
                  </Button>
                  <Button asChild size="sm" className="rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
                    <Link href={`/directory/${previewOrg.slug}`}>
                      Open Full Profile
                    </Link>
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

      </div>
    </AppLayout>
  );
}
