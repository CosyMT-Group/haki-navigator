/**
 * UniversalSearch — Phase C: URL State + Facet Filters
 *
 * Citizen-facing search page backed by the UDRE cross-entity query endpoint.
 * Searches across: CKM Workflows, Life Events, Knowledge Articles, and
 * Taxonomy Categories in a single request.
 *
 * Phase C additions:
 * - URL state: query synced to ?q= param so results are shareable/bookmarkable
 * - Entity type facet filter (workflow, life_event, knowledge_article, taxonomy)
 * - Proper result routing per entity type
 * - Keyboard shortcut: Cmd/Ctrl+K focuses search from anywhere
 *
 * FI-07: Emergency Fast-Path intercept remains intact.
 */
import { useState, useEffect, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import {
  Search, X, Loader2, ChevronRight, Sparkles,
  AlertTriangle, Phone, GitBranch, CalendarHeart,
  BookOpen, Tag, Filter, Compass, CheckCircle2, HelpCircle, ArrowRight,
  Building2,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { keepPreviousData } from "@tanstack/react-query";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { cn } from "@/lib/utils";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";
import { useUserPlatform } from "@/contexts/UserPlatformContext";

// ─── Debounce hook ────────────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ─── Entity type filter config ────────────────────────────────────────────────
// "organisation" added 2026-08-27: previously this page could never return an
// organization result at all (business, government, or institution) --
// searching a real organization's name here always came back empty, even
// though every one of those is fully searchable from its own directory page.
// See organizations.search (server/routers/organizations.ts) for the query
// this merges in -- same underlying tables the existing directories already
// query, not a second search system.
type EntityTypeFilter = "all" | "workflow" | "life_event" | "knowledge_article" | "taxonomy" | "organisation";

const ENTITY_FILTERS: { value: EntityTypeFilter; label: string; icon: React.ElementType }[] = [
  { value: "all",               label: "All",          icon: Search },
  { value: "organisation",      label: "Organizations", icon: Building2 },
  { value: "workflow",          label: "Processes",     icon: GitBranch },
  { value: "life_event",        label: "Life Events",   icon: CalendarHeart },
  { value: "knowledge_article", label: "Articles",      icon: BookOpen },
  { value: "taxonomy",          label: "Categories",    icon: Tag },
];

const ORGANIZATION_KIND_LABEL: Record<string, string> = {
  business: "Business",
  government: "Government",
  institution: "Institution",
};

// ─── Entity type → route mapper ───────────────────────────────────────────────
function getEntityHref(entityType: string, slug: string | null): string {
  if (!slug) return "#";
  switch (entityType) {
    case "workflow":          return `/knowledge/workflows/${slug}`;
    // The real per-service journey page (compact panels: Requirements/
    // Steps/Office/Directions/Track) -- ckm.universalSearch includes
    // "service" results by default, and this used to fall through to the
    // default case below (a bogus /knowledge/:slug "section" route) since
    // nothing mapped it explicitly.
    case "service":           return `/knowledge/services/${slug}`;
    case "organisation":      return `/knowledge/organisations/${slug}`;
    // No per-location detail route or URL-driven modal exists yet -- land
    // on the real Offices tab (searchable/filterable) rather than a dead
    // link or a query param nothing reads.
    case "location":          return `/knowledge/locations`;
    case "life_event":        return `/knowledge?category=${slug}`;
    // Articles are viewed via a modal on the listing page, not a separate
    // detail route (unlike workflows/organisations) -- ?article= is read
    // by KnowledgeBase.tsx to auto-open the right one.
    case "knowledge_article": return `/knowledge/articles?article=${slug}`;
    case "taxonomy":          return `/knowledge?category=${slug}`;
    default:                  return `/knowledge/${slug}`;
  }
}

function getEntityLabel(entityType: string): string {
  switch (entityType) {
    case "workflow":          return "Process";
    case "service":           return "Service";
    case "location":          return "Office";
    case "life_event":        return "Life Event";
    case "knowledge_article": return "Article";
    case "taxonomy":          return "Category";
    case "organisation":      return "Organization";
    default:                  return entityType;
  }
}

function getEntityColor(entityType: string): string {
  switch (entityType) {
    case "workflow":          return "bg-blue-100 text-blue-700";
    case "service":           return "bg-teal-100 text-teal-700";
    case "location":          return "bg-orange-100 text-orange-700";
    case "life_event":        return "bg-green-100 text-green-700";
    case "knowledge_article": return "bg-amber-100 text-amber-700";
    case "taxonomy":          return "bg-purple-100 text-purple-700";
    case "organisation":      return "bg-indigo-100 text-indigo-700";
    default:                  return "bg-muted text-muted-foreground";
  }
}

// ─── Emergency Banner ─────────────────────────────────────────────────────────
interface EmergencyBannerProps {
  message: string;
  keyword: string;
  onNavigate: () => void;
}
function EmergencyBanner({ message, keyword, onNavigate }: EmergencyBannerProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-xl border-2 border-destructive bg-destructive/5 p-5 flex flex-col gap-4"
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 bg-destructive/10 rounded-full p-2">
          <AlertTriangle className="w-5 h-5 text-destructive" aria-hidden="true" />
        </div>
        <div>
          <p className="text-base font-semibold text-destructive">Emergency situation detected</p>
          <p className="text-sm text-destructive/80 mt-0.5">{message}</p>
        </div>
      </div>
      <p className="text-xs text-destructive/70 bg-destructive/10 rounded px-2 py-1 w-fit">
        Matched: <span className="font-medium">"{keyword}"</span>
      </p>
      <button
        onClick={onNavigate}
        className="w-full flex items-center justify-center gap-2 bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold text-sm rounded-lg py-3 px-4 transition-colors"
        aria-label="Go to emergency services page"
      >
        <Phone className="w-4 h-4" aria-hidden="true" />
        View emergency contacts &amp; guidance
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
      <p className="text-xs text-destructive/60 text-center">
        You will find one-tap dial buttons for police, ambulance, and crisis lines.
      </p>
    </div>
  );
}

// ─── Result Card ──────────────────────────────────────────────────────────────
interface ResultCardProps {
  result: {
    entityType: string;
    id: number | string;
    slug: string | null;
    title: string;
    summary: string | null;
    urgency?: string | null;
    domainTag?: string | null;
    /** Organization results already know their exact route (which of
     * /directory, /knowledge/organisations, or /institutions applies) --
     * this bypasses getEntityHref's slug-only routing instead of teaching
     * it a third, ambiguous "organisation" case. */
    href?: string;
  };
  query: string;
  onNavigate: (href: string) => void;
}
function ResultCard({ result, query, onNavigate }: ResultCardProps) {
  const r = result as any;
  const href = r.href ?? getEntityHref(r.entityType, r.slug);
  const label = getEntityLabel(r.entityType);
  const colorClass = getEntityColor(r.entityType);

  // Highlight matching text
  const highlightText = (text: string, q: string) => {
    if (!q || q.length < 2) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-primary/20 text-primary rounded-sm px-0.5">{text.slice(idx, idx + q.length)}</mark>
        {text.slice(idx + q.length)}
      </>
    );
  };

  return (
    <button
      className="w-full text-left p-4 rounded-xl border border-border hover:border-primary/40 hover:bg-muted/50 transition-all group"
      onClick={() => onNavigate(href)}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", colorClass)}>
              {label}
            </span>
            {r.urgency && r.urgency !== "normal" && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                {r.urgency}
              </span>
            )}
            {r.domainTag && (
              <span className="text-xs text-muted-foreground">{r.domainTag}</span>
            )}
          </div>
          <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors leading-snug">
            {highlightText(r.title, query)}
          </p>
          {r.summary && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {r.summary}
            </p>
          )}
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary flex-shrink-0 mt-1 transition-colors" />
      </div>
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function UniversalSearch() {
  const [, navigate] = useLocation();
  const humanNavigation = useHumanNavigationContract();
  const { addSearchQuery } = useUserPlatform();
  const searchString = useSearch(); // e.g. "?q=passport&type=workflow"
  const params = new URLSearchParams(searchString);

  // Initialise from URL params
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [entityFilter, setEntityFilter] = useState<EntityTypeFilter>(
    () => (params.get("type") as EntityTypeFilter) ?? "all"
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 300);

  // Sync URL params when query or filter changes
  useEffect(() => {
    const p = new URLSearchParams();
    if (debouncedQuery) {
      p.set("q", debouncedQuery);
      addSearchQuery(debouncedQuery);
    }
    if (entityFilter !== "all") p.set("type", entityFilter);
    const newSearch = p.toString();
    const currentSearch = searchString.replace(/^\?/, "");
    if (newSearch !== currentSearch) {
      navigate(`/search${newSearch ? `?${newSearch}` : ""}`, { replace: true });
    }
  }, [debouncedQuery, entityFilter, addSearchQuery]);

  // Keyboard shortcut: Cmd/Ctrl+K focuses search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // "organisation" isn't a UDRE entity type -- it's served by the separate
  // organizations.search query below and merged into the same results list.
  const udreEntityTypes = entityFilter === "all"
    ? (["workflow", "life_event", "knowledge_article", "taxonomy"] as const)
    : entityFilter === "organisation" ? [] : [entityFilter] as const;

  const { data, isLoading, isError, refetch } = trpc.udre.query.useQuery(
    {
      query: debouncedQuery,
      jurisdictionCode: "KE",
      entityTypes: udreEntityTypes as any,
      limit: 30,
    },
    { enabled: debouncedQuery.length >= 1 && udreEntityTypes.length > 0, placeholderData: keepPreviousData }
  );

  const wantsOrganizations = entityFilter === "all" || entityFilter === "organisation";
  // Upgraded from organizations.search (name-only ILIKE) to
  // searchOrganizations -- exact/prefix/acronym/alias/fuzzy/full-text in one
  // ranked query against the canonical organization_names registry, so a
  // query like "KRA" or a typo'd name still finds the right organization,
  // which the older name-only search could not do.
  const { data: orgResults, isLoading: orgLoading, isError: orgIsError, refetch: refetchOrg } = trpc.organizations.searchOrganizations.useQuery(
    { query: debouncedQuery },
    { enabled: debouncedQuery.length >= 1 && wantsOrganizations, placeholderData: keepPreviousData }
  );

  const { data: intentResolution } = trpc.humanIntent.resolveIntent.useQuery(
    {
      query: debouncedQuery,
      jurisdiction: "KE",
    },
    { enabled: debouncedQuery.length >= 2 }
  );

  const udreResults = data?.results ?? [];
  const mappedOrgResults = (orgResults ?? []).map((r) => ({
    entityType: "organisation" as const,
    id: `org-${r.organizationId}`,
    slug: null,
    href: r.href,
    title: r.name,
    // Surfaces exactly why an org matched when it wasn't the primary name
    // (e.g. "Matched via acronym: KRA") -- real, useful context an
    // abbreviation/alias search should show, not available from the older
    // name-only search this replaced.
    summary: r.matchedOn ? `Matched via ${r.matchedOn.type}: ${r.matchedOn.text}` : null,
    domainTag: ORGANIZATION_KIND_LABEL[r.kind] ?? r.kind,
  }));
  // Organizations first when a real, specific query is typed -- matching a
  // named organization is usually a more precise, higher-intent match than
  // a generic process/article keyword hit.
  const results  = [...mappedOrgResults, ...udreResults];
  const total    = (data?.total ?? 0) + mappedOrgResults.length;
  const hasQuery = debouncedQuery.length >= 1;
  // isLoading/orgLoading now only fire on the very first search for a given
  // filter combo (placeholderData keeps prior results on screen while a
  // refined query resolves) -- this gate hides the whole page until then.
  const isSearching = isLoading || (wantsOrganizations && orgLoading);
  const hasSearchError = isError || (wantsOrganizations && orgIsError);
  const retrySearch = () => { refetch(); if (wantsOrganizations) refetchOrg(); };

  // FI-07: Emergency Fast-Path
  const emergencyRedirect = (data as any)?.emergencyRedirect as
    | { matched: boolean; keyword: string; route: string; message: string }
    | undefined;
  const isEmergency = emergencyRedirect?.matched === true;
  useHumanNavigationDisclosureTelemetry({
    surface: "universal_search",
    enabled: humanNavigation.enabled && hasQuery && !isEmergency,
  });

  const handleResultNavigate = (href: string) => {
    navigate(href);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">Search</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Search across processes, life events, articles, and categories.
        </p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <Input
          ref={inputRef}
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. national ID, birth certificate, NHIF, land title…"
          className="pl-10 pr-10 h-12 text-base"
          aria-label="Search"
        />
        {query && (
          <button
            onClick={() => { setQuery(""); inputRef.current?.focus(); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Entity type facet filters */}
      <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter by type">
        {ENTITY_FILTERS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => setEntityFilter(value)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
              entityFilter === value
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
            )}
            aria-pressed={entityFilter === value}
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
      </div>

      {/* Loading state */}
      {isSearching && hasQuery && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          Searching…
        </div>
      )}

      {/* FI-07: Emergency Fast-Path banner */}
      {!isSearching && isEmergency && emergencyRedirect && (
        <EmergencyBanner
          message={emergencyRedirect.message}
          keyword={emergencyRedirect.keyword}
          onNavigate={() => navigate(emergencyRedirect.route)}
        />
      )}

      {/* Canonical Intent Engine Resolution Card */}
      {!isSearching && hasQuery && !isEmergency && intentResolution && (
        <>
          {intentResolution.status === "resolved" && intentResolution.primaryMatch && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <Compass className="w-4 h-4" />
                  <span>Canonical Intent Detected</span>
                  <Badge variant="outline" className="text-[10px] uppercase tracking-wider bg-background">
                    {intentResolution.primaryMatch.intent.category.replace(/_/g, " ")}
                  </Badge>
                </div>
                <span className="text-xs text-muted-foreground font-mono">
                  Score: {Math.round(intentResolution.primaryMatch.confidenceScore * 100)}%
                </span>
              </div>

              <div>
                <h3 className="text-base font-semibold text-foreground">
                  {intentResolution.primaryMatch.intent.label}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {intentResolution.primaryMatch.intent.description}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-primary/10">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {intentResolution.primaryMatch.matchedTerms.slice(0, 3).map((term, i) => (
                    <span key={i} className="text-[11px] bg-background px-2 py-0.5 rounded border text-muted-foreground">
                      "{term}"
                    </span>
                  ))}
                </div>
                <Button
                  size="sm"
                  className="gap-1.5 text-xs font-medium"
                  onClick={() => {
                    const target = intentResolution.recommendedRoute?.targetSlug;
                    if (target?.startsWith("/")) navigate(target);
                    else navigate(`/intents/${intentResolution.primaryMatch?.intent.slug}`);
                  }}
                >
                  Start Guided Journey
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}

          {intentResolution.status === "disambiguation_required" && intentResolution.disambiguationQuestion && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-700/50 bg-amber-500/5 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <HelpCircle className="w-4 h-4" />
                <span>Clarify Intent</span>
              </div>
              <p className="text-sm font-medium text-foreground">
                {intentResolution.disambiguationQuestion.question}
              </p>
              <div className="grid gap-2 sm:grid-cols-2 pt-1">
                {intentResolution.disambiguationQuestion.options.map((opt: any, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => navigate(`/intents/${opt.value}`)}
                    className="flex items-center justify-between text-left p-2.5 rounded-lg border border-border hover:border-primary/50 bg-background text-xs font-medium hover:text-primary transition-colors"
                  >
                    <span>{opt.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Standard results */}
      {!isSearching && hasQuery && !isEmergency && (
        <div className="space-y-3">
          {hasSearchError ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 py-10 text-center px-4">
              <AlertTriangle className="w-6 h-6 text-destructive" />
              <div>
                <p className="text-sm font-medium text-foreground">Couldn't complete this search.</p>
                <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's nothing here.</p>
              </div>
              <Button variant="outline" size="sm" onClick={retrySearch}>Try again</Button>
            </div>
          ) : results.length > 0 ? (
            <>
              <p className="text-xs text-muted-foreground">
                {total} result{total !== 1 ? "s" : ""} for{" "}
                <span className="font-medium text-foreground">"{debouncedQuery}"</span>
                {entityFilter !== "all" && (
                  <> in <span className="font-medium text-foreground">{ENTITY_FILTERS.find(f => f.value === entityFilter)?.label}</span></>
                )}
              </p>
              {results.map((r: any) => (
                <ResultCard
                  key={`${r.entityType}-${r.id}`}
                  result={r}
                  query={debouncedQuery}
                  onNavigate={handleResultNavigate}
                />
              ))}
            </>
          ) : (
            <div className="text-center py-10 space-y-3">
              <div className="text-4xl">🔍</div>
              <p className="text-sm font-medium text-foreground">No results found</p>
              <p className="text-xs text-muted-foreground">
                Try different keywords or browse by category
              </p>
              <Button variant="outline" size="sm" onClick={() => navigate("/knowledge")}>
                Browse Knowledge Base
              </Button>
            </div>
          )}
        </div>
      )}

      {/* AI guidance prompt */}
      {hasQuery && !isEmergency && (
        <div className="border border-primary/20 bg-primary/5 rounded-xl p-4">
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm text-foreground font-medium mb-1">
                Not finding what you need?
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                Describe your situation in plain language and the AI will guide
                you step by step.
              </p>
              {humanNavigation.enabled && (
                <GuidanceDisclosure compact assisted verification="needs_confirmation" availability="online" />
              )}
              <button
                onClick={() =>
                  navigate(`/navigate?situation=${encodeURIComponent(debouncedQuery)}`)
                }
                className="text-sm text-primary font-medium hover:underline flex items-center gap-1"
              >
                Get AI guidance for "{debouncedQuery}"
                <ChevronRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty state — no query */}
      {!hasQuery && (
        <div className="text-center py-12 space-y-4">
          <div className="text-5xl">🧭</div>
          <div>
            <p className="text-base font-semibold text-foreground">Search Haki Navigator</p>
            <p className="text-sm text-muted-foreground mt-1">
              Find processes, life events, articles, and civic categories
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {["national ID", "birth certificate", "NHIF", "land title", "business permit"].map((term) => (
              <button
                key={term}
                onClick={() => setQuery(term)}
                className="px-3 py-1.5 rounded-full border border-border text-xs text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
