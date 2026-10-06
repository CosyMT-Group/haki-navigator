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

  // Frontend orchestration directive: Explore now drills through the REAL
  // taxonomy tree at ANY depth (not just one level before jumping to
  // search), using organizations.getTaxonomyChildrenWithCounts -- each
  // child's count is descendant-inclusive and computed live, never a
  // hand-authored or single-level-only number. getTaxonomyTree (a cheap,
  // ~600-row flat fetch) supplies ancestor-chain data for real breadcrumbs.
  type TaxonomyNode = { id: number; slug: string; parentSlug: string | null; label: string; description: string | null; level: number; isLeaf: boolean; sortOrder: number };
  const { data: fullTree } = trpc.organizations.getTaxonomyTree.useQuery();
  const tree: TaxonomyNode[] = fullTree ?? [];
  const nodeBySlug = useMemo(() => new Map<string, TaxonomyNode>(tree.map((t: TaxonomyNode) => [t.slug, t])), [tree]);

  // Search parameters & states
  const searchParams = new URLSearchParams(window.location.search);
  const ecoParam = searchParams.get("ecosystem") || searchParams.get("category") || "";
  const nodeParam = searchParams.get("node") || "";

  // Get active ecosystem (defaults to Government if not specified) -- still
  // used for its visual metadata (icon/description), not as the source of
  // truth for structure/counts.
  const activeEcosystem = useMemo(() => {
    return getEcosystem(ecoParam) || getEcosystem("government");
  }, [ecoParam]);

  // The real taxonomy node currently being viewed: an explicit ?node= slug
  // takes precedence (deeper drill-down), otherwise the active ecosystem's
  // own top-level (parentSlug null) node by label match.
  const ecoTopNode = useMemo(() => {
    if (!activeEcosystem) return undefined;
    return tree.find(t => t.parentSlug === null && t.label === activeEcosystem.categoryName);
  }, [tree, activeEcosystem]);
  const currentNodeSlug = nodeParam || ecoTopNode?.slug || null;
  const currentNode = currentNodeSlug ? nodeBySlug.get(currentNodeSlug) : undefined;
  const isAtEcosystemRoot = !!ecoTopNode && currentNodeSlug === ecoTopNode.slug;

  // Real ancestor chain (root -> ... -> current), walked from the flat tree
  // -- an actual breadcrumb reflecting where the user really is, not the
  // hand-rolled ecosystem-only trail this page used before.
  const realBreadcrumbs = useMemo(() => {
    const chain: Array<{ slug: string; label: string }> = [];
    let cursor = currentNode;
    let guard = 0;
    while (cursor && guard++ < 20) {
      chain.unshift({ slug: cursor.slug, label: cursor.label });
      cursor = cursor.parentSlug ? nodeBySlug.get(cursor.parentSlug) : undefined;
    }
    return chain;
  }, [currentNode, nodeBySlug]);

  const [categoryQuery, setCategoryQuery] = useState("");

  // Current node's own info (including its real, descendant-inclusive
  // count) comes from asking its PARENT's children list for itself -- works
  // uniformly whether current node is top-level (parentSlug null) or deep.
  const { data: siblingsWithCounts } = trpc.organizations.getTaxonomyChildrenWithCounts.useQuery(
    { parentSlug: currentNode?.parentSlug ?? null },
    { enabled: !!currentNode }
  );
  const currentNodeStats = siblingsWithCounts?.find(s => s.slug === currentNodeSlug);

  // Institution type / government level -- a real, distinct dimension from
  // the taxonomy tree itself (e.g. Government's Ministry vs. State
  // Corporation vs. Regulatory Authority), scoped to whatever node is
  // currently being viewed. Explore surfaces these as a second lens into
  // the same scope and hands off to Search (which does the actual
  // filtering, same as clicking "View all" on a structure row already
  // does) rather than re-implementing filtering here.
  const { data: institutionTypeChips } = trpc.organizations.getInstitutionTypes.useQuery(
    { sectorSlug: currentNodeSlug ?? undefined },
    { enabled: !!currentNodeSlug }
  );
  const institutionTypeOptions = useMemo(() => (institutionTypeChips ?? []).filter(t => t.count > 0), [institutionTypeChips]);
  const { data: governmentLevelChips } = trpc.organizations.getGovernmentLevels.useQuery(
    { sectorSlug: currentNodeSlug ?? undefined },
    { enabled: !!currentNodeSlug }
  );
  const governmentLevelOptions = useMemo(() => (governmentLevelChips ?? []).filter(l => l.count > 0), [governmentLevelChips]);

  function navigateToInstitutionType(code: string) {
    const params = new URLSearchParams();
    if (activeEcosystem?.key) params.set("ecosystem", activeEcosystem.key);
    if (currentNodeSlug && currentNodeSlug !== ecoTopNode?.slug) params.set("taxonomyNode", currentNodeSlug);
    params.set("institutionType", code);
    setLocation(`/directory/search?${params.toString()}`);
  }
  function navigateToGovernmentLevel(code: string) {
    const params = new URLSearchParams();
    if (activeEcosystem?.key) params.set("ecosystem", activeEcosystem.key);
    if (currentNodeSlug && currentNodeSlug !== ecoTopNode?.slug) params.set("taxonomyNode", currentNodeSlug);
    params.set("governmentLevel", code);
    setLocation(`/directory/search?${params.toString()}`);
  }

  // Real children of the current node, each with a real descendant-inclusive
  // count -- this IS the structure row list, no hand-authored list involved.
  const { data: childrenWithCounts, isLoading: isChildrenLoading, isError: isChildrenError, refetch: refetchChildren } = trpc.organizations.getTaxonomyChildrenWithCounts.useQuery(
    { parentSlug: currentNodeSlug },
    { enabled: !!currentNodeSlug }
  );
  const realSubcategories = useMemo(() => {
    return [...(childrenWithCounts ?? [])].sort((a, b) => b.count - a.count);
  }, [childrenWithCounts]);

  const subcategoriesToDisplay = useMemo(() => {
    let list = realSubcategories;
    if (categoryQuery.trim()) {
      const q = categoryQuery.toLowerCase();
      list = list.filter(sub => sub.label.toLowerCase().includes(q));
    }
    return list;
  }, [realSubcategories, categoryQuery]);

  // Real bug found live (user walkthrough, 2026-10-06): sectors where every
  // child category is still unpopulated (count 0) buried their only real
  // organizations behind 25+ identical "Not yet available" rows -- the
  // uncategorized bucket below, often the ONLY row with real data, sat dead
  // last. Split into what actually has something to show vs. what doesn't,
  // so real results are never scrolled past dozens of empty placeholders to
  // reach. Empty rows collapse behind an explicit toggle instead.
  const [showEmptyCategories, setShowEmptyCategories] = useState(false);
  const populatedSubcategories = useMemo(() => subcategoriesToDisplay.filter(s => s.count > 0), [subcategoriesToDisplay]);
  const emptySubcategories = useMemo(() => subcategoriesToDisplay.filter(s => s.count === 0), [subcategoriesToDisplay]);

  // Organizations classified directly on the current node (no finer child
  // category on record) -- real, and not represented by any structure row
  // below, so they must stay reachable via the "View all" fallback.
  const uncategorizedCount = currentNodeStats
    ? Math.max(0, currentNodeStats.count - realSubcategories.reduce((sum, s) => sum + s.count, 0))
    : 0;

  function navigateToNode(slug: string) {
    setLocation(`/directory/explore?ecosystem=${activeEcosystem?.key ?? ""}&node=${encodeURIComponent(slug)}`);
  }
  function navigateToListing(slug: string) {
    setLocation(`/directory/search?ecosystem=${activeEcosystem?.key ?? ""}&taxonomyNode=${encodeURIComponent(slug)}`);
  }

  const isTaxonomyLoading = isChildrenLoading && !fullTree;
  const isTaxonomyError = isChildrenError;
  function refetchTaxonomy() { refetchChildren(); }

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

        {/* Breadcrumb Navigation Trail -- a real ancestor chain walked from
            the taxonomy tree (root -> ... -> current node), not a hand-
            rolled ecosystem-only trail. Every crumb except the last is
            clickable and jumps straight back to that level. */}
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button onClick={() => setLocation("/directory")} className="hover:text-foreground transition-colors shrink-0">
              Organizations
            </button>
            {realBreadcrumbs.map((b, idx) => {
              const isLast = idx === realBreadcrumbs.length - 1;
              // The ecosystem's own top-level crumb uses the short display
              // name (same reasoning as the page header) -- every deeper
              // crumb is a real sub-category label, already concise.
              const crumbLabel = b.slug === ecoTopNode?.slug ? activeEcosystem?.displayName ?? b.label : b.label;
              return (
                <React.Fragment key={b.slug}>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  {isLast ? (
                    <span className="text-foreground font-extrabold shrink-0">{crumbLabel}</span>
                  ) : (
                    <button onClick={() => navigateToNode(b.slug)} className="hover:text-foreground transition-colors shrink-0">
                      {crumbLabel}
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <Link href="/directory">
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs font-bold text-foreground hover:bg-muted rounded-xl">
              <ArrowLeft className="w-4 h-4" />
              <span>Gateway (Phase 1)</span>
            </Button>
          </Link>
        </div>

        {/* Ecosystem switcher: a dropdown, not a 28-wide row of pill
            buttons. Found live (user walkthrough, 2026-10-06): a horizontal
            scrolling tab strip with every ecosystem on it reads as noise on
            a page whose actual job is showing ONE ecosystem's structure --
            and it duplicated the breadcrumb/gateway's own navigation. A
            select keeps "jump to a different ecosystem" reachable without
            competing with the page's real content for the top of the
            screen. */}
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground font-semibold shrink-0">Ecosystem</span>
          <select
            value={activeEcosystem?.key ?? ""}
            onChange={(e) => setLocation(`/directory/explore?ecosystem=${e.target.value}`)}
            className="h-9 max-w-xs rounded-xl border border-border bg-card px-3 text-sm font-bold text-foreground cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {ECOSYSTEMS.map((eco) => (
              <option key={eco.id} value={eco.key}>{eco.displayName}</option>
            ))}
          </select>
        </div>

        {/* ==========================================
            SECTION 1: ECOSYSTEM HERO HEADER
           ========================================== */}
        {activeEcosystem && (
          <div className="space-y-6">
            {/* Header Block */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-2xs">
                  <activeEcosystem.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    {/* At the ecosystem's own top level, lead with the short
                        display name (the long canonical taxonomy label reads
                        as noise in a 24-32px headline) -- the full name is
                        still right here as a subtitle, never lost. Once
                        drilled into a real sub-category, that node's own
                        (already concise) real label is the right headline. */}
                    <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                      {isAtEcosystemRoot ? activeEcosystem.displayName : currentNode?.label}
                    </h1>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 fill-emerald-50 shrink-0" />
                  </div>
                  {isAtEcosystemRoot && (
                    <p className="text-muted-foreground/70 text-[11px] font-semibold mt-0.5">{activeEcosystem.categoryName}</p>
                  )}
                  <p className="text-muted-foreground text-xs sm:text-sm font-medium mt-0.5 max-w-2xl">
                    {currentNode?.description || activeEcosystem.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Metric Summary Cards Row -- both numbers are real and directly
                available (no placeholder/fabricated stat is shown in place
                of one this page can't yet compute honestly). */}
            <div className="grid grid-cols-2 gap-3 max-w-md">
              <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-foreground leading-tight">{(currentNodeStats?.count ?? 0).toLocaleString()}</div>
                  <div className="text-[11px] text-muted-foreground font-semibold">Organizations</div>
                </div>
              </div>

              <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-lg font-black text-foreground leading-tight">{realSubcategories.length}</div>
                  <div className="text-[11px] text-muted-foreground font-semibold">Sub-categories</div>
                </div>
              </div>
            </div>

            {/* Institution Type / Government Level -- real chips, scoped to
                whatever node is currently being viewed, that hand off to
                Search with the filter pre-applied (same pattern as clicking
                a structure row below). Only renders when the current scope
                has real, non-zero data for either dimension. */}
            {(institutionTypeOptions.length > 0 || governmentLevelOptions.length > 0) && (
              <div className="space-y-3">
                {institutionTypeOptions.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Browse by Institution Type</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {institutionTypeOptions.map((t) => (
                        <button
                          key={t.code}
                          type="button"
                          onClick={() => navigateToInstitutionType(t.code)}
                          className="h-8 px-3 rounded-full text-xs font-bold border border-border bg-card hover:border-primary/40 hover:text-primary transition-colors"
                        >
                          {t.label} ({t.count})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {governmentLevelOptions.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Browse by Government Level</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {governmentLevelOptions.map((l) => (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => navigateToGovernmentLevel(l.code)}
                          className="h-8 px-3 rounded-full text-xs font-bold border border-border bg-card hover:border-primary/40 hover:text-primary transition-colors"
                        >
                          {l.label} ({l.count})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==========================================
                SECTION 2: ECOSYSTEM STRUCTURE CONTAINER
               ========================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-black text-foreground">
                    {isAtEcosystemRoot ? activeEcosystem.displayName : currentNode?.label} Structure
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
                  organizations are classified. Real results first (the
                  uncategorized bucket, then every populated subcategory,
                  already sorted by count); categories with nothing
                  classified yet collapse behind an explicit toggle instead
                  of burying real results under dozens of identical "Not yet
                  available" rows. */}
              {subcategoriesToDisplay.length > 0 || uncategorizedCount > 0 ? (
                <div className="bg-card rounded-3xl border border-border shadow-2xs overflow-hidden divide-y divide-border">
                  {/* Organizations classified directly on this node but not
                      under any child category -- real, and must stay
                      reachable rather than silently vanishing from the count.
                      Shown first: it's often the only row with real data. */}
                  {uncategorizedCount > 0 && !categoryQuery.trim() && currentNodeSlug && (
                    <InteractiveRow
                      onActivate={() => navigateToListing(currentNodeSlug)}
                      className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-muted/80 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                        <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs bg-primary/10 text-primary border-primary/20">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-black text-foreground group-hover:text-primary transition-colors truncate">
                            Other {isAtEcosystemRoot ? activeEcosystem.displayName : currentNode?.label} Organizations
                          </h3>
                          <p className="text-xs text-muted-foreground font-medium line-clamp-1 mt-0.5">
                            Classified here directly, no finer category on record yet
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                        <Badge className="bg-primary/10 hover:bg-primary/15 text-primary border-primary/20 font-extrabold text-xs px-2.5 py-0.5 rounded-full border">
                          {uncategorizedCount.toLocaleString()}
                        </Badge>
                        <span className="text-primary group-hover:text-primary/70 font-extrabold text-xs sm:text-sm flex items-center gap-1 transition-transform group-hover:translate-x-1 whitespace-nowrap">
                          <span>View All</span>
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </InteractiveRow>
                  )}

                  {populatedSubcategories.map((sub, idx) => {
                    const visuals = getSubcategoryRowVisuals({ name: sub.label }, idx);
                    const IconComponent = visuals.icon;
                    return (
                      <InteractiveRow
                        key={sub.id}
                        onActivate={() => {
                          // A leaf node has nothing further to drill into --
                          // go straight to the real organization listing.
                          // Anything else drills one level deeper within
                          // Explore, updating the breadcrumb trail.
                          if (sub.isLeaf) navigateToListing(sub.slug);
                          else navigateToNode(sub.slug);
                        }}
                        className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-muted/80 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                          <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs group-hover:scale-105 transition-transform", visuals.color)}>
                            <IconComponent className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black text-foreground group-hover:text-primary transition-colors truncate">
                              {sub.label}
                            </h3>
                            <p className="text-xs text-muted-foreground font-medium line-clamp-1 mt-0.5">
                              {sub.isLeaf ? "Organizations" : "Further categories inside"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                          <Badge className="font-extrabold text-xs px-2.5 py-0.5 rounded-full border bg-primary/10 hover:bg-primary/15 text-primary border-primary/20">
                            {sub.count.toLocaleString()}
                          </Badge>
                          <span className="text-primary group-hover:text-primary/70 font-extrabold text-xs sm:text-sm flex items-center gap-1 transition-transform group-hover:translate-x-1 whitespace-nowrap">
                            <span>{sub.isLeaf ? "View All" : "Browse"}</span>
                            <ArrowRight className="w-4 h-4" />
                          </span>
                        </div>
                      </InteractiveRow>
                    );
                  })}

                  {emptySubcategories.length > 0 && (
                    showEmptyCategories ? (
                      emptySubcategories.map((sub, idx) => {
                        const visuals = getSubcategoryRowVisuals({ name: sub.label }, idx);
                        const IconComponent = visuals.icon;
                        return (
                          <InteractiveRow
                            key={sub.id}
                            onActivate={() => { if (sub.isLeaf) navigateToListing(sub.slug); else navigateToNode(sub.slug); }}
                            className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-muted/80 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                              <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs bg-muted text-muted-foreground border-border">
                                <IconComponent className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-sm sm:text-base font-black text-muted-foreground transition-colors truncate">{sub.label}</h3>
                                <p className="text-xs text-muted-foreground font-medium line-clamp-1 mt-0.5">No organizations classified yet</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                              <Badge className="font-extrabold text-xs px-2.5 py-0.5 rounded-full border bg-muted text-muted-foreground border-border">0</Badge>
                              <span className="text-muted-foreground font-bold text-xs sm:text-sm whitespace-nowrap">Not yet available</span>
                            </div>
                          </InteractiveRow>
                        );
                      })
                    ) : (
                      <button
                        onClick={() => setShowEmptyCategories(true)}
                        className="w-full p-4 sm:p-5 flex items-center justify-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
                      >
                        <span>Show {emptySubcategories.length} categor{emptySubcategories.length === 1 ? "y" : "ies"} not yet populated</span>
                        <ArrowRight className="w-3.5 h-3.5 rotate-90" />
                      </button>
                    )
                  )}
                </div>
              ) : (
                <div className="bg-card rounded-3xl border border-border shadow-2xs p-8 text-center space-y-2">
                  <p className="text-sm font-bold text-foreground">No structure breakdown recorded for this sector yet.</p>
                  {currentNodeSlug && (
                    <button
                      onClick={() => navigateToListing(currentNodeSlug)}
                      className="text-primary hover:text-primary/70 font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>View all {isAtEcosystemRoot ? activeEcosystem.displayName : currentNode?.label} organizations</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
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

