import { Link, useLocation } from "wouter";
import { AlertTriangle, ArrowLeft, ArrowRight, Banknote, ChevronRight, ClipboardList, Clock, Compass, Globe, MessageCircleQuestion, SearchX, Sparkles, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { buildBrowseHierarchy, getBrowseAncestors, type BrowseCategory } from "@shared/browseHierarchy";
import { resolveBrowseDestination } from "@shared/browseDestination";
import { findMatchingServices } from "@shared/browseServiceMatch";
import { useMemo } from "react";

type MatchedService = {
  slug: string;
  name: string;
  baseFeeAmount?: string | null;
  estProcessingDays?: number | null;
  isFullyDigital?: boolean | null;
};

/** The hero action: a category whose label confidently matches a real,
 * verified service leads straight here -- one unmistakable button-sized
 * card per match, sized and worded to get tapped immediately, not read
 * like a description. Row-oriented (not a vertical list) so 2-3 matches
 * for the same category sit side by side as alternatives, not a stack the
 * eye has to sort through. */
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

/** The signature element: a horizontal, scannable strip of the real
 * workflow's steps, so the "flow" is visible before committing to a click
 * -- not just a promise that one exists behind a link. Only rendered when
 * exactly one service matched (so it's unambiguous which journey is being
 * previewed) and its steps have loaded. */
function FlowPreview({ steps, serviceSlug }: { steps: { id: number | string; title: string }[]; serviceSlug: string }) {
  if (steps.length === 0) return null;
  const shown = steps.slice(0, 6);
  const remaining = steps.length - shown.length;
  return (
    <Link
      href={`/knowledge/services/${serviceSlug}`}
      className="mt-3 block rounded-xl border border-border/70 bg-card/60 p-3.5 transition-colors hover:border-primary/30 sm:p-4"
    >
      <p className="mb-2.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">The steps, at a glance</p>
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {shown.map((step, i) => (
          <div key={step.id} className="flex shrink-0 items-center gap-1.5">
            <div className="flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">{i + 1}</span>
              <span className="whitespace-nowrap text-xs font-medium text-foreground">{step.title}</span>
            </div>
            {i < shown.length - 1 && <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/40" aria-hidden="true" />}
          </div>
        ))}
        {remaining > 0 && <span className="ml-1 shrink-0 text-xs font-medium text-muted-foreground">+{remaining} more</span>}
      </div>
    </Link>
  );
}

function CategoryTile({ category, childCount }: { category: BrowseCategory; childCount: number }) {
  return (
    <Link
      href={`/browse/${encodeURIComponent(category.slug)}`}
      className="group block h-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <Card className="h-full border-border/70 shadow-sm transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-md motion-reduce:transform-none">
        <CardContent className="flex h-full flex-col gap-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            {childCount > 0 && <Badge variant="secondary">{childCount} areas</Badge>}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold text-foreground">{category.label}</h2>
            {category.description && <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted-foreground">{category.description}</p>}
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Explore <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden="true" />
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}

function BrowseSkeleton() {
  return (
      <main className="container py-8 md:py-12" aria-busy="true" aria-label="Loading the Browse hierarchy">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-5 w-full max-w-2xl" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-52 rounded-2xl" />)}
        </div>
      </main>
  );
}

// Business formation (Business Name / Private Limited Company) is real,
// sourced, verified content -- but it lives in the separate journey-
// template engine (server/routers/businessFormation.ts), not a ckm_service,
// so findMatchingServices() can never see it. Rather than duplicating that
// already-complete content into a second ckm_workflow record (which would
// start with zero real steps -- the same "verified but empty" bug this
// whole effort exists to eliminate), these categories link straight to the
// existing, tested /start-a-business flow. Deliberately a short, exact map
// (not fuzzy matching) since there are only two real entity types today.
const BUSINESS_FORMATION_ROUTES: Record<string, string> = {
  "biz-name-search": "/start-a-business/route/sole-trader",
  "biz-company-ltd": "/start-a-business/route/private-limited-company",
  "biz-brs-limited-co": "/start-a-business/route/private-limited-company",
  "biz-register": "/start-a-business/choose",
};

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

  // Bridge to the real CKM services: a category whose label confidently
  // matches a real, verified service should lead straight to that service's
  // A-Z workflow, not into open-ended chat. Ask Haki stays available as
  // accompanying support, never the only destination for something real.
  const { data: allServices } = trpc.ckm.listServices.useQuery({}, { staleTime: 5 * 60 * 1000 });
  const matchedServices = useMemo(
    () => (category ? findMatchingServices(category.label, allServices ?? []) : []),
    [category, allServices]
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

  if (isLoading) return <BrowseSkeleton />;

  // A real fetch failure previously looked identical to "zero categories
  // exist" -- the hierarchy silently built as empty and the page rendered
  // "All published categories" with nothing under it, no indication
  // anything had gone wrong. This is distinct from the `source === "fallback"`
  // banner below, which is a deliberate, already-handled soft-degradation
  // state (built-in data, not an error).
  if (isError) {
    return (
      <main className="container py-12 md:py-16">
        <Card className="mx-auto max-w-2xl border-destructive/20 bg-destructive/5">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-destructive" aria-hidden="true" />
            <h1 className="mt-4 font-display text-xl sm:text-2xl font-semibold">Couldn't load Browse categories</h1>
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
              <h1 className="mt-4 font-display text-xl sm:text-2xl font-semibold">This category is not published</h1>
              <p className="mt-2 text-muted-foreground">It may have been retired, renamed, or be unavailable in the current Browse hierarchy.</p>
              <Button className="mt-6" onClick={() => navigate("/browse")}>Browse available categories</Button>
            </CardContent>
          </Card>
        </main>
    );
  }

  return (
      <main className="container py-6 md:py-10">
        {data?.source === "fallback" && (
          <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Browse is temporarily showing limited built-in navigation data while the managed hierarchy is unavailable.
          </p>
        )}

        {/* One compact line: back + full breadcrumb trail. The old layout
            gave "Back" its own full-width row above an already-equivalent
            breadcrumb -- two ways to say the same thing before the user
            reaches anything useful. */}
        <div className="mb-5 flex items-center gap-2">
          {category?.parentSlug && (
            <button
              onClick={() => navigate(`/browse/${category.parentSlug}`)}
              aria-label={`Back to ${ancestors.at(-1)?.label ?? "Browse"}`}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <nav aria-label="Browse hierarchy" className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <Link href="/browse" className="rounded px-1 py-0.5 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Browse</Link>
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
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{category ? "Category" : "Universal Browse"}</p>
          <h1 className="mt-2 font-display text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            {category?.label ?? "Explore life situations"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {category?.description ?? "Choose a verified life-navigation area. You can move through its existing hierarchy before starting guidance."}
          </p>
        </section>

        {/* The hero: a category whose label confidently matches a real,
            verified service leads straight here. This is the dominant
            element on the page whenever it applies -- not a card buried
            below scaffolding -- because it's the fastest path to actually
            finishing the task. Multiple matches sit side by side in a
            horizontal row (alternatives to choose between), not stacked. */}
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
            <div className={matchedServices.length === 1 ? "" : "no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0"}>
              {matchedServices.map((svc) => (
                <ServiceHero key={svc.slug} service={svc} solo={matchedServices.length === 1} />
              ))}
            </div>
            {soloMatchSlug && <FlowPreview steps={flowSteps} serviceSlug={soloMatchSlug} />}
          </section>
        )}

        {/* No real workflow exists yet for this category -- Ask Haki chat
            is the only option, so it's the primary action here (and only
            here: the moment a real service exists, chat is demoted below). */}
        {!businessFormationHref && matchedServices.length === 0 && destination?.kind === "guidance" && (
          <div className="mt-5 max-w-3xl">
            <Button onClick={() => navigate(destination.href)}>
              <Sparkles className="mr-2 h-4 w-4" /> Start guidance for this area
            </Button>
          </div>
        )}

        {children.length > 0 && (
          <section className="mt-8" aria-labelledby="browse-children-heading">
            <h2 id="browse-children-heading" className="font-display text-lg sm:text-xl font-semibold">
              {category ? "Explore within this area" : "All published categories"}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {children.map((child) => <CategoryTile key={child.slug} category={child} childCount={(hierarchy.childrenByParent[child.slug] ?? []).length} />)}
            </div>
          </section>
        )}

        {category && !businessFormationHref && children.length === 0 && matchedServices.length === 0 && (
          <p className="mt-5 max-w-2xl text-sm text-muted-foreground">
            No real, verified guide exists for this yet -- ask Haki below, or try a related task.
          </p>
        )}

        {/* One horizontal rail for every lateral move: sibling categories
            plus (when it isn't already the primary action above) Ask Haki
            as a small trailing option -- accompanying support, never the
            destination for something real. */}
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
