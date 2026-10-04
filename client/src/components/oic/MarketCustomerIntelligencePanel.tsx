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
 *
 * Also surfaces real per-organization engagement (ops.
 * getOrganizationEngagementIntelligence) -- genuine profile views, service
 * clicks, and contact clicks logged from BusinessProfile.tsx -- clearly
 * separated from category-level demand above, since the two answer
 * different questions ("how many people search for this category" vs.
 * "how many people acted on this specific organization's profile").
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
  Activity,
} from "lucide-react";
import { MetricProvenance } from "./MetricProvenance";
import { OicNotYetConnected } from "./OicNotYetConnected";
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

function SectionCard({ icon: Icon, title, children, provenance }: { icon: React.ElementType; title: string; children: React.ReactNode; provenance?: React.ReactNode }) {
  return (
    <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "var(--oic-primary-fg)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-[var(--oic-text)]">{title}</h2>
          </div>
          {provenance}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function OrganizationEngagementCard({ organizationSlug }: { organizationSlug: string }) {
  const { data, isLoading } = trpc.ops.getOrganizationEngagementIntelligence.useQuery({ organizationSlug }, { staleTime: 60_000 });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="w-5 h-5 animate-spin text-[var(--oic-text-muted)]" />
      </div>
    );
  }

  if (!data || data.dataStatus !== "observed") {
    return (
      <OicNotYetConnected
        status="reconnect-planned"
        note="No profile views, service clicks, or contact clicks have been recorded for this specific organization yet. This is real, org-specific activity — distinct from the category-level search demand above — and will populate as visitors use the public business profile."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SectionCard icon={Activity} title="Profile views" provenance={<MetricProvenance kind="observed" source="analytics_events (eventType=business_viewed)" period="Last 90 days" />}>
          <div className="text-3xl font-black text-[var(--oic-text)]">{data.totals.businessViewed}</div>
        </SectionCard>
        <SectionCard icon={Activity} title="Service clicks" provenance={<MetricProvenance kind="observed" source="analytics_events (eventType=service_clicked)" period="Last 90 days" />}>
          <div className="text-3xl font-black text-[var(--oic-text)]">{data.totals.serviceClicked}</div>
        </SectionCard>
        <SectionCard icon={Activity} title="Contact clicks" provenance={<MetricProvenance kind="observed" source="analytics_events (eventType=contact_clicked)" period="Last 90 days" />}>
          <div className="text-3xl font-black text-[var(--oic-text)]">{data.totals.contactClicked}</div>
        </SectionCard>
      </div>
      {data.byDay.length > 0 && (
        <SectionCard icon={TrendingUp} title="Engagement trend (by day)">
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.byDay} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="oicMarketEngagementFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--oic-primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--oic-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--oic-border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} width={24} />
                <Tooltip contentStyle={{ background: "var(--oic-card)", border: "1px solid var(--oic-border)", borderRadius: 8, fontSize: 11, color: "var(--oic-text)" }} />
                <Area type="monotone" dataKey="total" name="Activity" stroke="var(--oic-primary)" strokeWidth={2} fill="url(#oicMarketEngagementFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      )}
    </div>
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
        <Loader2 className="w-5 h-5 animate-spin text-[var(--oic-text-muted)]" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-2xl border-red-500/30 bg-[var(--oic-card)]">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-[var(--oic-text)] font-medium">Couldn't load demand intelligence right now.</p>
          <p className="text-xs text-[var(--oic-text-muted)]">This is a connection problem, not a sign there's nothing to show.</p>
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
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-8"><p className="text-sm text-[var(--oic-text-muted)]">Demand intelligence isn't available right now — this organization couldn't be resolved.</p></CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <SectionCard icon={Activity} title="Organization Engagement (real activity on this profile)">
        <OrganizationEngagementCard organizationSlug={organizationSlug} />
      </SectionCard>

      {data.reason === "no_category_on_file" ? (
        <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
          <CardContent className="p-8 space-y-2">
            <Badge className="bg-[var(--oic-border)] text-[var(--oic-text-muted)] border border-[var(--oic-border)] text-[10px] font-bold uppercase tracking-wider">Not yet connected</Badge>
            <p className="text-sm text-[var(--oic-text-muted)]">This organization has no category on file yet, so demand cannot be scoped to it.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="rounded-2xl border" style={{ borderColor: "var(--oic-primary-fg)", backgroundColor: "color-mix(in srgb, var(--oic-primary) 10%, var(--oic-card))" }}>
            <CardContent className="p-6 space-y-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" style={{ color: "var(--oic-primary-fg)" }} />
                <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--oic-primary-fg)" }}>Category Search Demand (90 days)</h2>
              </div>
              <p className="text-sm text-[var(--oic-text)] leading-relaxed">
                HAKI now records every real directory search that carries a category, industry, county, or free-text query. This is genuine
                search demand for organizations in <span className="font-bold">{data.organization.category}</span>, not click-through to this
                specific organization — HAKI does not yet track which organization a searcher ultimately chooses.
              </p>
            </CardContent>
          </Card>

          {data.dataStatus === "unavailable" ? (
            <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
              <CardContent className="p-8 space-y-3">
                <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider">Live — awaiting data</Badge>
                <p className="text-sm text-[var(--oic-text-muted)] leading-relaxed">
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
                  <div className="text-3xl font-black text-[var(--oic-text)]">{data.totalSearches}</div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--oic-text-muted)]">carrying category "{data.organization.category}"</div>
                </SectionCard>

                <SectionCard icon={SearchIcon} title="Top search terms">
                  {data.topQueries.length === 0 ? (
                    <p className="text-xs text-[var(--oic-text-muted)]">No free-text query terms recorded alongside this category yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {data.topQueries.map((q, i) => (
                        <div key={i} className="flex items-center justify-between text-xs border-b border-[var(--oic-border)] pb-1.5">
                          <span className="truncate text-[var(--oic-text)]">{q.query}</span>
                          <span className="font-bold text-[var(--oic-text)] shrink-0 ml-2">{q.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionCard>
              </div>

              <SectionCard icon={TrendingUp} title="Demand trend (by day)">
                {data.byDay.length === 0 ? (
                  <p className="text-xs text-[var(--oic-text-muted)]">Not enough recorded days yet to show a trend.</p>
                ) : (
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.byDay} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="oicDemandTrendFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--oic-primary)" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="var(--oic-primary)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--oic-border)" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} width={24} />
                        <Tooltip contentStyle={{ background: "var(--oic-card)", border: "1px solid var(--oic-border)", borderRadius: 8, fontSize: 11, color: "var(--oic-text)" }} />
                        <Area type="monotone" dataKey="count" name="Searches" stroke="var(--oic-primary)" strokeWidth={2} fill="url(#oicDemandTrendFill)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </SectionCard>

              <SectionCard icon={MapPin} title="Demand by county">
                {data.byCounty.length === 0 ? (
                  <p className="text-xs text-[var(--oic-text-muted)]">No county was recorded alongside this category's searches yet.</p>
                ) : (
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.byCounty} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--oic-border)" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="county" width={90} tick={{ fontSize: 11, fill: "var(--oic-text)" }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ background: "var(--oic-card)", border: "1px solid var(--oic-border)", borderRadius: 8, fontSize: 11, color: "var(--oic-text)" }} />
                        <Bar dataKey="count" fill="var(--oic-primary)" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </SectionCard>
            </>
          )}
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
        <Loader2 className="w-5 h-5 animate-spin text-[var(--oic-text-muted)]" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-2xl border-red-500/30 bg-[var(--oic-card)]">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-[var(--oic-text)] font-medium">Couldn't load journey intelligence right now.</p>
          <p className="text-xs text-[var(--oic-text-muted)]">This is a connection problem, not a sign there's nothing to show.</p>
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
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-8"><p className="text-sm text-[var(--oic-text-muted)]">Journey intelligence isn't available right now — this organization couldn't be resolved.</p></CardContent>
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
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-8 space-y-2">
          <p className="text-xs text-[var(--oic-text-muted)] leading-relaxed">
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
            <p className="text-xs text-[var(--oic-text-muted)]">No journey outcomes have been recorded for this organization yet.</p>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="text-3xl font-black text-[var(--oic-text)]">{completionRate}%</div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--oic-text-muted)]">completion rate ({completions} of {totalExp})</div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--oic-text-muted)]">Abandoned</span>
                <span className="font-bold text-[var(--oic-text)]">{abandonments}</span>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard icon={MessageSquare} title="Satisfaction & Effort">
          {totalExp === 0 ? (
            <p className="text-xs text-[var(--oic-text-muted)]">No citizen-reported satisfaction is on file yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--oic-text-muted)]">Avg satisfaction</span>
                <span className="font-bold text-[var(--oic-text)]">{experienceAggregates?.avgSatisfaction != null ? Number(experienceAggregates.avgSatisfaction).toFixed(0) : "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--oic-text-muted)]">Avg effort</span>
                <span className="font-bold text-[var(--oic-text)]">{experienceAggregates?.avgEffort != null ? Number(experienceAggregates.avgEffort).toFixed(0) : "—"}</span>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard icon={AlertTriangle} title="Integrity Signals">
          <div className="text-3xl font-black text-[var(--oic-text)]">{integrityAlerts}</div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--oic-text-muted)]">reports of pressure or unofficial payment requests</p>
        </SectionCard>
      </div>

      <SectionCard icon={HelpCircle} title="Outcome Breakdown (90 days)">
        {outcomeDistribution.length === 0 ? (
          <p className="text-xs text-[var(--oic-text-muted)]">No journey outcomes recorded in the last 90 days.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {outcomeDistribution.map((o) => (
              <Badge key={o.outcomeType} variant="outline" className="text-[10px] border-[var(--oic-border)] text-[var(--oic-text-muted)] capitalize">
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
