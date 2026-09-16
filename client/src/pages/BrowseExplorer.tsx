import { Link, useLocation } from "wouter";
import { AlertTriangle, ArrowLeft, ArrowRight, Banknote, ChevronRight, ClipboardList, Clock, Compass, MessageCircleQuestion, SearchX, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { buildBrowseHierarchy, getBrowseAncestors, type BrowseCategory } from "@shared/browseHierarchy";
import { resolveBrowseDestination } from "@shared/browseDestination";
import { findMatchingServices } from "@shared/browseServiceMatch";
import { useMemo } from "react";

/** A real, verified service that matches this category -- the primary CTA
 * whenever one exists, since it leads straight to the actual A-Z workflow
 * instead of a conversation about it. */
function MatchedServiceCard({ service }: { service: { slug: string; name: string; baseFeeAmount?: string | null; estProcessingDays?: number | null } }) {
  return (
    <Link
      href={`/knowledge/services/${service.slug}`}
      className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 transition-colors hover:border-primary/50 hover:bg-primary/10"
    >
      <div className="rounded-lg bg-primary/15 p-2 text-primary shrink-0">
        <ClipboardList className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{service.name}</p>
        <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
          {Number(service.baseFeeAmount) > 0 && (
            <span className="flex items-center gap-1"><Banknote className="h-3 w-3" /> KES {Number(service.baseFeeAmount).toLocaleString()}</span>
          )}
          {service.estProcessingDays != null && (
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> ~{service.estProcessingDays} day{service.estProcessingDays === 1 ? "" : "s"}</span>
          )}
        </div>
      </div>
      <ArrowRight className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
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

  // Bridge to the real CKM services: a category whose label confidently
  // matches a real, verified service should lead straight to that service's
  // A-Z workflow, not into open-ended chat. Ask Haki stays available as
  // accompanying support, never the only destination for something real.
  const { data: allServices } = trpc.ckm.listServices.useQuery({}, { staleTime: 5 * 60 * 1000 });
  const matchedServices = useMemo(
    () => (category ? findMatchingServices(category.label, allServices ?? []) : []),
    [category, allServices]
  );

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

        <nav aria-label="Browse hierarchy" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/browse" className="rounded px-1 py-0.5 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Browse</Link>
          {ancestors.map((ancestor) => (
            <span key={ancestor.slug} className="flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <Link href={`/browse/${encodeURIComponent(ancestor.slug)}`} className="rounded px-1 py-0.5 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">{ancestor.label}</Link>
            </span>
          ))}
          {category && <span className="flex items-center gap-1.5"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><span className="font-medium text-foreground">{category.label}</span></span>}
        </nav>

        {category?.parentSlug && (
          <Button variant="ghost" size="sm" className="mb-4 -ml-2" onClick={() => navigate(`/browse/${category.parentSlug}`)}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to {ancestors.at(-1)?.label ?? "Browse"}
          </Button>
        )}

        <section className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{category ? "Category" : "Universal Browse"}</p>
          <h1 className="mt-2 font-display text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            {category?.label ?? "Explore life situations"}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            {category?.description ?? "Choose a verified life-navigation area. You can move through its existing hierarchy before starting guidance."}
          </p>
          {/* Real services take priority: a category label that confidently
              matches a verified service goes straight to its A-Z workflow.
              "Start guidance" only appears here, as the primary action, when
              no real workflow exists yet. */}
          {matchedServices.length === 0 && destination?.kind === "guidance" && (
            <Button className="mt-5" onClick={() => navigate(destination.href)}>
              <Sparkles className="mr-2 h-4 w-4" /> Start guidance for this area
            </Button>
          )}
        </section>

        {matchedServices.length > 0 && (
          <section className="mt-8 max-w-3xl" aria-labelledby="browse-real-services-heading">
            <h2 id="browse-real-services-heading" className="font-display text-lg sm:text-xl font-semibold">
              {matchedServices.length === 1 ? "Real service for this" : "Real services for this"}
            </h2>
            <div className="mt-4 space-y-2.5">
              {matchedServices.map((svc) => <MatchedServiceCard key={svc.slug} service={svc} />)}
            </div>
          </section>
        )}

        <section className="mt-9" aria-labelledby="browse-children-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="browse-children-heading" className="font-display text-lg sm:text-xl font-semibold">
                {category
                  ? children.length
                    ? "Explore within this area"
                    : matchedServices.length > 0
                      ? "No further subcategories"
                      : "No further published subcategories"
                  : "All published categories"}
              </h2>
              {category && children.length === 0 && matchedServices.length === 0 && (
                <p className="mt-1 text-sm text-muted-foreground">Guidance appears above only when this category has an existing published query.</p>
              )}
            </div>
            {category && <Link href="/browse" className="text-sm font-semibold text-primary hover:underline">All categories</Link>}
          </div>
          {children.length > 0 && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {children.map((child) => <CategoryTile key={child.slug} category={child} childCount={(hierarchy.childrenByParent[child.slug] ?? []).length} />)}
            </div>
          )}
        </section>

        {/* Ask Haki stays reachable as accompanying support, never the
            destination itself -- demoted below the real content once any
            exists (matched services or subcategories), primary only when
            this category has neither. */}
        {destination?.kind === "guidance" && (matchedServices.length > 0 || children.length > 0) && (
          <section className="mt-8 max-w-3xl">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate(destination.href)}>
              <MessageCircleQuestion className="h-3.5 w-3.5" /> Not finding it? Ask Haki about this situation
            </Button>
          </section>
        )}

        {category && siblings.length > 1 && (
          <section className="mt-10 border-t pt-7" aria-labelledby="browse-siblings-heading">
            <h2 id="browse-siblings-heading" className="font-display text-xl font-semibold">Related categories</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {siblings.filter((sibling) => sibling.slug !== category.slug).map((sibling) => (
                <Link key={sibling.slug} href={`/browse/${encodeURIComponent(sibling.slug)}`} className="rounded-full border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  {sibling.label}
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
  );
}
