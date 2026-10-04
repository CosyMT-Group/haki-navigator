import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { ArrowRight, ShieldCheck, MapPin, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHomeLiveStats } from "@/hooks/useHomeLiveStats";

const STAT_ITEMS: Array<{ key: "totalOrganizations" | "totalVerified" | "totalSectors" | "totalServices"; label: string }> = [
  { key: "totalOrganizations", label: "Organizations tracked" },
  { key: "totalVerified", label: "Independently verified" },
  { key: "totalSectors", label: "Sectors mapped" },
  { key: "totalServices", label: "Services indexed" },
];

/**
 * Introduces HAKI Intelligence -- the platform's scoring/analytics layer
 * over the same organization data the Directory shows -- without inventing
 * a second, fictional feature. The readout numbers are real
 * (getDirectoryLiveStats, same COUNT(*) queries the Directory itself
 * trusts) and the featured organizations carry their real, already-computed
 * Business360 score (calculateBusinessIntelligenceScore, the same function
 * the Organization Intelligence dashboard uses) -- nothing here is a mockup
 * number standing in for a real one.
 */
export function OrganizationIntelligencePreview() {
  const stats = useHomeLiveStats();
  const topOrgsQuery = trpc.businesses.searchBusinesses.useQuery({ verificationStatus: "verified", limit: 6 });
  const topOrgs = (topOrgsQuery.data ?? []).filter((org: any) => org.intelligenceScore?.overallScore != null);

  return (
    <section aria-labelledby="intelligence-heading" className="container py-6 sm:py-14">
      <div className="grid gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-12">
        {/* Left: framing + real instrument readout */}
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-primary mb-2 sm:mb-3">
            <span className="rounded border border-primary/20 bg-primary/10 px-1 py-px text-[9px]" aria-hidden="true">OR</span>
            HAKI Intelligence
          </p>
          <h2 id="intelligence-heading" className="font-display text-2xl sm:text-3xl font-bold text-foreground leading-tight mb-3">
            The organizations layer, scored in real time.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4 sm:mb-6 max-w-md">
            Every verified organization on HAKI carries a live trust score — built from verification status,
            credentials, and real customer interactions, not a self-reported rating.
          </p>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:gap-y-5 mb-5 sm:mb-7 max-w-sm">
            {STAT_ITEMS.map(({ key, label }) => (
              <div key={key} className="border-l-2 border-primary/20 pl-3">
                <dd className="font-mono text-2xl font-bold text-foreground tabular-nums">
                  {stats.isLoading || stats[key] === null ? (
                    <span className="inline-block h-7 w-12 rounded skeleton align-middle" />
                  ) : (
                    stats[key]!.toLocaleString()
                  )}
                </dd>
                <dt className="text-[11px] text-muted-foreground mt-0.5">{label}</dt>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild size="sm" className="gap-1.5 font-semibold text-xs">
              <Link href="/directory/explore">
                Explore the directory <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5 font-semibold text-xs">
              <Link href="/directory/analytics">Full intelligence dashboard</Link>
            </Button>
          </div>
        </div>

        {/* Right: real top-verified organizations, each with its real score */}
        <div className="min-w-0">
          {topOrgsQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 rounded-2xl skeleton" />)}
            </div>
          ) : topOrgsQuery.isError ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-6 text-center h-full justify-center">
              <p className="text-sm text-muted-foreground">Couldn't load organization intelligence right now.</p>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => topOrgsQuery.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" /> Try again
              </Button>
            </div>
          ) : topOrgs.length === 0 ? (
            <div className="flex items-center justify-center rounded-2xl border border-dashed border-border p-6 text-center h-full">
              <p className="text-sm text-muted-foreground">No scored organizations yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {topOrgs.map((org: any) => (
                <Link
                  key={org.slug ?? org.organizationId}
                  href={org.slug ? `/directory/${org.slug}` : "/directory"}
                  className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 hover:border-primary/40 hover:shadow-md transition-all"
                >
                  <div className="shrink-0 flex flex-col items-center justify-center h-12 w-12 rounded-xl bg-primary/8 text-primary">
                    <span className="font-mono text-base font-bold leading-none tabular-nums">{org.intelligenceScore.overallScore}</span>
                    <span className="text-[8px] font-semibold uppercase tracking-wide leading-none mt-0.5">score</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">{org.name}</p>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                      <ShieldCheck className="h-3 w-3 text-emerald-600 shrink-0" />
                      <span className="truncate">{org.intelligenceScore.trustLabel}</span>
                    </div>
                    {org.county && (
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{org.county}</span>
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
