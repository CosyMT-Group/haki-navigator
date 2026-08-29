import React, { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InteractiveRow } from "@/components/InteractiveRow";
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
  EcosystemDefinition
} from "@/lib/ecosystemIntelligence";
import { RefreshCw, AlertTriangle } from "lucide-react";

// Module 4 Trending Intelligence Streams
const TRENDING_STREAMS = [
  { id: "verified", name: "Recently Verified", icon: ShieldCheck, color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  { id: "viewed", name: "Most Viewed", icon: Sparkles, color: "text-indigo-600 bg-indigo-50 border-indigo-200" },
  { id: "trust", name: "Highest Trust Score", icon: Star, color: "text-amber-600 bg-amber-50 border-amber-200" },
  { id: "updated", name: "Recently Updated", icon: CheckCircle2, color: "text-blue-600 bg-blue-50 border-blue-200" },
  { id: "near", name: "Organizations Near You", icon: MapPin, color: "text-purple-600 bg-purple-50 border-purple-200" },
];

// Helper to assign distinct circular icons and color palettes to subcategory rows
function getSubcategoryRowVisuals(sub: { name: string }, index: number) {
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
  const { data: sectorTaxonomyData, isLoading: isTaxonomyLoading, isError: isTaxonomyError, refetch: refetchTaxonomy } = trpc.businesses.getSectorTaxonomy.useQuery();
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

  // Real, database-derived stats for the currently selected ecosystem,
  // resolved via the canonical taxonomy (activeEcosystem.categoryName
  // matches the label of the top-level -- parentSlug null -- taxonomy node).
  const ecoTaxonomyNode = activeEcosystem
    ? taxonomy.find(t => t.parentSlug === null && t.label === activeEcosystem.categoryName)
    : undefined;
  const ecoStats = ecoTaxonomyNode;

  // Structure rows: this used to render client/src/lib/ecosystemIntelligence.ts's
  // static, hand-authored subcategory list (e.g. "Commercial Banks", "SACCOs")
  // and look up a count for each by matching its name against the real taxonomy
  // -- but the real taxonomy's actual child labels (backfilled straight from
  // business_profiles.subcategory, e.g. "Banking & Financial Services",
  // "SACCO — Deposit Taking") never matched those hand-authored names, so
  // every row showed 0 regardless of how many real organizations existed.
  // Now the rows themselves come directly from the real taxonomy children of
  // the active ecosystem's top-level node, so a row only exists if real
  // organizations back it, its count is never wrong, and a newly-classified
  // organization's category automatically produces (or grows) its own row
  // without any static list needing to be hand-updated.
  const realSubcategories = useMemo(() => {
    if (!ecoTaxonomyNode) return [];
    return taxonomy
      .filter(t => t.parentSlug === ecoTaxonomyNode.slug)
      .sort((a, b) => b.total - a.total);
  }, [taxonomy, ecoTaxonomyNode]);

  const subcategoriesToDisplay = useMemo(() => {
    let list = realSubcategories;
    if (categoryQuery.trim()) {
      const q = categoryQuery.toLowerCase();
      list = list.filter(sub => sub.label.toLowerCase().includes(q));
    }
    return list;
  }, [realSubcategories, categoryQuery]);

  // Organizations classified only at the top level (no finer subcategory on
  // record) -- real, and not represented by any structure row below, so they
  // must stay reachable via the "View all" fallback rather than disappearing.
  const uncategorizedCount = ecoStats
    ? Math.max(0, ecoStats.total - realSubcategories.reduce((sum, s) => sum + s.total, 0))
    : 0;
  const verifiedPercentLabel = ecoStats && ecoStats.total > 0
    ? `${Math.round((ecoStats.verified / ecoStats.total) * 1000) / 10}%`
    : "—";

  // Without this, a slow/failed taxonomy fetch rendered every stat as 0/—
  // and the "no structure breakdown" empty state, indistinguishable from a
  // sector that genuinely has no data on record.
  if (isTaxonomyLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 bg-muted/40 min-h-screen">
        <div className="h-8 w-64 rounded-xl skeleton" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-20 rounded-2xl skeleton" />)}
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-20 rounded-2xl skeleton" />)}
        </div>
      </div>
    );
  }

  if (isTaxonomyError) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 bg-muted/40 min-h-screen">
        <div className="mx-auto max-w-sm text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
          <p className="text-sm font-bold text-foreground">Couldn't load the organization directory.</p>
          <p className="text-xs text-muted-foreground">This is a connection problem, not a sign there's nothing here.</p>
          <Button variant="outline" size="sm" onClick={() => refetchTaxonomy()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8 bg-muted/40 min-h-screen">

        {/* Breadcrumb Navigation Trail */}
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <div className="flex items-center gap-2 overflow-x-auto">
            {breadcrumbs.map((b, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                {b.href ? (
                  <Link href={b.href} className="hover:text-foreground transition-colors shrink-0">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-foreground font-extrabold shrink-0">{b.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <Link href="/directory">
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs font-bold text-foreground hover:bg-muted rounded-xl">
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
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-card text-foreground border-border hover:bg-muted hover:border-primary/30"
                )}
              >
                <Icon className={cn("w-3.5 h-3.5", isSelected ? "text-primary-foreground" : "text-muted-foreground")} />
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
                <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-2xs">
                  <activeEcosystem.icon className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                      {activeEcosystem.name}
                    </h1>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-50 shrink-0" />
                  </div>
                  <p className="text-muted-foreground text-xs sm:text-sm font-medium mt-0.5 max-w-2xl">
                    {activeEcosystem.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Metric Summary Cards Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-foreground leading-tight">{(ecoStats?.total ?? 0).toLocaleString()}</div>
                  <div className="text-[11px] text-muted-foreground font-semibold">Organizations</div>
                </div>
              </div>

              <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-foreground leading-tight">{ecoStats?.counties.length ?? 0}</div>
                  <div className="text-[11px] text-muted-foreground font-semibold">Counties</div>
                </div>
              </div>

              <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-foreground leading-tight">{verifiedPercentLabel}</div>
                  <div className="text-[11px] text-muted-foreground font-semibold">Verified</div>
                </div>
              </div>

              <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-foreground leading-tight">{(ecoStats?.services ?? 0).toLocaleString()}</div>
                  <div className="text-[11px] text-muted-foreground font-semibold">Services</div>
                </div>
              </div>
            </div>

            {/* ==========================================
                SECTION 2: ECOSYSTEM STRUCTURE CONTAINER
               ========================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-foreground">
                    {activeEcosystem.name.split("&")[0].trim()} Structure
                  </h2>
                  <button title="Organizational taxonomy hierarchy" className="text-muted-foreground hover:text-foreground">
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </div>

                {/* Search in Structure */}
                <div className="relative w-48 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Filter structures..."
                    value={categoryQuery}
                    onChange={(e) => setCategoryQuery(e.target.value)}
                    className="h-8 pl-8 pr-8 text-xs bg-card border-border rounded-xl"
                  />
                  {categoryQuery && (
                    <button
                      onClick={() => setCategoryQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Clear structure filter"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* STRUCTURE ROW LIST -- driven by real taxonomy children, not a
                  hand-authored static list, so it self-updates as real
                  organizations are classified. */}
              {subcategoriesToDisplay.length > 0 || uncategorizedCount > 0 ? (
                <div className="bg-card rounded-3xl border border-border shadow-2xs overflow-hidden divide-y divide-border">
                  {subcategoriesToDisplay.map((sub, idx) => {
                    const visuals = getSubcategoryRowVisuals({ name: sub.label }, idx);
                    const IconComponent = visuals.icon;
                    const numericCount = sub.total.toLocaleString();

                    return (
                      <InteractiveRow
                        key={sub.id}
                        onActivate={() => {
                          setLocation(`/directory/search?ecosystem=${activeEcosystem.key}&subcategory=${encodeURIComponent(sub.label)}`);
                        }}
                        className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-muted/80 transition-colors cursor-pointer group"
                      >
                        {/* Left Group: Icon + Title & Subtitle */}
                        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                          <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs group-hover:scale-105 transition-transform", visuals.color)}>
                            <IconComponent className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black text-foreground group-hover:text-primary transition-colors truncate">
                              {sub.label}
                            </h3>
                            <p className="text-xs text-muted-foreground font-medium line-clamp-1 mt-0.5">
                              {sub.counties.length} {sub.counties.length === 1 ? "county" : "counties"} · {sub.verified} verified
                            </p>
                          </div>
                        </div>

                        {/* Right Group: Count Badge + View All Link */}
                        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                          <Badge className="bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 font-extrabold text-xs px-2.5 py-0.5 rounded-full">
                            {numericCount}
                          </Badge>

                          <span className="text-primary group-hover:text-primary/70 font-extrabold text-xs sm:text-sm flex items-center gap-1 transition-transform group-hover:translate-x-1 whitespace-nowrap">
                            <span>View All</span>
                            <ArrowRight className="w-4 h-4" />
                          </span>
                        </div>
                      </InteractiveRow>
                    );
                  })}

                  {/* Organizations classified under this sector but not under any
                      of the structure rows above -- real, and must stay reachable
                      rather than silently vanishing from the count. */}
                  {uncategorizedCount > 0 && !categoryQuery.trim() && (
                    <InteractiveRow
                      onActivate={() => setLocation(`/directory/search?ecosystem=${activeEcosystem.key}`)}
                      className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-muted/80 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                        <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs bg-muted text-muted-foreground border-border">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-black text-foreground group-hover:text-primary transition-colors truncate">
                            Other {activeEcosystem.name.split("&")[0].trim()} Organizations
                          </h3>
                          <p className="text-xs text-muted-foreground font-medium line-clamp-1 mt-0.5">
                            Classified at sector level, no finer structure on record yet
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                        <Badge className="bg-muted hover:bg-border text-foreground border border-border font-extrabold text-xs px-2.5 py-0.5 rounded-full">
                          {uncategorizedCount.toLocaleString()}
                        </Badge>
                        <span className="text-primary group-hover:text-primary/70 font-extrabold text-xs sm:text-sm flex items-center gap-1 transition-transform group-hover:translate-x-1 whitespace-nowrap">
                          <span>View All</span>
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </InteractiveRow>
                  )}
                </div>
              ) : (
                <div className="bg-card rounded-3xl border border-border shadow-2xs p-8 text-center space-y-2">
                  <p className="text-sm font-bold text-foreground">No structure breakdown recorded for this sector yet.</p>
                  <button
                    onClick={() => setLocation(`/directory/search?ecosystem=${activeEcosystem.key}`)}
                    className="text-primary hover:text-primary/70 font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View all {activeEcosystem.name.split("&")[0].trim()} organizations</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==========================================
            MODULE 4: TRENDING INTELLIGENCE STREAMS
           ========================================== */}
        <section className="space-y-4 pt-4 border-t border-border/60">
          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
              DYNAMIC INTELLIGENCE STREAMS
            </h2>
            <p className="text-sm font-extrabold text-foreground">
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
                  className="p-4 rounded-2xl bg-card border border-border hover:border-primary/40 shadow-2xs text-left space-y-2 cursor-pointer transition-all hover:scale-[1.02]"
                >
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center border", stream.color)}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-foreground block">{stream.name}</span>
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold">Live Stream</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

      </div>

  );
}

