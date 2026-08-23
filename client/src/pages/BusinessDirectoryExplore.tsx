import React, { useState, useMemo } from "react";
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
  ArrowRight,
  Filter,
  ArrowLeft,
  Star,
  CheckCircle2,
  Building2,
  X,
  Sparkles,
  Compass,
  Lock,
  RotateCcw,
  Landmark,
  Briefcase,
  Layers,
  Users,
  Scale,
  Gavel,
  HelpCircle,
  Info,
  Shield,
  HeartPulse,
  GraduationCap,
  HardHat,
  Leaf,
  Globe
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  ECOSYSTEMS, 
  getEcosystem, 
  buildEcosystemBreadcrumbs, 
  EcosystemDefinition,
  EcosystemSubcategory 
} from "@/lib/ecosystemIntelligence";

// Module 4 Trending Intelligence Streams
const TRENDING_STREAMS = [
  { id: "verified", name: "Recently Verified", icon: ShieldCheck, color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  { id: "viewed", name: "Most Viewed", icon: Sparkles, color: "text-indigo-600 bg-indigo-50 border-indigo-200" },
  { id: "trust", name: "Highest Trust Score", icon: Star, color: "text-amber-600 bg-amber-50 border-amber-200" },
  { id: "updated", name: "Recently Updated", icon: CheckCircle2, color: "text-blue-600 bg-blue-50 border-blue-200" },
  { id: "near", name: "Organizations Near You", icon: MapPin, color: "text-purple-600 bg-purple-50 border-purple-200" },
];

// Helper to assign distinct circular icons and color palettes to subcategory rows
function getSubcategoryRowVisuals(sub: EcosystemSubcategory, index: number) {
  const nameLower = sub.name.toLowerCase();
  
  if (nameLower.includes("executive") || nameLower.includes("presidency")) {
    return { icon: Landmark, color: "bg-blue-50 text-blue-600 border-blue-100" };
  }
  if (nameLower.includes("ministr")) {
    return { icon: Briefcase, color: "bg-emerald-50 text-emerald-600 border-emerald-100" };
  }
  if (nameLower.includes("department") || nameLower.includes("state")) {
    return { icon: Layers, color: "bg-purple-50 text-purple-600 border-purple-100" };
  }
  if (nameLower.includes("parastatal") || nameLower.includes("corporation") || nameLower.includes("hospital") || nameLower.includes("bank")) {
    return { icon: Users, color: "bg-amber-50 text-amber-600 border-amber-100" };
  }
  if (nameLower.includes("commission") || nameLower.includes("clinic")) {
    return { icon: ShieldCheck, color: "bg-teal-50 text-teal-600 border-teal-100" };
  }
  if (nameLower.includes("office") || nameLower.includes("independent") || nameLower.includes("pharmac")) {
    return { icon: Scale, color: "bg-rose-50 text-rose-600 border-rose-100" };
  }
  if (nameLower.includes("regulat") || nameLower.includes("authorit") || nameLower.includes("lab")) {
    return { icon: Shield, color: "bg-indigo-50 text-indigo-600 border-indigo-100" };
  }
  if (nameLower.includes("county") || nameLower.includes("local") || nameLower.includes("sub-county")) {
    return { icon: MapPin, color: "bg-pink-50 text-pink-600 border-pink-100" };
  }

  // Fallback palette cycling
  const palettes = [
    { icon: Building2, color: "bg-blue-50 text-blue-600 border-blue-100" },
    { icon: Briefcase, color: "bg-emerald-50 text-emerald-600 border-emerald-100" },
    { icon: Layers, color: "bg-purple-50 text-purple-600 border-purple-100" },
    { icon: Users, color: "bg-amber-50 text-amber-600 border-amber-100" },
    { icon: ShieldCheck, color: "bg-teal-50 text-teal-600 border-teal-100" },
    { icon: Scale, color: "bg-indigo-50 text-indigo-600 border-indigo-100" }
  ];
  return palettes[index % palettes.length];
}

export default function BusinessDirectoryExplore() {
  const [, setLocation] = useLocation();

  // Forensic investigation fix + category-normalization follow-up: every
  // count on this page used to be a fabricated static string (e.g.
  // "42 Banks") or a hardcoded fallback array, regardless of what the
  // database actually held. Real counts, sourced from the canonical
  // organization_sector_taxonomy every organization was backfilled
  // against (not raw free text), respecting the same active/orgType
  // filter as the Directory's own search and count queries.
  const { data: sectorTaxonomyData } = trpc.businesses.getSectorTaxonomy.useQuery();
  const taxonomy = sectorTaxonomyData?.taxonomy ?? [];

  // Search parameters & states
  const searchParams = new URLSearchParams(window.location.search);
  const ecoParam = searchParams.get("ecosystem") || searchParams.get("category") || "";

  // Get active ecosystem (defaults to Government if not specified)
  const activeEcosystem = useMemo(() => {
    return getEcosystem(ecoParam) || getEcosystem("government");
  }, [ecoParam]);

  const [categoryQuery, setCategoryQuery] = useState("");

  // Breadcrumbs
  const breadcrumbs = useMemo(() => {
    return buildEcosystemBreadcrumbs({
      ecosystemKey: activeEcosystem?.key
    });
  }, [activeEcosystem]);

  // Subcategories to display
  const subcategoriesToDisplay = useMemo(() => {
    if (!activeEcosystem) return [];
    let list = activeEcosystem.subcategories;
    if (categoryQuery.trim()) {
      const q = categoryQuery.toLowerCase();
      list = list.filter(sub => 
        sub.name.toLowerCase().includes(q) ||
        sub.description.toLowerCase().includes(q) ||
        sub.examples.some(ex => ex.toLowerCase().includes(q))
      );
    }
    return list;
  }, [activeEcosystem, categoryQuery]);

  // Real, database-derived stats for the currently selected ecosystem,
  // resolved via the canonical taxonomy (activeEcosystem.categoryName
  // matches the label of the top-level -- parentSlug null -- taxonomy node).
  const ecoTaxonomyNode = activeEcosystem
    ? taxonomy.find(t => t.parentSlug === null && t.label === activeEcosystem.categoryName)
    : undefined;
  const ecoStats = ecoTaxonomyNode;
  const verifiedPercentLabel = ecoStats && ecoStats.total > 0
    ? `${Math.round((ecoStats.verified / ecoStats.total) * 1000) / 10}%`
    : "—";

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8 bg-slate-50/40 min-h-screen">
        
        {/* Breadcrumb Navigation Trail */}
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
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

          <Link href="/directory">
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-xl">
              <ArrowLeft className="w-4 h-4" />
              <span>Gateway (Phase 1)</span>
            </Button>
          </Link>
        </div>

        {/* ECOSYSTEM QUICK SWITCHER TABS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {ECOSYSTEMS.map((eco) => {
            const isSelected = activeEcosystem?.key === eco.key;
            const Icon = eco.icon;
            return (
              <button
                key={eco.id}
                onClick={() => setLocation(`/directory/explore?ecosystem=${eco.key}`)}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer shrink-0",
                  isSelected 
                    ? "bg-slate-900 text-white border-slate-900 shadow-xs" 
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                )}
              >
                <Icon className={cn("w-3.5 h-3.5", isSelected ? "text-indigo-300" : "text-slate-500")} />
                <span>{eco.name.split("&")[0].trim()}</span>
              </button>
            );
          })}
        </div>

        {/* ==========================================
            SECTION 1: ECOSYSTEM HERO HEADER
           ========================================== */}
        {activeEcosystem && (
          <div className="space-y-6">
            {/* Header Block */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50/80 border border-indigo-100 flex items-center justify-center text-indigo-700 shrink-0 shadow-2xs">
                  <activeEcosystem.icon className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      {activeEcosystem.name}
                    </h1>
                    <CheckCircle2 className="w-5 h-5 text-blue-600 fill-blue-50 shrink-0" />
                  </div>
                  <p className="text-slate-600 text-xs sm:text-sm font-medium mt-0.5 max-w-2xl">
                    {activeEcosystem.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Metric Summary Cards Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-slate-900 leading-tight">{(ecoStats?.total ?? 0).toLocaleString()}</div>
                  <div className="text-[11px] text-slate-500 font-semibold">Organizations</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-slate-900 leading-tight">{ecoStats?.counties.length ?? 0}</div>
                  <div className="text-[11px] text-slate-500 font-semibold">Counties</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-slate-900 leading-tight">{verifiedPercentLabel}</div>
                  <div className="text-[11px] text-slate-500 font-semibold">Verified</div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-slate-900 leading-tight">{(ecoStats?.services ?? 0).toLocaleString()}</div>
                  <div className="text-[11px] text-slate-500 font-semibold">Services</div>
                </div>
              </div>
            </div>

            {/* ==========================================
                SECTION 2: ECOSYSTEM STRUCTURE CONTAINER
               ========================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-slate-900">
                    {activeEcosystem.name.split("&")[0].trim()} Structure
                  </h2>
                  <button title="Organizational taxonomy hierarchy" className="text-slate-400 hover:text-slate-600">
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </div>

                {/* Search in Structure */}
                <div className="relative w-48 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <Input
                    placeholder="Filter structures..."
                    value={categoryQuery}
                    onChange={(e) => setCategoryQuery(e.target.value)}
                    className="h-8 pl-8 pr-3 text-xs bg-white border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* REFERENCE-LOCKED STRUCTURE ROW LIST CONTAINER */}
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden divide-y divide-slate-100">
                {subcategoriesToDisplay.map((sub, idx) => {
                  const visuals = getSubcategoryRowVisuals(sub, idx);
                  const IconComponent = visuals.icon;
                  const subTaxonomyNode = ecoTaxonomyNode
                    ? taxonomy.find(t => t.parentSlug === ecoTaxonomyNode.slug && t.label === sub.name)
                    : undefined;
                  const numericCount = (subTaxonomyNode?.total ?? 0).toLocaleString();

                  return (
                    <div
                      key={sub.id}
                      onClick={() => {
                        setLocation(`/directory/search?ecosystem=${activeEcosystem.key}&subcategory=${encodeURIComponent(sub.name)}`);
                      }}
                      className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Left Group: Icon + Title & Subtitle */}
                      <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                        <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs group-hover:scale-105 transition-transform", visuals.color)}>
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-black text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                            {sub.name}
                          </h3>
                          <p className="text-xs text-slate-500 font-medium line-clamp-1 mt-0.5">
                            {sub.description}
                          </p>
                        </div>
                      </div>

                      {/* Right Group: Count Badge + View All Link */}
                      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                        <Badge className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 font-extrabold text-xs px-2.5 py-0.5 rounded-full">
                          {numericCount}
                        </Badge>

                        <button className="text-blue-600 group-hover:text-blue-700 font-extrabold text-xs sm:text-sm flex items-center gap-1 transition-transform group-hover:translate-x-1 cursor-pointer whitespace-nowrap">
                          <span>View All</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            MODULE 4: TRENDING INTELLIGENCE STREAMS
           ========================================== */}
        <section className="space-y-4 pt-4 border-t border-slate-200/60">
          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-500">
              DYNAMIC INTELLIGENCE STREAMS
            </h2>
            <p className="text-sm font-extrabold text-slate-900">
              Real-time Organization Verification & Trust Streams
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {TRENDING_STREAMS.map((stream) => {
              const Icon = stream.icon;
              return (
                <button
                  key={stream.id}
                  onClick={() => setLocation(`/directory/search?${activeEcosystem ? `ecosystem=${activeEcosystem.key}&` : ''}filter=${stream.id}`)}
                  className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-indigo-400 shadow-2xs text-left space-y-2 cursor-pointer transition-all hover:scale-[1.02]"
                >
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center border", stream.color)}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-900 block">{stream.name}</span>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Live Stream</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

      </div>
    </AppLayout>
  );
}

