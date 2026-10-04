import { Link, useLocation } from "wouter";
import {
  AlertTriangle, ArrowLeft, ArrowRight, Banknote, ChevronRight, Clock, Compass, Globe,
  Landmark, MessageCircleQuestion, Search, SearchX, Sparkles, X, Zap,
  IdCard, Scale, Heart, Siren, Briefcase, GraduationCap, HardHat, Home, Car, Sprout,
  Users, Gift, MapPin, Building2, BookOpen, ShieldCheck, ShoppingBag, Leaf, Baby,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { buildBrowseHierarchy, getBrowseAncestors, type BrowseCategory } from "@shared/browseHierarchy";
import { resolveBrowseDestination } from "@shared/browseDestination";
import { findMatchingServices } from "@shared/browseServiceMatch";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────
// HAKI Human-to-Institution Language Architecture (unchanged from the
// earlier Life Services pass): a person recognizes a *situation* ("I lost
// my national ID") long before they know its official name ("National
// Identity Card Replacement"). taxonomy_categories carries both --
// exampleQuery (human) and label (official). Human first, official as a
// quiet secondary line, never the reverse.
// ─────────────────────────────────────────────────────────────────────────
function humanPrimaryLabel(category: BrowseCategory): { primary: string; official: string | null } {
  if (category.exampleQuery && category.exampleQuery.trim().length > 0) {
    return { primary: category.exampleQuery, official: category.label };
  }
  return { primary: category.label, official: null };
}

function responsibleOrganizationOf(category: BrowseCategory): { slug: string; name: string } | null {
  const meta = category.navigationMetadata as { responsibleOrganization?: { slug?: string; name?: string } } | null | undefined;
  const org = meta?.responsibleOrganization;
  if (org?.slug && org?.name) return { slug: org.slug, name: org.name };
  return null;
}

// Real icon/colour vocabulary already stored per taxonomy row (same
// icon/colorToken strings TaxonomyNav.tsx's own drawer already renders) --
// mirrored here rather than imported so this page's visual language
// doesn't silently change if that drawer's own map is edited for
// unrelated reasons. Unknown values fall back to a neutral Compass/slate,
// never a guess at what the row "should" be.
const AREA_ICON_MAP: Record<string, LucideIcon> = {
  "id-card": IdCard, "scale": Scale, "heart": Heart, "siren": Siren, "briefcase": Briefcase,
  "banknote": Banknote, "graduation-cap": GraduationCap, "hard-hat": HardHat, "home": Home,
  "car": Car, "sprout": Sprout, "users": Users, "gift": Gift, "map-pin": MapPin,
  "building-2": Building2, "book-open": BookOpen, "compass": Compass, "shield-check": ShieldCheck,
  "shopping-bag": ShoppingBag, "leaf": Leaf, "baby": Baby, "globe": Globe,
};
const AREA_COLOR_MAP: Record<string, { bg: string; text: string }> = {
  blue: { bg: "bg-blue-100", text: "text-blue-700" },
  purple: { bg: "bg-purple-100", text: "text-purple-700" },
  rose: { bg: "bg-rose-100", text: "text-rose-700" },
  red: { bg: "bg-red-100", text: "text-red-700" },
  indigo: { bg: "bg-indigo-100", text: "text-indigo-700" },
  emerald: { bg: "bg-emerald-100", text: "text-emerald-700" },
  amber: { bg: "bg-amber-100", text: "text-amber-700" },
  teal: { bg: "bg-teal-100", text: "text-teal-700" },
  orange: { bg: "bg-orange-100", text: "text-orange-700" },
  cyan: { bg: "bg-cyan-100", text: "text-cyan-700" },
  green: { bg: "bg-green-100", text: "text-green-700" },
  pink: { bg: "bg-pink-100", text: "text-pink-700" },
  violet: { bg: "bg-violet-100", text: "text-violet-700" },
  sky: { bg: "bg-sky-100", text: "text-sky-700" },
  lime: { bg: "bg-lime-100", text: "text-lime-700" },
  slate: { bg: "bg-slate-100", text: "text-slate-700" },
};
function areaVisual(category: BrowseCategory) {
  const Icon = AREA_ICON_MAP[category.icon] ?? Compass;
  const colors = AREA_COLOR_MAP[category.colorToken] ?? AREA_COLOR_MAP.slate;
  return { Icon, colors };
}

type MatchedService = {
  slug: string;
  name: string;
  baseFeeAmount?: string | null;
  estProcessingDays?: number | null;
  isFullyDigital?: boolean | null;
};

// Business formation (Business Name / Private Limited Company) is real,
// sourced, verified content -- but it lives in the separate journey-
// template engine (server/routers/businessFormation.ts), not a ckm_service,
// so findMatchingServices() can never see it. These categories skip
// straight to the existing, tested /start-a-business flow -- the exact
// "don't make me click through a middleman page" treatment every other
// situation now gets via resolveSituationTarget below, just via a fixed
// map instead of fuzzy matching (only two real entity types exist today).
const BUSINESS_FORMATION_ROUTES: Record<string, string> = {
  "biz-name-search": "/start-a-business/route/sole-trader",
  "biz-company-ltd": "/start-a-business/route/private-limited-company",
  "biz-brs-limited-co": "/start-a-business/route/private-limited-company",
  "biz-register": "/start-a-business/choose",
};

type SituationTarget =
  | { kind: "service"; href: string; guided: true }
  | { kind: "disambiguate"; href: string; guided: true; matchCount: number }
  | { kind: "guidance"; href: string; guided: false }
  | { kind: "area"; href: string; guided: false };

/** The one piece of logic that collapses the old 4-tap path into 2: decide,
 * BEFORE the user taps, exactly where a situation leads -- straight into
 * its one real service, into a short "which of these" choice when more than
 * one service matches, straight into Ask Haki when none does, or one level
 * deeper when the node is actually a sub-area (has its own children). Never
 * invents a target: every branch resolves to either a real matched
 * ckm_service or the taxonomy's own already-real exampleQuery-driven
 * guidance link (resolveBrowseDestination). */
function resolveSituationTarget(node: BrowseCategory, childCount: number, services: readonly MatchedService[], emergencyIdBySlug: ReadonlyMap<string, string>): SituationTarget {
  if (childCount > 0) return { kind: "area", href: `/browse/${encodeURIComponent(node.slug)}`, guided: false };

  const formationHref = BUSINESS_FORMATION_ROUTES[node.slug];
  if (formationHref) return { kind: "service", href: formationHref, guided: true };

  // Emergency situations have a real, tested, hotline-and-workflow
  // experience at /emergency already -- route straight there (same as
  // clicking the category card on that page) instead of falling through
  // to the generic Ask Haki chat, which has no verified content for most
  // of these exact phrasings and previously dead-ended ("isn't in Haki
  // Navigator's verified database yet") on e.g. "There has been an
  // accident", recommending the Legal Aid line instead of an ambulance.
  const emergencyId = node.parentSlug === "emergencies" ? emergencyIdBySlug.get(node.slug) : undefined;
  if (emergencyId) return { kind: "service", href: `/emergency?category=${encodeURIComponent(emergencyId)}`, guided: true };

  const matches = findMatchingServices(node.label, services);
  if (matches.length === 1) return { kind: "service", href: `/knowledge/services/${matches[0].slug}`, guided: true };
  if (matches.length > 1) return { kind: "disambiguate", href: `/browse/${encodeURIComponent(node.slug)}`, guided: true, matchCount: matches.length };

  const destination = resolveBrowseDestination(node);
  return { kind: "guidance", href: destination.href, guided: false };
}

/** Root-level life area: a big icon, a name, and how many real situations
 * live inside -- nothing to read, just enough to recognize and tap. The
 * "N ways to get help" count is real (childCount), never a filler phrase. */
function AreaTile({ category, childCount }: { category: BrowseCategory; childCount: number }) {
  const { Icon, colors } = areaVisual(category);
  return (
    <Link
      href={`/browse/${encodeURIComponent(category.slug)}`}
      className="group flex flex-col items-center gap-2.5 rounded-2xl border border-border/70 bg-card p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 motion-reduce:transform-none sm:p-5"
    >
      <div className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl sm:h-16 sm:w-16", colors.bg, colors.text)}>
        <Icon className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
      </div>
      <span className="font-display text-sm font-semibold leading-snug text-foreground sm:text-base">{category.label}</span>
      {childCount > 0 && <span className="text-xs text-muted-foreground">{childCount} things you can do</span>}
    </Link>
  );
}

/** A situation, as one large tappable row in a list -- not a card in a
 * grid. The human statement is the only thing to read; the "Guided" pill
 * is decided up front (resolveSituationTarget), so the person already
 * knows whether a real step-by-step service exists before they tap, not
 * after. Rows are a <Link> (never a synthetic onClick) so modifier-clicks,
 * middle-clicks and "open in new tab" keep working like every other link
 * on this page. */
function SituationRow({ node, childCount, services, emergencyIdBySlug }: { node: BrowseCategory; childCount: number; services: readonly MatchedService[]; emergencyIdBySlug: ReadonlyMap<string, string> }) {
  const { primary, official } = humanPrimaryLabel(node);
  const target = resolveSituationTarget(node, childCount, services, emergencyIdBySlug);
  return (
    <Link
      href={target.href}
      className="group flex items-center gap-3 px-3 py-3.5 transition-colors hover:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset sm:gap-4 sm:px-4"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-snug text-foreground sm:text-base">{primary}</p>
        {official && <p className="mt-0.5 text-xs text-muted-foreground">{official}</p>}
      </div>
      {target.guided && (
        <Badge className="shrink-0 border-primary/20 bg-primary/10 text-primary hover:bg-primary/10">
          <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" /> Guided
        </Badge>
      )}
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

/** List container for SituationRow -- one bordered surface with hairline
 * dividers between rows, the "panel" the design brief asks for instead of
 * a grid of individually-bordered cards. */
function SituationList({ nodes, hierarchy, services, emergencyIdBySlug }: { nodes: BrowseCategory[]; hierarchy: ReturnType<typeof buildBrowseHierarchy>; services: readonly MatchedService[]; emergencyIdBySlug: ReadonlyMap<string, string> }) {
  return (
    <div role="list" className="overflow-hidden rounded-2xl border border-border divide-y divide-border">
      {nodes.map((node) => (
        <div role="listitem" key={node.slug}>
          <SituationRow node={node} childCount={(hierarchy.childrenByParent[node.slug] ?? []).length} services={services} emergencyIdBySlug={emergencyIdBySlug} />
        </div>
      ))}
    </div>
  );
}

/** The hero action on a situation's own detail page: shown only when more
 * than one real service matched (the genuine disambiguation case) or when
 * reached directly (deep link / shared URL / search result) rather than
 * through a list row that already skipped ahead. One unmistakable
 * button-sized card per match. */
function ServiceHero({ service, solo }: { service: MatchedService; solo: boolean }) {
  return (
    <Link
      href={`/knowledge/services/${service.slug}`}
      className={
        "group flex items-center gap-3 rounded-2xl border-2 border-primary/35 bg-primary/[0.06] p-4 transition-all hover:border-primary hover:bg-primary/10 sm:gap-4 sm:p-5 " +
        (solo ? "" : "min-w-[15rem] shrink-0 sm:min-w-[18rem]")
      }
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground sm:h-12 sm:w-12">
        <Zap className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wide text-primary">Verified service &middot; start now</p>
        <p className="mt-0.5 text-sm font-bold leading-snug text-foreground sm:text-base">{service.name}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {Number(service.baseFeeAmount) > 0 ? (
            <span className="flex items-center gap-1"><Banknote className="h-3 w-3" /> KES {Number(service.baseFeeAmount).toLocaleString()}</span>
          ) : (
            <span className="flex items-center gap-1 text-primary/80"><Banknote className="h-3 w-3" /> No fee</span>
          )}
          {service.estProcessingDays != null && (
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> ~{service.estProcessingDays} day{service.estProcessingDays === 1 ? "" : "s"}</span>
          )}
          {service.isFullyDigital && (
            <span className="flex items-center gap-1 text-blue-600"><Globe className="h-3 w-3" /> Online</span>
          )}
        </div>
      </div>
      <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

function BrowseSkeleton() {
  return (
      <main className="container py-8 md:py-12" aria-busy="true" aria-label="Loading Life Services">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-5 w-full max-w-2xl" />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="h-28 rounded-2xl" />)}
        </div>
      </main>
  );
}

export default function BrowseExplorer() {
  const [location, navigate] = useLocation();
  const slug = location.startsWith("/browse/") ? decodeURIComponent(location.slice("/browse/".length).split("/")[0] ?? "") : null;
  const { data, isLoading, isError, refetch } = trpc.taxonomy.hierarchy.useQuery({ jurisdiction: "KE" }, { staleTime: 5 * 60 * 1000 });
  const hierarchy = useMemo(() => buildBrowseHierarchy((data?.categories ?? []) as BrowseCategory[]), [data?.categories]);
  const category = slug ? hierarchy.nodesBySlug[slug] : null;
  const ancestors = category ? getBrowseAncestors(hierarchy, category.slug) : [];
  const children = category ? hierarchy.childrenByParent[category.slug] ?? [] : hierarchy.roots;
  const siblings = category?.parentSlug ? hierarchy.childrenByParent[category.parentSlug] ?? [] : hierarchy.roots;
  const destination = category ? resolveBrowseDestination(category) : null;
  const businessFormationHref = category ? BUSINESS_FORMATION_ROUTES[category.slug] : undefined;

  // Ground truth for routing "emergencies" leaf situations straight into
  // the real /emergency hotline-and-workflow experience -- fetched live
  // (never hardcoded) since taxonomy_categories.slug doesn't always match
  // emergency.listCategories' legacy id 1:1 (e.g. historically
  // "emergency-breakdown" vs "emergency-road-breakdown").
  const { data: emergencyCategories } = trpc.emergency.listCategories.useQuery(undefined, { staleTime: 5 * 60 * 1000 });
  const emergencyIdBySlug = useMemo(
    () => new Map<string, string>((emergencyCategories ?? []).map((c: any): [string, string] => [c.slug, c.id])),
    [emergencyCategories]
  );
  const emergencyCategoryId = category?.parentSlug === "emergencies" ? emergencyIdBySlug.get(category.slug) : undefined;
  const isLeafCategory = !!category && children.length === 0;
  const categoryHeading = category ? humanPrimaryLabel(category) : null;

  // Bridge to the real CKM services: a situation whose label confidently
  // matches a real, verified service should lead straight to that
  // service's A-Z workflow -- both here (the disambiguation/fallback
  // detail view) and up in SituationRow (the fast path that skips this
  // page entirely for the common single-match and no-match cases).
  // Explicit limit: ckm.listServices defaults to 50 (alphabetical by
  // name) and the real catalogue already exceeds that.
  const { data: allServices } = trpc.ckm.listServices.useQuery({ limit: 200 }, { staleTime: 5 * 60 * 1000 });
  const services = allServices ?? [];
  const matchedServices = useMemo(
    () => (category ? findMatchingServices(category.label, services) : []),
    [category, services]
  );

  // The step-by-step "flow" preview only makes sense when there's exactly
  // one unambiguous match -- otherwise it'd be unclear which journey the
  // steps belong to. Cheap to fetch: one extra query, only when it applies.
  const soloMatchSlug = matchedServices.length === 1 ? matchedServices[0].slug : undefined;
  const { data: soloService } = trpc.ckm.getService.useQuery(
    { slug: soloMatchSlug! },
    { enabled: !!soloMatchSlug, staleTime: 5 * 60 * 1000 }
  );
  const flowSteps = (soloService as any)?.workflow?.steps ?? [];

  // Search must understand both worlds -- a person typing "landlord" or
  // "eviction" (human) and one typing "tenancy tribunal" (official) should
  // converge on the same result. taxonomy.search already matches against
  // label, exampleQuery and description server-side.
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);
  const searchResults = trpc.taxonomy.search.useQuery(
    { query: debouncedSearch, jurisdiction: "KE", limit: 20 },
    { enabled: !category && debouncedSearch.length >= 2 }
  );
  const isSearching = !category && debouncedSearch.length >= 2;

  if (isLoading) return <BrowseSkeleton />;

  // A real fetch failure previously looked identical to "zero categories
  // exist" -- the hierarchy silently built as empty and the page rendered
  // with nothing under it, no indication anything had gone wrong.
  if (isError) {
    return (
      <main className="container py-12 md:py-16">
        <Card className="mx-auto max-w-2xl border-destructive/20 bg-destructive/5">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-destructive" aria-hidden="true" />
            <h1 className="mt-4 font-display text-xl sm:text-2xl font-semibold">Couldn't load Life Services</h1>
            <p className="mt-2 text-muted-foreground">This is a connection problem, not a sign there's nothing here.</p>
            <Button className="mt-6" onClick={() => refetch()}>Try again</Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (slug && !category) {
    return (
        <main className="container py-12 md:py-16">
          <Card className="mx-auto max-w-2xl border-dashed">
            <CardContent className="p-8 text-center">
              <SearchX className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
              <h1 className="mt-4 font-display text-xl sm:text-2xl font-semibold">This isn't available right now</h1>
              <p className="mt-2 text-muted-foreground">It may have been retired, renamed, or be unavailable in the current Life Services list.</p>
              <Button className="mt-6" onClick={() => navigate("/browse")}>Back to Life Services</Button>
            </CardContent>
          </Card>
        </main>
    );
  }

  return (
      <main className="container py-6 md:py-10">
        {data?.source === "fallback" && (
          <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Life Services is temporarily showing limited built-in data while the managed hierarchy is unavailable.
          </p>
        )}

        {/* One compact line: back + full breadcrumb trail. */}
        <div className="mb-5 flex items-center gap-2">
          {category?.parentSlug && (
            <button
              onClick={() => navigate(`/browse/${category.parentSlug}`)}
              aria-label={`Back to ${ancestors.at(-1)?.label ?? "Life Services"}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <nav aria-label="Life Services navigation trail" className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <Link href="/browse" className="rounded px-1 py-0.5 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Life Services</Link>
            {ancestors.map((ancestor) => (
              <span key={ancestor.slug} className="flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <Link href={`/browse/${encodeURIComponent(ancestor.slug)}`} className="rounded px-1 py-0.5 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">{ancestor.label}</Link>
              </span>
            ))}
            {category && <span className="flex items-center gap-1.5"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><span className="font-medium text-foreground">{category.label}</span></span>}
          </nav>
        </div>

        <section className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {category ? (isLeafCategory ? "Your situation" : "Life area") : "Life Services"}
          </p>
          <h1 className={
            !category
              ? "mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground"
              : isLeafCategory
                ? "mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-foreground leading-snug"
                : "mt-2 font-display text-xl sm:text-2xl font-semibold tracking-tight text-foreground"
          }>
            {!category
              ? "What are you trying to do?"
              : isLeafCategory
                ? categoryHeading!.primary
                : category.label}
          </h1>
          {/* The bridge between the two worlds: the human statement above is
              primary, this is the quiet, bracketed official term underneath
              -- recognition for a professional, education for everyone
              else, never the dominant line on the page. */}
          {category && isLeafCategory && categoryHeading!.official && (
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              Official term: <span className="text-foreground">{categoryHeading!.official}</span>
            </p>
          )}
          {category && responsibleOrganizationOf(category) && (
            <Link
              href={`/directory/${responsibleOrganizationOf(category)!.slug}`}
              className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <Landmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Handled by {responsibleOrganizationOf(category)!.name}
            </Link>
          )}
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {category
              ? (!isLeafCategory || !categoryHeading!.official) && category.description
                ? category.description
                : null
              : "Pick what's going on below, or describe it in your own words -- you never need to know the official name."}
          </p>
        </section>

        {/* Search understands both worlds -- "landlord", "eviction" (human)
            and "tenancy tribunal" (official) all resolve through the same
            taxonomy.search query. Root-only: inside an area, siblings
            already cover lateral discovery. */}
        {!category && (
          <div className="relative mt-5 max-w-xl">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Describe what's happening, e.g. 'landlord won't return my deposit'"
              aria-label="Search Life Services by situation or official term"
              className="h-11 pl-9 text-base"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {/* The hero: a situation whose label confidently matches a real,
            verified service leads straight here. Reached now only via a
            deep link, a search result, or a genuine 2-3-way disambiguation
            -- a single real match no longer routes through this page at
            all (SituationRow sends it straight to the service). */}
        {businessFormationHref && (
          <section className="mt-5 max-w-3xl">
            <Link
              href={businessFormationHref}
              className="group flex items-center gap-3 rounded-2xl border-2 border-primary/35 bg-primary/[0.06] p-4 transition-all hover:border-primary hover:bg-primary/10 sm:gap-4 sm:p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground sm:h-12 sm:w-12">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wide text-primary">Verified · Business Registration Service</p>
                <p className="mt-0.5 text-sm font-bold leading-snug text-foreground sm:text-base">Start business registration</p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </section>
        )}

        {!businessFormationHref && matchedServices.length > 0 && (
          <section className="mt-5 max-w-3xl">
            {matchedServices.length > 1 && (
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Which of these matches you?</p>
            )}
            <div className={matchedServices.length === 1 ? "" : "no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0"}>
              {matchedServices.map((svc) => (
                <ServiceHero key={svc.slug} service={svc} solo={matchedServices.length === 1} />
              ))}
            </div>
            {soloMatchSlug && flowSteps.length > 0 && (
              <Link
                href={`/knowledge/services/${soloMatchSlug}`}
                className="mt-3 block rounded-xl border border-border/70 bg-card/60 p-3.5 transition-colors hover:border-primary/30 sm:p-4"
              >
                <p className="mb-2.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">The steps, at a glance</p>
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {flowSteps.slice(0, 6).map((step: any, i: number) => (
                    <div key={step.id} className="flex shrink-0 items-center gap-1.5">
                      <div className="flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">{i + 1}</span>
                        <span className="whitespace-nowrap text-xs font-medium text-foreground">{step.title}</span>
                      </div>
                      {i < Math.min(flowSteps.length, 6) - 1 && <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/40" aria-hidden="true" />}
                    </div>
                  ))}
                  {flowSteps.length > 6 && <span className="ml-1 shrink-0 text-xs font-medium text-muted-foreground">+{flowSteps.length - 6} more</span>}
                </div>
              </Link>
            )}
          </section>
        )}

        {/* No real workflow exists yet for this situation -- Ask Haki chat
            is the only option, so it's the primary action here. Reached
            now only via deep link/search; SituationRow sends a no-match
            situation straight here without this extra click. */}
        {emergencyCategoryId && (
          <section className="mt-5 max-w-3xl">
            <Link
              href={`/emergency?category=${encodeURIComponent(emergencyCategoryId)}`}
              className="group flex items-center gap-3 rounded-2xl border-2 border-red-500/35 bg-red-500/[0.06] p-4 transition-all hover:border-red-500 hover:bg-red-500/10 sm:gap-4 sm:p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white sm:h-12 sm:w-12">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wide text-red-600">Verified · Emergency Hotlines & Guidance</p>
                <p className="mt-0.5 text-sm font-bold leading-snug text-foreground sm:text-base">Get emergency help now</p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-red-600 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </section>
        )}

        {!emergencyCategoryId && !businessFormationHref && matchedServices.length === 0 && destination?.kind === "guidance" && (
          <div className="mt-5 max-w-3xl">
            <Button size="lg" className="h-12 text-base" onClick={() => navigate(destination.href)}>
              <Sparkles className="mr-2 h-4 w-4" /> Ask Haki about this
            </Button>
          </div>
        )}

        {isSearching ? (
          <section className="mt-8" aria-labelledby="browse-search-heading">
            <h2 id="browse-search-heading" className="font-display text-lg sm:text-xl font-semibold">
              {searchResults.isLoading ? "Searching…" : `${searchResults.data?.length ?? 0} match${searchResults.data?.length === 1 ? "" : "es"} for "${debouncedSearch}"`}
            </h2>
            {searchResults.isLoading ? (
              <div className="mt-4 space-y-2">
                {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-16 rounded-xl" />)}
              </div>
            ) : searchResults.data && searchResults.data.length > 0 ? (
              <div className="mt-4">
                <SituationList nodes={searchResults.data as BrowseCategory[]} hierarchy={hierarchy} services={services} emergencyIdBySlug={emergencyIdBySlug} />
              </div>
            ) : (
              <div className="mt-4 max-w-xl text-sm text-muted-foreground">
                <p>No situation or service matches "{debouncedSearch}" yet.</p>
                <Link href="/navigate" className="mt-2 inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  Describe it to Ask Haki instead <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </section>
        ) : children.length > 0 && (
          !category ? (
            // Root: 17 life areas, as a big icon-forward launcher grid --
            // the "ONE CLICK -> Life Services" surface. No descriptions, no
            // situation previews: recognition from icon + name alone.
            <section className="mt-8" aria-labelledby="browse-areas-heading">
              <h2 id="browse-areas-heading" className="sr-only">Life areas</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {children.map((area) => (
                  <AreaTile key={area.slug} category={area} childCount={(hierarchy.childrenByParent[area.slug] ?? []).length} />
                ))}
              </div>
            </section>
          ) : (
            // Inside an area: a list of situations in plain language, each
            // already resolved (SituationRow/resolveSituationTarget) to
            // skip straight to its real service, straight to Ask Haki, or
            // one level deeper for a genuine sub-area -- never a dead middle
            // click.
            <section className="mt-8" aria-labelledby="browse-children-heading">
              <h2 id="browse-children-heading" className="font-display text-lg sm:text-xl font-semibold">
                What's going on?
              </h2>
              <div className="mt-4">
                <SituationList nodes={children} hierarchy={hierarchy} services={services} emergencyIdBySlug={emergencyIdBySlug} />
              </div>
            </section>
          )
        )}

        {!isSearching && category && !businessFormationHref && children.length === 0 && matchedServices.length === 0 && (
          <p className="mt-5 max-w-2xl text-sm text-muted-foreground">
            No real, verified guide exists for this yet -- ask Haki above, or try a related task below.
          </p>
        )}

        {/* One horizontal rail for every lateral move: sibling situations
            plus (when it isn't already the primary action above) Ask Haki
            as a small trailing option. */}
        {category && (siblings.length > 1 || (destination?.kind === "guidance" && matchedServices.length > 0)) && (
          <section className="mt-8 border-t pt-6" aria-labelledby="browse-siblings-heading">
            <h2 id="browse-siblings-heading" className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Related tasks</h2>
            <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
              {siblings.filter((sibling) => sibling.slug !== category.slug).map((sibling) => (
                <Link key={sibling.slug} href={`/browse/${encodeURIComponent(sibling.slug)}`} className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  {sibling.label}
                </Link>
              ))}
              {destination?.kind === "guidance" && matchedServices.length > 0 && (
                <button
                  onClick={() => navigate(destination.href)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary"
                >
                  <MessageCircleQuestion className="h-3.5 w-3.5" /> Not finding it? Ask Haki
                </button>
              )}
            </div>
          </section>
        )}
      </main>
  );
}
