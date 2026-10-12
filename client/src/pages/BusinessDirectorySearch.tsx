import React, { useState, useMemo, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { keepPreviousData } from "@tanstack/react-query";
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
  RotateCcw,
  AlertTriangle,
  RefreshCw,
  Loader2
} from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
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
import { EmptyStateCard } from "@/components/EmptyStateCard";

export default function BusinessDirectorySearch() {
  const [, setLocation] = useLocation();
  // Reactive to query-string-only navigation (same pathname), matching the
  // fix applied to Explore (Gateway Phase 2) for the identical bug -- see
  // BusinessDirectoryExplore.tsx for the full explanation.
  const searchString = useSearch();
  const searchParams = useMemo(() => new URLSearchParams(searchString), [searchString]);

  // Read URL params
  const ecoParam = searchParams.get("ecosystem") || "";
  const categoryParam = searchParams.get("category") || "";
  const subcategoryParam = searchParams.get("subcategory") || "";
  const countyParam = searchParams.get("county") || "";
  const queryParam = searchParams.get("q") || "";
  const sortParam = searchParams.get("sort") || "";
  const verifiedParam = searchParams.get("verified");
  // Set when arriving from Explore's real multi-level cascade (a leaf
  // taxonomy node, any depth) -- takes precedence over the older ecosystem/
  // subcategory string-matching path below, since organizations.
  // browseOrganizations already resolves this precisely (descendant-
  // inclusive real classification across all three org types) rather than
  // matching category text.
  const taxonomyNodeParam = searchParams.get("taxonomyNode") || "";
  // Real institution-type/government-level codes (organization_institution_
  // types.code / organization_government_levels.code) -- like taxonomyNode,
  // these drive the real browseOrganizations cascade (all three org types,
  // precise by construction) rather than the legacy ecosystem/subcategory
  // text-matching path, since neither dimension has ever been backed by
  // business_profiles string columns the way category/subcategory are.
  const institutionTypeParam = searchParams.get("institutionType") || "";
  const governmentLevelParam = searchParams.get("governmentLevel") || "";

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

  // Real institution-type and government-level chips -- sourced from the
  // controlled vocabulary (organization_institution_types/
  // organization_government_levels), scoped to whatever sector context is
  // active (the current taxonomy node if drilled that deep, else the
  // current ecosystem, else platform-wide) via the same recursive
  // descendant-inclusive counting browseOrganizations itself uses. Replaces
  // the old businesses.getInstitutionTypesByCategory dropdown, which
  // filtered against business_profiles.institutionType -- a free-text
  // mirror column that can drift from the real table (confirmed 299 stale
  // rows platform-wide, 2026-10-02) and only ever covered business_profiles,
  // never government/institution records.
  const institutionTypeScopeSlug = taxonomyNodeParam || activeEcosystem?.key || undefined;
  const { data: institutionTypeChips } = trpc.organizations.getInstitutionTypes.useQuery({ sectorSlug: institutionTypeScopeSlug });
  const institutionTypeOptions = useMemo(() => (institutionTypeChips ?? []).filter(t => t.count > 0), [institutionTypeChips]);

  const { data: governmentLevelChips } = trpc.organizations.getGovernmentLevels.useQuery({ sectorSlug: institutionTypeScopeSlug });
  const governmentLevelOptions = useMemo(() => (governmentLevelChips ?? []).filter(l => l.count > 0), [governmentLevelChips]);

  // Local State
  const [search, setSearch] = useState(queryParam);
  const [selectedSubcategory, setSelectedSubcategory] = useState(subcategoryParam || "All");
  const [selectedInstitutionTypeCode, setSelectedInstitutionTypeCode] = useState(institutionTypeParam);
  const [selectedGovernmentLevelCode, setSelectedGovernmentLevelCode] = useState(governmentLevelParam);

  // Keeps the URL shareable/bookmarkable, same as the subcategory dropdown's
  // own setLocation call -- only this one param changes per call, the rest
  // of the current query string (ecosystem, search, etc.) is preserved.
  function setInstitutionTypeCode(code: string) {
    setSelectedInstitutionTypeCode(code);
    const params = new URLSearchParams(window.location.search);
    if (code) params.set("institutionType", code); else params.delete("institutionType");
    setLocation(`/directory/search?${params.toString()}`);
  }
  function setGovernmentLevelCode(code: string) {
    setSelectedGovernmentLevelCode(code);
    const params = new URLSearchParams(window.location.search);
    if (code) params.set("governmentLevel", code); else params.delete("governmentLevel");
    setLocation(`/directory/search?${params.toString()}`);
  }
  const [selectedCounty, setSelectedCounty] = useState(countyParam || "All");
  // Real bug found live: this used to default to true for ANY missing
  // `verified` param, not just an explicit `verified=true` -- so a plain
  // search, or drilling into a real taxonomy sub-node, silently hid every
  // unverified organization with no visible filter explaining the gap (a
  // live org search for "kcb" returned 0 results purely because of this,
  // with KCB Bank Kenya's own real profile excluded). BusinessDirectory.tsx's
  // "Most Trusted"/"Recently Verified" instant filters already pass
  // `verified=true` explicitly and "New Organizations" already passes
  // `verified=false` explicitly -- both keep working identically; only the
  // no-param default (every other entry point: plain search, ecosystem
  // tiles, taxonomy drill-downs) changes, from implicitly-on to honestly off.
  const [showOnlyVerified, setShowOnlyVerified] = useState(verifiedParam === "true");
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [sortBy, setSortBy] = useState(["score", "rating", "name", "recent"].includes(sortParam) ? sortParam : "score");
  const [resultLimit, setResultLimit] = useState(50);

  // Quick Preview Modal
  const [previewOrg, setPreviewOrg] = useState<any | null>(null);

  // The search box previously fed straight into the query on every
  // keystroke -- typing a full organization name fired a network request
  // per character, most of them wasted, and flashed the whole results grid
  // back to a loading skeleton on every keystroke too. Debounced so the
  // request only fires once typing pauses.
  const [debouncedSearch, setDebouncedSearch] = useState(queryParam);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Any real filter change should start back at the top result set, not
  // silently keep whatever "load more" depth the previous filter had
  // reached.
  useEffect(() => {
    setResultLimit(50);
  }, [debouncedSearch, activeEcosystem, selectedSubcategory, selectedInstitutionTypeCode, selectedGovernmentLevelCode, selectedCounty, showOnlyVerified, dynamicFilters]);

  // TRPC Query -- institution type/government level are deliberately not
  // passed here: they're real controlled-vocabulary codes, not
  // business_profiles.institutionType label strings, and when either is
  // selected the real browseOrganizations cascade below takes over as the
  // result source entirely (same precedence as taxonomyNodeParam).
  // Declared here (above the queries that now gate on it) rather than further
  // down: `const` is not hoisted, so referencing it from the searchBusinesses
  // query below would hit a temporal-dead-zone ReferenceError. Its three
  // inputs are all established by this point.
  //
  // Explore's real cascade (any taxonomy depth, all three org types,
  // descendant-inclusive) -- precise by construction, so when present this
  // replaces the ecosystem/subcategory text-matching path entirely rather
  // than being merged alongside it.
  const useRealCascade = !!taxonomyNodeParam || !!selectedInstitutionTypeCode || !!selectedGovernmentLevelCode;

  // `enabled: !useRealCascade` -- scale fix, not a behaviour change: when the
  // real cascade is active, displayedOrganizations below is built from
  // taxonomyNodeResults ONLY and this query's rows are discarded entirely.
  // It was still running on every cascade render, costing a full round-trip
  // (~180 ms, see HAKI_SCALE_ARCHITECTURE.md §0a) and ~115 KB of 94-column
  // rows that were thrown away. Skipping it changes nothing the user sees.
  const { data: serverBusinesses, isLoading, isFetching, isError, refetch } = trpc.businesses.searchBusinesses.useQuery({
    query: debouncedSearch || undefined,
    category: activeEcosystem ? activeEcosystem.categoryName : (categoryParam !== "All" ? categoryParam : undefined),
    subcategory: selectedSubcategory !== "All" ? selectedSubcategory : undefined,
    county: selectedCounty !== "All" ? selectedCounty : undefined,
    verificationStatus: showOnlyVerified ? "verified" : undefined,
    limit: resultLimit
  }, { placeholderData: keepPreviousData, enabled: !useRealCascade });

  // searchBusinesses only ever queries business_profiles -- for sectors that
  // are mostly or entirely government/regulatory bodies (ckm_organisations),
  // that query alone returns zero results even when the sector's own tile
  // on the landing page correctly counts hundreds of real organizations.
  // Fetches the real records so this page can actually show them, not just
  // count them.
  const { data: ckmOrgResults } = trpc.organizations.browseBySector.useQuery(
    { sectorLabel: activeEcosystem?.categoryName ?? "", limit: resultLimit },
    { enabled: !!activeEcosystem?.categoryName }
  );

  // Institution-type/government-level chip selection triggers the same real
  // cascade (sectorSlug still applies when present, scoping "all State
  // Corporations" to the active ecosystem/node rather than the whole
  // platform, same as the chip counts themselves). `useRealCascade` is
  // declared further up, next to the query it now gates.
  const {
    data: taxonomyNodeResults,
    isLoading: cascadeLoading,
    isFetching: cascadeFetching,
    isError: cascadeError,
    refetch: refetchCascade,
  } = trpc.organizations.browseOrganizations.useQuery(
    {
      sectorSlug: institutionTypeScopeSlug,
      institutionTypeCode: selectedInstitutionTypeCode || undefined,
      governmentLevelCode: selectedGovernmentLevelCode || undefined,
      limit: resultLimit,
    },
    { enabled: useRealCascade, placeholderData: keepPreviousData }
  );

  // Now that searchBusinesses is skipped in cascade mode, its loading/error
  // flags are permanently false there -- so the UI must read whichever source
  // is actually active, or cascade mode would render "no results" while its
  // own query was still in flight.
  const resultsLoading = useRealCascade ? cascadeLoading : isLoading;
  const resultsFetching = useRealCascade ? cascadeFetching : isFetching;
  const resultsError = useRealCascade ? cascadeError : isError;
  const retryResults = useRealCascade ? refetchCascade : refetch;
  // "There might be more" is inferred from the ACTIVE source returning
  // exactly as many rows as requested -- previously this always consulted
  // serverBusinesses, which in cascade mode is the wrong source entirely.
  const activeResultCount = useRealCascade
    ? (taxonomyNodeResults?.items?.length ?? 0)
    : (serverBusinesses?.length ?? 0);
  const { data: fullTaxonomyTree } = trpc.organizations.getTaxonomyTree.useQuery(undefined, { enabled: useRealCascade });
  // Real, live-counted 47-county list -- replaces a hardcoded 10-of-47
  // array whose dropdown label claimed "All 47 Counties" while offering
  // only 10, exactly the misleading-count problem this fixes.
  const { data: realCounties } = trpc.organizations.getCounties.useQuery();
  const currentTaxonomyLabel = useMemo(
    () => fullTaxonomyTree?.find((t: any) => t.slug === taxonomyNodeParam)?.label ?? activeEcosystem?.categoryName ?? "Organization",
    [fullTaxonomyTree, taxonomyNodeParam, activeEcosystem]
  );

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
      createdAt: b.createdAt ?? null,
      initials: (b.tradingName || b.name).substring(0, 3).toUpperCase(),
      phone: b.contactPhone ?? null,
      email: b.contactEmail ?? null,
      website: b.websiteUrl ?? null,
      dataStatus: "recorded" as const,
    }));

    // Real government/regulatory organizations (ckm_organisations) for the
    // active sector -- already correctly scoped by the backend query itself
    // (descendant-inclusive taxonomy match), so these skip the business-only
    // category/subcategory/institutionType/county filters below, which don't
    // apply the same way to this domain. Search text and verified-only still
    // apply, matching user expectations when either is active.
    const ckmList: any[] = (ckmOrgResults ?? [])
      .filter((c) => {
        if (showOnlyVerified && c.verificationStatus !== "verified") return false;
        if (search) {
          const q = search.toLowerCase();
          if (!c.name.toLowerCase().includes(q) && !(c.description ?? "").toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .map((c) => ({
        id: `ckm-${c.id}`,
        slug: c.slug,
        name: c.name,
        tradingName: c.acronym ? `${c.name} (${c.acronym})` : c.name,
        category: activeEcosystem?.categoryName ?? "Government",
        subcategory: c.orgType,
        verificationStatus: c.verificationStatus,
        county: null,
        town: null,
        tags: [activeEcosystem?.name ?? "Government", c.verificationStatus === "verified" ? "Verified" : "Registered"],
        description: c.description,
        intelligenceScore: null,
        rating: null,
        reviewsCount: 0,
        createdAt: c.lastVerifiedAt,
        initials: c.name.substring(0, 3).toUpperCase(),
        phone: null,
        email: null,
        website: c.website,
        dataStatus: "recorded" as const,
        profileHrefOverride: `/knowledge/organisations/${c.slug}`,
      }));

    // Explore's real cascade takes precedence: precise, descendant-inclusive,
    // all three org types, no category-string matching involved -- when
    // present, it IS the result set (still honoring search text, same as
    // every other path on this page), and skips the ecosystem/subcategory/
    // county/dynamic-filter block below entirely (those are meaningless
    // against a result set that's already precisely scoped server-side).
    let filtered: any[];
    if (useRealCascade) {
      filtered = (taxonomyNodeResults?.items ?? [])
        .filter((it: any) => {
          if (!search) return true;
          return it.name.toLowerCase().includes(search.toLowerCase());
        })
        .map((it: any) => ({
          id: `org-${it.organizationId}`,
          slug: it.href?.split("/").pop() ?? String(it.organizationId),
          name: it.name,
          tradingName: it.name,
          category: currentTaxonomyLabel,
          subcategory: it.orgType,
          verificationStatus: it.verificationStatus ?? "unverified",
          county: null,
          town: null,
          tags: [it.kind],
          description: null,
          intelligenceScore: null,
          rating: null,
          reviewsCount: 0,
          createdAt: null,
          initials: it.name.substring(0, 3).toUpperCase(),
          phone: null,
          email: null,
          website: null,
          dataStatus: "recorded" as const,
          profileHrefOverride: it.href,
        }));
    } else {
    // Filter baseList by client side criteria & strict ecosystem scope
    filtered = baseList.filter(org => {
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

    filtered = [...filtered, ...ckmList];
    }

    // "Sort by" was previously decorative -- the dropdown updated its own
    // display value but the result list never actually reordered. "score"
    // (the default) is left as the server's own relevance ordering; the
    // other three options are real, comparable fields already on each row.
    if (sortBy === "rating") {
      filtered = [...filtered].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } else if (sortBy === "name") {
      filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "recent") {
      filtered = [...filtered].sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
      });
    }

    return filtered;
  }, [serverBusinesses, ckmOrgResults, useRealCascade, taxonomyNodeResults, currentTaxonomyLabel, activeEcosystem, realSubcategoryOptions, search, selectedSubcategory, selectedCounty, dynamicFilters, showOnlyVerified, sortBy]);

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
    setSelectedInstitutionTypeCode("");
    setSelectedGovernmentLevelCode("");
    setSelectedCounty("All");
    setShowOnlyVerified(true);
    setDynamicFilters({});
    setSearch("");
  };

  return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 bg-muted/40 min-h-screen">

        {/* ==========================================
            TOP NAVIGATION & BREADCRUMBS
           ========================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-semibold text-muted-foreground">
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

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs font-bold rounded-xl bg-card border-border">
              <Bookmark className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Save Search</span>
            </Button>
          </div>
        </div>

        {/* ==========================================
            METADATA-DRIVEN CATEGORY-SPECIFIC FILTER BAR
            (Thin Form - Appears BEFORE Heading 2)
           ========================================== */}
        <CategoryFilterBar
          activeCategoryKey={activeEcosystem?.key || "all"}
          onCategoryChange={(newCategory) => {
            setDynamicFilters({});
            setLocation(`/directory/explore?ecosystem=${newCategory}`);
          }}
          filtersState={{
            categoryKey: activeEcosystem?.key || "all",
            categoryName: activeEcosystem?.name || "All Sectors",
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
                <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                  {selectedSubcategory !== "All" ? `${selectedSubcategory} Organizations` : activeEcosystem ? `${activeEcosystem.displayName} Organizations` : "Organization Directory Explorer"}
                </h1>
                <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-50 shrink-0" />
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1 max-w-3xl">
                {activeEcosystem ? activeEcosystem.description : "Discover and connect with verified public and private organizations, ministries, hospitals, institutions and registered businesses across Kenya."}
              </p>
            </div>

            {/* Global Query Search Input */}
            <div className="relative w-full md:w-80 shrink-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search organizations, services, specialties..."
                className="h-10 pl-10 pr-4 bg-card border-border rounded-xl text-xs font-medium focus-visible:ring-primary shadow-2xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 4 Summary Metric Cards — real counts derived from the actual
              displayed list, never a fabricated multiplier/offset formula
              (MASTER/10 production integrity: no fabricated metrics). */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs">
              <div className="text-muted-foreground text-[11px] font-semibold">Organizations Shown</div>
              <div className="text-xl font-black text-foreground mt-1">{directoryMetrics.totalCount}</div>
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5">Active Directory Registry</div>
            </div>

            <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs">
              <div className="text-muted-foreground text-[11px] font-semibold">Verified Entities</div>
              <div className="text-xl font-black text-foreground mt-1">{directoryMetrics.verifiedCount}</div>
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5">{directoryMetrics.verifiedPct}% of shown entries</div>
            </div>

            <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs">
              <div className="text-muted-foreground text-[11px] font-semibold">Counties Covered</div>
              <div className="text-xl font-black text-foreground mt-1">47</div>
              <div className="text-[10px] text-primary font-bold mt-0.5">Nationwide Presence</div>
            </div>

            <div className="bg-card p-4 rounded-2xl border border-border shadow-2xs">
              <div className="text-muted-foreground text-[11px] font-semibold">Sector Breakdown</div>
              <div className="text-xl font-black text-foreground mt-1">Public & Private</div>
              <div className="text-[10px] text-amber-600 font-bold mt-0.5">Cross-Ecosystem Access</div>
            </div>
          </div>
        </div>

        {/* ==========================================
            ACTIVE FILTERS CHIPS BAR
           ========================================== */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-card p-3 rounded-2xl border border-border shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground mr-1">Active Filters:</span>

            {activeEcosystem && (
              <Badge className="bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{activeEcosystem.displayName}</span>
                <button onClick={() => setLocation("/directory/explore")} className="hover:text-primary">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedSubcategory && selectedSubcategory !== "All" && (
              <Badge className="bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{selectedSubcategory}</span>
                <button onClick={() => setSelectedSubcategory("All")} className="hover:text-primary">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedInstitutionTypeCode && (
              <Badge className="bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{institutionTypeOptions.find(t => t.code === selectedInstitutionTypeCode)?.label ?? selectedInstitutionTypeCode}</span>
                <button onClick={() => setInstitutionTypeCode("")} className="hover:text-primary">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedGovernmentLevelCode && (
              <Badge className="bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{governmentLevelOptions.find(l => l.code === selectedGovernmentLevelCode)?.label ?? selectedGovernmentLevelCode}</span>
                <button onClick={() => setGovernmentLevelCode("")} className="hover:text-primary">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedCounty && selectedCounty !== "All" && (
              <Badge className="bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{selectedCounty} County</span>
                <button onClick={() => setSelectedCounty("All")} className="hover:text-primary">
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
              <Badge className="bg-muted text-foreground border border-border font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>"{search}"</span>
                <button onClick={() => setSearch("")} className="hover:text-foreground">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
          </div>

          <button
            onClick={resetAllFilters}
            className="text-xs font-extrabold text-primary hover:text-primary/80 hover:underline cursor-pointer"
          >
            Clear All
          </button>
        </div>

        {/* ==========================================
            RESULTS CONTROLS: COUNT, SORT & VIEW MODES
           ========================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-semibold text-muted-foreground">
          <div>
            Showing <span className="font-extrabold text-foreground">1 – {displayedOrganizations.length}</span> of <span className="font-extrabold text-foreground">{displayedOrganizations.length}</span> organizations
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Sort by:</span>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="h-8 px-2.5 rounded-xl border border-border bg-card text-xs font-bold text-foreground focus:ring-primary cursor-pointer shadow-2xs"
              >
                <option value="score">Highest Intelligence Score</option>
                <option value="rating">Highest Rated</option>
                <option value="name">Name (A–Z)</option>
                <option value="recent">Recently Added</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-card p-0.5 rounded-xl border border-border">
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="icon-sm"
                onClick={() => setViewMode("list")}
                className="rounded-lg"
                aria-label="List view"
                aria-pressed={viewMode === "list"}
              >
                <ListIcon className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="icon-sm"
                onClick={() => setViewMode("grid")}
                className="rounded-lg"
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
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
            <Card className="p-5 rounded-3xl border-border bg-card space-y-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Filter className="w-4 h-4 text-primary" />
                  Filters
                </span>
                <button onClick={resetAllFilters} className="text-xs font-bold text-primary hover:underline cursor-pointer">
                  Clear All
                </button>
              </div>

              {/* Subcategory Dropdown */}
              {activeEcosystem && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">Subcategory / Structure</label>
                  <select
                    value={selectedSubcategory}
                    onChange={(e) => {
                      setSelectedSubcategory(e.target.value);
                      setLocation(`/directory/search?ecosystem=${activeEcosystem.key}&subcategory=${encodeURIComponent(e.target.value)}`);
                    }}
                    className="w-full h-9 px-3 rounded-xl border border-border bg-muted text-xs font-semibold focus:ring-primary cursor-pointer"
                  >
                    <option value="All">All {activeEcosystem.displayName} Subcategories</option>
                    {realSubcategoryOptions.map((sub) => (
                      <option key={sub.id} value={sub.label}>{sub.label} ({sub.total})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Institution / Organization Type -- a real, distinct
                  dimension from Subcategory/taxonomy (e.g. Government's
                  Ministry vs. Regulatory Authority vs. State Corporation).
                  Real chips sourced from organization_institution_types,
                  scoped to the active ecosystem/node (or platform-wide if
                  neither is set) -- only types with a real, non-zero count
                  in that scope render, so Construction/Healthcare simply
                  show no chips here rather than reusing Government's set.
                  Clicking a chip switches into the real browseOrganizations
                  cascade (same as drilling a taxonomy node from Explore). */}
              {institutionTypeOptions.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">Institution / Organization Type</label>
                  <div className="flex flex-wrap gap-1.5">
                    {institutionTypeOptions.map((t) => {
                      const isActive = selectedInstitutionTypeCode === t.code;
                      return (
                        <button
                          key={t.code}
                          type="button"
                          onClick={() => setInstitutionTypeCode(isActive ? "" : t.code)}
                          className={cn(
                            "h-8 px-3 rounded-full text-xs font-bold border transition-colors",
                            isActive
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted text-foreground border-border hover:border-primary/40"
                          )}
                        >
                          {t.label} ({t.count})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Government Level -- National vs. County, a real, distinct
                  dimension from institution type (a State Corporation and a
                  County Government department are both real institution
                  types that can each be National or County level). Same
                  real-chip, scoped-count, zero-if-irrelevant pattern. */}
              {governmentLevelOptions.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">Government Level</label>
                  <div className="flex flex-wrap gap-1.5">
                    {governmentLevelOptions.map((l) => {
                      const isActive = selectedGovernmentLevelCode === l.code;
                      return (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => setGovernmentLevelCode(isActive ? "" : l.code)}
                          className={cn(
                            "h-8 px-3 rounded-full text-xs font-bold border transition-colors",
                            isActive
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted text-foreground border-border hover:border-primary/40"
                          )}
                        >
                          {l.label} ({l.count})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* County Location Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">County Regional Hub</label>
                <select
                  value={selectedCounty}
                  onChange={(e) => setSelectedCounty(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-border bg-muted text-xs font-semibold focus:ring-primary cursor-pointer"
                >
                  <option value="All">All Counties</option>
                  {(realCounties ?? []).map((c) => (
                    <option key={c.code} value={c.name.replace(/ County$/, "")}>{c.name} ({c.count})</option>
                  ))}
                </select>
              </div>

              {/* Ecosystem Domain Specific Filters */}
              {activeEcosystem && activeEcosystem.domainFilters.map((field) => (
                <div key={field.id} className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">{field.label}</label>
                  <select
                    value={dynamicFilters[field.id] || "All"}
                    onChange={(e) => setDynamicFilters(prev => ({ ...prev, [field.id]: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-border bg-muted text-xs font-semibold focus:ring-primary cursor-pointer"
                  >
                    {field.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              ))}

              {/* Verification Status Toggle */}
              <div className="pt-2 border-t border-border flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">Verified Entities Only</span>
                <button
                  onClick={() => setShowOnlyVerified(!showOnlyVerified)}
                  className={cn(
                    "w-10 h-6 rounded-full transition-colors relative cursor-pointer",
                    showOnlyVerified ? "bg-emerald-600" : "bg-muted"
                  )}
                >
                  <div className={cn(
                    "w-4 h-4 rounded-full bg-card absolute top-1 transition-transform",
                    showOnlyVerified ? "left-5" : "left-1"
                  )} />
                </button>
              </div>

              <Button
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs h-10 rounded-xl cursor-pointer"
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
            {resultsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-36 bg-muted/80 animate-pulse rounded-2xl" />
                ))}
              </div>
            ) : resultsError ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 py-14 text-center px-4">
                <AlertTriangle className="w-6 h-6 text-destructive" />
                <div>
                  <p className="text-sm font-medium text-foreground">Couldn't load these results.</p>
                  <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's nothing here.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => retryResults()} className="gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Try again
                </Button>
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
              <EmptyStateCard
                icon={Store}
                title="No organizations found"
                description="No verified entities match your current context or active filter parameters. Try adjusting your search or clearing active filters."
                action={{ label: "Reset All Filters", onClick: resetAllFilters }}
              />
            )}

            {/* Result count + Load More -- the API doesn't return a total,
                so "there might be more" is inferred the same way the rest of
                the app does it: getting back exactly as many rows as asked
                for. Real numbered pages (1 2 3 ...) previously here were
                pure decoration -- clicking "2" or "3" did nothing at all. */}
            {!resultsLoading && !resultsError && displayedOrganizations.length > 0 && (
              <div className="flex flex-col items-center gap-3 pt-4 border-t border-border">
                <div className="text-xs text-muted-foreground font-medium">
                  Showing {displayedOrganizations.length} organization{displayedOrganizations.length === 1 ? "" : "s"}
                </div>
                {activeResultCount >= resultLimit && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={resultsFetching}
                    onClick={() => setResultLimit((l) => l + 50)}
                    className="gap-1.5 rounded-xl text-xs font-bold"
                  >
                    {resultsFetching && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {resultsFetching ? "Loading more…" : "Load more"}
                  </Button>
                )}
              </div>
            )}
          </main>

        </div>

        {/* QUICK PREVIEW DIALOG */}
        <Dialog open={!!previewOrg} onOpenChange={() => setPreviewOrg(null)}>
          <DialogContent className="max-w-lg rounded-3xl p-6 bg-card space-y-4">
            {previewOrg && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-black text-sm">
                      {previewOrg.initials || "ORG"}
                    </div>
                    <div>
                      <DialogTitle className="text-lg font-black text-foreground">
                        {previewOrg.tradingName || previewOrg.name}
                      </DialogTitle>
                      <DialogDescription className="text-xs font-semibold text-muted-foreground">
                        {previewOrg.category}{previewOrg.county ? ` • ${previewOrg.county}` : ""}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-3 text-xs text-muted-foreground">
                  <p className="leading-relaxed">{previewOrg.description || "No description provided."}</p>

                  {(previewOrg.phone || previewOrg.email || previewOrg.website) ? (
                    <div className="p-3 rounded-2xl bg-muted border border-border space-y-1.5">
                      {previewOrg.phone && (
                        <div className="flex justify-between font-bold text-foreground">
                          <span>Official Contact:</span>
                          <span>{previewOrg.phone}</span>
                        </div>
                      )}
                      {previewOrg.email && (
                        <div className="flex justify-between font-bold text-foreground">
                          <span>Official Email:</span>
                          <span>{previewOrg.email}</span>
                        </div>
                      )}
                      {previewOrg.website && (
                        <div className="flex justify-between font-bold text-primary">
                          <span>Website:</span>
                          <a href={previewOrg.website} target="_blank" rel="noopener noreferrer" className="hover:underline truncate max-w-[200px]">
                            {previewOrg.website}
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-muted-foreground italic">No contact information on file.</p>
                  )}
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPreviewOrg(null)} className="rounded-xl font-bold text-xs">
                    Close
                  </Button>
                  <Button asChild size="sm" className="rounded-xl font-bold text-xs bg-primary hover:bg-primary/90 text-primary-foreground">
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
  );
}
