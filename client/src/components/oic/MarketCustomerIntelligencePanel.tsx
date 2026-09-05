/**
 * OIC — Market & Customer Intelligence (Section 2, per the product/UX
 * reference mock). Merges what used to be two separate top-level modules
 * (Demand, Customers & Journeys) into one section with two real
 * sub-capabilities, matching the mock's single "Market & Customer
 * Intelligence" panel (Demand / Customers / Journeys all live together
 * there) -- "Customers & Journeys" is deliberately not a competing
 * top-level module anymore.
 *
 * Demand is now genuinely wired: businesses.searchBusinesses (the real
 * directory search endpoint) logs every filtered search into the existing
 * analytics_events table, and this panel reads that same table, scoped to
 * this organization's own category. A category with zero recorded searches
 * yet shows an honest "connected, awaiting data" state -- never a fabricated
 * number. Customers & Journeys keeps the same real journey-outcome
 * telemetry (ops_citizen_experiences) it always had, unchanged.
 */
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Loader2,
  TrendingUp,
  MapPin,
  Search as SearchIcon,
  Route,
  MessageSquare,
  AlertTriangle,
  HelpCircle,
  RefreshCw,
} from "lucide-react";
import { MetricProvenance } from "./MetricProvenance";

function SectionCard({ icon: Icon, title, children, provenance }: { icon: React.ElementType; title: string; children: React.ReactNode; provenance?: React.ReactNode }) {
  return (
    <Card className="rounded-2xl border-slate-200 bg-white">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-900">{title}</h2>
          </div>
          {provenance}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function DemandTab({ organizationSlug }: { organizationSlug: string }) {
  const { data, isLoading, isError, refetch } = trpc.ops.getOrganizationDemandIntelligence.useQuery(
    { organizationSlug },
    { staleTime: 60_000 }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-2xl border-red-200 bg-white">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-slate-700 font-medium">Couldn't load demand intelligence right now.</p>
          <p className="text-xs text-slate-400">This is a connection problem, not a sign there's nothing to show.</p>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => refetch()}>
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8"><p className="text-sm text-slate-500">Demand intelligence isn't available right now — this organization couldn't be resolved.</p></CardContent>
      </Card>
    );
  }

  if (data.reason === "no_category_on_file") {
    return (
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8 space-y-2">
          <Badge className="bg-slate-100 text-slate-500 border border-slate-200 text-[10px] font-bold uppercase tracking-wider">Not yet connected</Badge>
          <p className="text-sm text-slate-600">This organization has no category on file yet, so demand cannot be scoped to it.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border" style={{ borderColor: "var(--oic-primary)", backgroundColor: "color-mix(in srgb, var(--oic-primary) 6%, white)" }}>
        <CardContent className="p-6 space-y-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--oic-primary)" }}>Category Search Demand (90 days)</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            HAKI now records every real directory search that carries a category, industry, county, or free-text query. This is genuine
            search demand for organizations in <span className="font-bold">{data.organization.category}</span>, not click-through to this
            specific organization — HAKI does not yet track which organization a searcher ultimately chooses.
          </p>
        </CardContent>
      </Card>

      {data.dataStatus === "unavailable" ? (
        <Card className="rounded-2xl border-slate-200 bg-white">
          <CardContent className="p-8 space-y-3">
            <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">Live — awaiting data</Badge>
            <p className="text-sm text-slate-600 leading-relaxed">
              Real search-demand capture is now connected for this category. No directory searches carrying
              "{data.organization.category}" have been recorded in the last 90 days yet — this will populate as
              people search HAKI's directory, not on a fixed schedule.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SectionCard
              icon={SearchIcon}
              title="Total searches"
              provenance={<MetricProvenance kind="observed" source="analytics_events (eventType=search)" period="Last 90 days" sample={`${data.totalSearches} search event(s)`} />}
            >
              <div className="text-3xl font-black text-slate-900">{data.totalSearches}</div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">carrying category "{data.organization.category}"</div>
            </SectionCard>

            <SectionCard icon={SearchIcon} title="Top search terms">
              {data.topQueries.length === 0 ? (
                <p className="text-xs text-slate-400">No free-text query terms recorded alongside this category yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {data.topQueries.map((q, i) => (
                    <div key={i} className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5">
                      <span className="truncate text-slate-700">{q.query}</span>
                      <span className="font-bold text-slate-900 shrink-0 ml-2">{q.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>

          <SectionCard icon={TrendingUp} title="Demand trend (by day)">
            {data.byDay.length === 0 ? (
              <p className="text-xs text-slate-400">Not enough recorded days yet to show a trend.</p>
            ) : (
              <div className="flex items-end gap-1 h-24">
                {data.byDay.map((d, i) => {
                  const max = Math.max(...data.byDay.map((x) => x.count), 1);
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1" title={`${d.day}: ${d.count}`}>
                      <div className="w-full rounded-t" style={{ height: `${Math.max((d.count / max) * 100, 4)}%`, backgroundColor: "var(--oic-primary)" }} />
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          <SectionCard icon={MapPin} title="Demand by county">
            {data.byCounty.length === 0 ? (
              <p className="text-xs text-slate-400">No county was recorded alongside this category's searches yet.</p>
            ) : (
              <div className="space-y-1.5">
                {data.byCounty.map((c, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">{c.county}</span>
                    <span className="font-bold text-slate-900">{c.count}</span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
}

function CustomersJourneysTab({ organizationId }: { organizationId: number }) {
  // Aggregate trust/journey telemetry, not second-by-second data -- a short
  // default staleTime just meant an extra refetch on every remount/refocus.
  const { data, isLoading, isError, refetch } = trpc.ops.getOrganisationTrustProfile.useQuery(
    { entityType: "business_profile", entityId: organizationId },
    { staleTime: 60_000 }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-2xl border-red-200 bg-white">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-slate-700 font-medium">Couldn't load journey intelligence right now.</p>
          <p className="text-xs text-slate-400">This is a connection problem, not a sign there's nothing to show.</p>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => refetch()}>
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8"><p className="text-sm text-slate-500">Journey intelligence isn't available right now — this organization couldn't be resolved.</p></CardContent>
      </Card>
    );
  }

  const { experienceAggregates, outcomeDistribution, statisticalReliability } = data;
  const totalExp = Number(experienceAggregates?.totalExperiences ?? 0);
  const completions = Number(experienceAggregates?.completions ?? 0);
  const abandonments = Number(experienceAggregates?.abandonments ?? 0);
  const integrityAlerts = Number(experienceAggregates?.integrityAlerts ?? 0);
  const completionRate = totalExp > 0 ? Math.round((completions / totalExp) * 100) : null;

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8 space-y-2">
          <p className="text-xs text-slate-400 leading-relaxed">
            HAKI observes real journey <strong>outcomes</strong> (completed, abandoned) and citizen-reported satisfaction for this organization. It does not
            yet track every intermediate stage (discovery → understanding → comparison → enquiry) — that would require step-level event capture that
            doesn't exist on the platform yet. What's shown below is real, not a reconstructed funnel.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard
          icon={Route}
          title="Journey Outcomes"
          provenance={totalExp > 0 && <MetricProvenance kind="observed" source="ops_citizen_experiences" sample={`${totalExp} recorded experience(s)`} confidence={statisticalReliability.replace("_", " ")} />}
        >
          {totalExp === 0 ? (
            <p className="text-xs text-slate-400">No journey outcomes have been recorded for this organization yet.</p>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="text-3xl font-black text-slate-900">{completionRate}%</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">completion rate ({completions} of {totalExp})</div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Abandoned</span>
                <span className="font-bold text-slate-700">{abandonments}</span>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard icon={MessageSquare} title="Satisfaction & Effort">
          {totalExp === 0 ? (
            <p className="text-xs text-slate-400">No citizen-reported satisfaction is on file yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Avg satisfaction</span>
                <span className="font-bold text-slate-900">{experienceAggregates?.avgSatisfaction != null ? Number(experienceAggregates.avgSatisfaction).toFixed(0) : "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Avg effort</span>
                <span className="font-bold text-slate-900">{experienceAggregates?.avgEffort != null ? Number(experienceAggregates.avgEffort).toFixed(0) : "—"}</span>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard icon={AlertTriangle} title="Integrity Signals">
          <div className="text-3xl font-black text-slate-900">{integrityAlerts}</div>
          <p className="text-[10px] uppercase tracking-wider text-slate-400">reports of pressure or unofficial payment requests</p>
        </SectionCard>
      </div>

      <SectionCard icon={HelpCircle} title="Outcome Breakdown (90 days)">
        {outcomeDistribution.length === 0 ? (
          <p className="text-xs text-slate-400">No journey outcomes recorded in the last 90 days.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {outcomeDistribution.map((o) => (
              <Badge key={o.outcomeType} variant="outline" className="text-[10px] border-slate-200 text-slate-600 capitalize">
                {o.outcomeType?.replace(/_/g, " ")}: <span className="font-black ml-1">{Number(o.count)}</span>
              </Badge>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export function MarketCustomerIntelligencePanel({ organizationId, organizationSlug }: { organizationId: number; organizationSlug: string }) {
  return (
    <Tabs defaultValue="demand" className="space-y-4">
      <TabsList>
        <TabsTrigger value="demand">Demand</TabsTrigger>
        <TabsTrigger value="customers-journeys">Customers & Journeys</TabsTrigger>
      </TabsList>
      <TabsContent value="demand">
        <DemandTab organizationSlug={organizationSlug} />
      </TabsContent>
      <TabsContent value="customers-journeys">
        <CustomersJourneysTab organizationId={organizationId} />
      </TabsContent>
    </Tabs>
  );
}
