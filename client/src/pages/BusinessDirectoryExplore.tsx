import React, { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import kenyaCoatOfArms from "@/assets/kenya-coat-of-arms.png";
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
import { Link, useLocation, useSearch } from "wouter";
import { cn } from "@/lib/utils";
import {
  getEcosystem,
} from "@/lib/ecosystemIntelligence";
import { RefreshCw, AlertTriangle } from "lucide-react";
import { Panel, MicroPanel } from "@/components/organizations/Panel";

// Quick Intelligence shortcuts -- previously a full-width 5-tile section
// repeated identically at the bottom of every single node view regardless
// of drill depth (real user complaint: "so much repetition"). Now a compact
// vertical list in the left rail, rendered once per page the same as
// everything else there, instead of its own large repeating module.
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

  // Search parameters & states -- reactive to query-string-only navigation
  // (e.g. clicking a structure row while staying on /directory/explore)
  // via wouter's useSearch(), not a plain window.location.search read.
  // Real bug found live: window.location.search is read once per render,
  // but wouter does not re-render this component on a search-only
  // navigation (same pathname), so every subcategory click updated the URL
  // while the entire page -- header, stats, breadcrumb, structure list --
  // stayed frozen on whatever node was active at the previous render,
  // making drill-down appear completely broken. useSearch() is the same
  // reactive-query-string pattern already used by Navigate.tsx,
  // ResourceHub.tsx, Opportunities.tsx, PartnerDirectory.tsx and
  // UniversalSearch.tsx elsewhere in this app.
  const searchString = useSearch();
  const searchParams = useMemo(() => new URLSearchParams(searchString), [searchString]);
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4 bg-muted/40 min-h-screen">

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

        {/* Left rail (identity + stats + filters + quick intelligence) /
            center column (structure list) -- replaces the previous single
            scrolling column, where two full-width wrapped pill-button rows
            (Institution Type, Government Level) plus a 5-tile "Dynamic
            Intelligence Streams" section repeated identically at every
            drill depth. Real user complaint: "so much repetition and two
            levels of filter". Institution Type / Government Level are now
            compact dropdowns (same pattern as CategoryFilterBar.tsx's house
            style), shown once in the rail; Quick Intelligence is a compact
            vertical list in the same rail instead of a large repeating
            module. Stacks to one column below lg, same as before. */}
        {activeEcosystem && (
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4 items-start">

            {/* ==========================================
                LEFT RAIL
               ========================================== */}
            <div className="space-y-3 lg:sticky lg:top-[4.5rem]">
              <Panel>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-2xs">
                    <activeEcosystem.icon className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {/* At the ecosystem's own top level, lead with the short
                          display name (the long canonical taxonomy label reads
                          as noise in a compact headline) -- the full name is
                          still right here as a subtitle, never lost. Once
                          drilled into a real sub-category, that node's own
                          (already concise) real label is the right headline. */}
                      <h1 className="text-base font-black text-foreground tracking-tight truncate">
                        {isAtEcosystemRoot ? activeEcosystem.displayName : currentNode?.label}
                      </h1>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 fill-emerald-50 shrink-0" />
                    </div>
                    {isAtEcosystemRoot && (
                      <p className="text-muted-foreground/70 text-[10px] font-semibold mt-0.5">{activeEcosystem.categoryName}</p>
                    )}
                  </div>
                </div>
                <p className="text-muted-foreground text-xs font-medium">
                  {currentNode?.description || activeEcosystem.description}
                </p>

                {/* Metric summary -- both numbers real and directly
                    available (no placeholder/fabricated stat shown in place
                    of one this page can't yet compute honestly). */}
                <div className="grid grid-cols-2 gap-2">
                  <MicroPanel className="flex items-center gap-2 px-3 py-2.5">
                    <Building2 className="w-4 h-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-black text-foreground leading-tight">{(currentNodeStats?.count ?? 0).toLocaleString()}</div>
                      <div className="text-[10px] text-muted-foreground font-semibold truncate">Organizations</div>
                    </div>
                  </MicroPanel>
                  <MicroPanel className="flex items-center gap-2 px-3 py-2.5">
                    <Layers className="w-4 h-4 text-amber-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-black text-foreground leading-tight">{realSubcategories.length}</div>
                      <div className="text-[10px] text-muted-foreground font-semibold truncate">Sub-categories</div>
                    </div>
                  </MicroPanel>
                </div>
              </Panel>

              {/* Institution Type / Government Level -- real, scoped to
                  whatever node is currently being viewed, handing off to
                  Search with the filter pre-applied (same destination as
                  clicking a structure row). Compact dropdowns instead of
                  two full-width wrapped pill-button rows -- matches
                  CategoryFilterBar.tsx's established compact-filter style.
                  Only renders when the current scope has real, non-zero data
                  for either dimension. */}
              {(institutionTypeOptions.length > 0 || governmentLevelOptions.length > 0) && (
                <Panel className="space-y-2.5">
                  <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Filter &amp; Browse</h3>
                  {institutionTypeOptions.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => { if (e.target.value) navigateToInstitutionType(e.target.value); }}
                      className="w-full h-9 px-2.5 text-xs font-semibold bg-card border border-border rounded-lg cursor-pointer focus-visible:ring-primary focus-visible:border-primary"
                    >
                      <option value="">Institution Type (All)</option>
                      {institutionTypeOptions.map((t) => (
                        <option key={t.code} value={t.code}>{t.label} ({t.count})</option>
                      ))}
                    </select>
                  )}
                  {governmentLevelOptions.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => { if (e.target.value) navigateToGovernmentLevel(e.target.value); }}
                      className="w-full h-9 px-2.5 text-xs font-semibold bg-card border border-border rounded-lg cursor-pointer focus-visible:ring-primary focus-visible:border-primary"
                    >
                      <option value="">Government Level (All)</option>
                      {governmentLevelOptions.map((l) => (
                        <option key={l.code} value={l.code}>{l.label} ({l.count})</option>
                      ))}
                    </select>
                  )}
                </Panel>
              )}

              {/* Quick Intelligence -- was a full-width 5-tile "Dynamic
                  Intelligence Streams" section repeated identically at the
                  bottom of every node view; now a compact persistent list in
                  the rail. Hidden on mobile (stacks below the center column
                  there, so a permanently-visible rail item isn't as useful)
                  and shown as a dropdown-free click list instead. */}
              <Panel className="hidden lg:block space-y-1">
                <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Quick Intelligence</h3>
                <div className="space-y-0.5">
                  {TRENDING_STREAMS.map((stream) => {
                    const Icon = stream.icon;
                    return (
                      <button
                        key={stream.id}
                        onClick={() => setLocation(`/directory/search?${activeEcosystem ? `ecosystem=${activeEcosystem.key}&` : ''}filter=${stream.id}`)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left hover:bg-muted transition-colors cursor-pointer group"
                      >
                        <div className={cn("w-6 h-6 rounded-md flex items-center justify-center border shrink-0", stream.color)}>
                          <Icon className="w-3 h-3" />
                        </div>
                        <span className="text-[11px] font-bold text-foreground group-hover:text-primary truncate">{stream.name}</span>
                      </button>
                    );
                  })}
                </div>
              </Panel>
            </div>

            {/* ==========================================
                CENTER: STRUCTURE LIST
               ========================================== */}
            <div className="space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-sm font-black text-foreground truncate">
                    {isAtEcosystemRoot ? activeEcosystem.displayName : currentNode?.label} Structure
                  </h2>
                  <button title="Organizational taxonomy hierarchy" className="text-muted-foreground hover:text-foreground shrink-0">
                    <HelpCircle className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Search in Structure -- instant client-side filter, no
                    debounce needed (filters an already-loaded list). */}
                <div className="relative w-40 sm:w-56 shrink-0">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Filter structures..."
                    value={categoryQuery}
                    onChange={(e) => setCategoryQuery(e.target.value)}
                    className="h-8 pl-7 pr-7 text-xs bg-card border-border rounded-lg"
                  />
                  {categoryQuery && (
                    <button
                      onClick={() => setCategoryQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Clear structure filter"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* STRUCTURE ROW GRID -- driven by real taxonomy children, not
                  a hand-authored static list, so it self-updates as real
                  organizations are classified. Real results first (the
                  uncategorized bucket, then every populated subcategory,
                  already sorted by count); categories with nothing
                  classified yet collapse behind an explicit toggle instead
                  of burying real results under dozens of identical "Not yet
                  available" rows. A 2-column grid on wide screens (was one
                  full-width stacked list) roughly halves vertical scroll. */}
              {subcategoriesToDisplay.length > 0 || uncategorizedCount > 0 ? (
                <div className="grid sm:grid-cols-2 gap-2">
                  {/* Organizations classified directly on this node but not
                      under any child category -- real, and must stay
                      reachable rather than silently vanishing from the count.
                      Shown first: it's often the only row with real data. */}
                  {uncategorizedCount > 0 && !categoryQuery.trim() && currentNodeSlug && (
                    <InteractiveRow
                      onActivate={() => navigateToListing(currentNodeSlug)}
                      className="rounded-xl border border-border bg-card p-3 flex items-center justify-between gap-3 hover:bg-muted/80 hover:border-primary/30 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs bg-primary/10 text-primary border-primary/20">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-black text-foreground group-hover:text-primary transition-colors truncate">
                            Other {isAtEcosystemRoot ? activeEcosystem.displayName : currentNode?.label} Organizations
                          </h3>
                          <p className="text-[11px] text-muted-foreground font-medium line-clamp-1">
                            Classified here directly
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge className="bg-primary/10 hover:bg-primary/15 text-primary border-primary/20 font-extrabold text-[11px] px-2 py-0.5 rounded-full border">
                          {uncategorizedCount.toLocaleString()}
                        </Badge>
                        <ArrowRight className="w-3.5 h-3.5 text-primary group-hover:translate-x-1 transition-transform" />
                      </div>
                    </InteractiveRow>
                  )}

                  {populatedSubcategories.map((sub, idx) => {
                    const visuals = getSubcategoryRowVisuals({ name: sub.label }, idx);
                    const IconComponent = visuals.icon;
                    // Kenya's actual national emblem for the one node that
                    // literally IS the government, instead of the generic
                    // fallback-palette icon it was landing on (it matches
                    // none of getSubcategoryRowVisuals' keyword rules).
                    const isGovernmentNode = sub.slug === "government-public-administration";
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
                        className="rounded-xl border border-border bg-card p-3 flex items-center justify-between gap-3 hover:bg-muted/80 hover:border-primary/30 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isGovernmentNode ? (
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-border bg-card shadow-2xs group-hover:scale-105 transition-transform p-1">
                              <img src={kenyaCoatOfArms} alt="" className="w-full h-full object-contain" />
                            </div>
                          ) : (
                            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs group-hover:scale-105 transition-transform", visuals.color)}>
                              <IconComponent className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="text-xs font-black text-foreground group-hover:text-primary transition-colors truncate">
                              {sub.label}
                            </h3>
                            <p className="text-[11px] text-muted-foreground font-medium line-clamp-1">
                              {sub.isLeaf ? "Organizations" : "Further categories inside"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge className="font-extrabold text-[11px] px-2 py-0.5 rounded-full border bg-primary/10 hover:bg-primary/15 text-primary border-primary/20">
                            {sub.count.toLocaleString()}
                          </Badge>
                          <ArrowRight className="w-3.5 h-3.5 text-primary group-hover:translate-x-1 transition-transform" />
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
                            className="rounded-xl border border-border bg-card p-3 flex items-center justify-between gap-3 hover:bg-muted/80 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs bg-muted text-muted-foreground border-border">
                                <IconComponent className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-xs font-black text-muted-foreground transition-colors truncate">{sub.label}</h3>
                                <p className="text-[11px] text-muted-foreground font-medium line-clamp-1">No orgs classified yet</p>
                              </div>
                            </div>
                            <Badge className="font-extrabold text-[11px] px-2 py-0.5 rounded-full border bg-muted text-muted-foreground border-border shrink-0">0</Badge>
                          </InteractiveRow>
                        );
                      })
                    ) : (
                      <button
                        onClick={() => setShowEmptyCategories(true)}
                        className="sm:col-span-2 w-full p-3 flex items-center justify-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-xl border border-dashed border-border transition-colors cursor-pointer"
                      >
                        <span>Show {emptySubcategories.length} categor{emptySubcategories.length === 1 ? "y" : "ies"} not yet populated</span>
                        <ArrowRight className="w-3.5 h-3.5 rotate-90" />
                      </button>
                    )
                  )}
                </div>
              ) : (
                <div className="bg-card rounded-2xl border border-border shadow-2xs p-8 text-center space-y-2">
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

              {/* Quick Intelligence, mobile-only fallback (rail version is
                  hidden below lg) -- compact row strip, not the old 5-tile
                  card grid. */}
              <div className="lg:hidden grid grid-cols-5 gap-1.5 pt-1">
                {TRENDING_STREAMS.map((stream) => {
                  const Icon = stream.icon;
                  return (
                    <button
                      key={stream.id}
                      onClick={() => setLocation(`/directory/search?${activeEcosystem ? `ecosystem=${activeEcosystem.key}&` : ''}filter=${stream.id}`)}
                      title={stream.name}
                      className={cn("aspect-square rounded-lg flex items-center justify-center border", stream.color)}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </div>

  );
}

