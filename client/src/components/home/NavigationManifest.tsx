import { Link } from "wouter";
import { Store, Briefcase, Bell, Users, BookOpen, AlertTriangle, LayoutGrid, Tag, ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHomeLiveStats } from "@/hooks/useHomeLiveStats";

interface ManifestRow {
  code: string;
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  metric: string | null;
  tone?: "destructive";
}

/**
 * The home page's signature navigation device: a single continuous rail
 * (deliberately not a grid of equal-weight cards -- see the home page
 * redesign brief) where each row is one real destination with a live,
 * honest metric pulled from useHomeLiveStats. Reads like a departures
 * manifest -- a two-letter route code, the destination, and what's moving
 * through it right now -- rather than a marketing tile grid.
 *
 * "Navigate" (describe-your-situation) and "Ask Haki" are deliberately
 * absent as rows here: that's the hero console directly above, which is
 * already the dominant action. Repeating it as a secondary row in the same
 * breath would be the "section -> card -> page" duplication the redesign
 * brief explicitly calls out, not a second real destination.
 */
export function NavigationManifest() {
  const stats = useHomeLiveStats();

  const fmt = (n: number | null) => (n === null ? null : n.toLocaleString());

  const rows: ManifestRow[] = [
    {
      code: "OR",
      href: "/directory",
      label: "Organizations & services",
      description: "Verified institutions, businesses and providers",
      icon: Store,
      metric: fmt(stats.totalVerified) ? `${fmt(stats.totalVerified)} verified` : null,
    },
    {
      code: "OP",
      href: "/opportunities",
      label: "Opportunities",
      description: "Jobs, grants, tenders, training and loans",
      icon: Briefcase,
      metric: stats.isLoading ? null : `${stats.opportunitiesCount} open`,
    },
    {
      code: "PR",
      href: "/pricing",
      label: "Organization pricing",
      description: "Starter to Enterprise — plans for organizations on HAKI",
      icon: Tag,
      metric: null,
    },
    {
      code: "NT",
      href: "/notices",
      label: "Notices",
      description: "Gazette, ministries, counties and agencies",
      icon: Bell,
      metric: stats.isLoading ? null : `${stats.noticesCount} on the board`,
    },
    {
      code: "PP",
      href: "/cipe",
      label: "Public participation",
      description: "Consultations, polls, surveys and petitions",
      icon: Users,
      metric: stats.isLoading ? null : `${stats.participationCount} open`,
    },
    {
      code: "KB",
      href: "/knowledge",
      label: "Knowledge",
      description: "Verified guides, laws and official procedures",
      icon: BookOpen,
      metric: null,
    },
    {
      code: "EM",
      href: "/emergency",
      label: "Emergency services",
      description: "Police, ambulance, fire and crisis hotlines",
      icon: AlertTriangle,
      metric: "999 · 112",
      tone: "destructive",
    },
    {
      code: "LS",
      href: "/browse",
      label: "Life services",
      description: "Justice, land, business, health, tax, family — every domain, mapped",
      icon: LayoutGrid,
      metric: stats.isTaxonomyLoading ? null : `${stats.lifeServiceDomainsCount} domains`,
    },
  ];

  return (
    <section aria-labelledby="manifest-heading" className="container py-4 sm:py-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p id="manifest-heading" className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Direct access — already know where you're headed?
        </p>
      </div>

      <div role="list" className="overflow-hidden rounded-2xl border border-border bg-card">
        {rows.map((row, i) => {
          const Icon = row.icon;
          const destructive = row.tone === "destructive";
          return (
            <Link
              key={row.href}
              href={row.href}
              role="listitem"
              className={cn(
                "group flex items-center gap-3 sm:gap-4 px-3 sm:px-5 py-3.5 sm:py-4 transition-smooth-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                i !== rows.length - 1 && "border-b border-border/70",
                destructive ? "hover:bg-destructive/5" : "hover:bg-primary/5"
              )}
            >
              {/* Mono route code */}
              <span
                className={cn(
                  "shrink-0 font-mono text-[10px] sm:text-xs font-bold tracking-wider rounded-md h-7 w-7 sm:h-8 sm:w-8 flex items-center justify-center border",
                  destructive
                    ? "bg-destructive/10 text-destructive border-destructive/20"
                    : "bg-primary/10 text-primary border-primary/15"
                )}
                aria-hidden="true"
              >
                {row.code}
              </span>

              <Icon className={cn("hidden sm:block h-4 w-4 shrink-0", destructive ? "text-destructive" : "text-primary")} aria-hidden="true" />

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">{row.label}</span>
                <span className="block text-xs text-muted-foreground truncate">{row.description}</span>
              </span>

              <span className="hidden sm:block shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                {row.metric ?? ""}
              </span>

              <ChevronRight
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5",
                  destructive ? "group-hover:text-destructive" : "group-hover:text-primary"
                )}
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
