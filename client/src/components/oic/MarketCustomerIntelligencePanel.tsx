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
 *
 * Executive Intelligence Architecture pass (Phase 2, following the Command
 * Center Dossier's own lead): this was the pre-rebuild equal-weight card
 * wall (chosen first because it's the layer with the most genuinely
 * substantive real data -- 327 real search events, 230 real journey
 * outcomes, platform-wide, confirmed live). Each tab now opens on a real
 * headline statement instead of a tile, gives its richest chart a
 * full-width dominant row, and demotes supporting metrics into the same
 * `Metric`-based evidence strip Layer 1 already uses -- one visual system,
 * not two. No query, no data shape, and no honest-empty branch changed;
 * only composition did.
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
  AlertTriangle,
  HelpCircle,
  RefreshCw,
  Activity,
  Gauge,
} from "lucide-react";
import { MetricProvenance } from "./MetricProvenance";
import { OicNotYetConnected } from "./OicNotYetConnected";
import { Metric } from "./Metric";
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

function EvidenceStrip({ children }: { children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-5">
          <Gauge className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--oic-text-muted)]">Evidence</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">{children}</div>
      </CardContent>
    </Card>
  );
}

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

  const noCategory = data.reason === "no_category_on_file";
  const awaitingData = !noCategory && data.dataStatus === "unavailable";
  const hasDemand = !noCategory && !awaitingData;
  const topCounty = hasDemand && data.byCounty.length > 0 ? data.byCounty[0] : null;

  return (
    <div className="space-y-8">
      {/* Hero: a real stated headline, not a tile -- the same "signal first"
          move Layer 1 opens on, carried to the layer with HAKI's richest
          real demand data. */}
      <div className="space-y-1">
        <h1 className="font-display text-[22px] sm:text-[26px] font-bold leading-tight text-[var(--oic-text)]">
          {noCategory
            ? "No category on file yet."
            : awaitingData
              ? `No recorded search demand yet for ${data.organization.category}.`
              : `${data.totalSearches} real search${data.totalSearches === 1 ? "" : "es"} for organizations in ${data.organization.category}, last 90 days.`}
        </h1>
        <p className="text-sm text-[var(--oic-text-muted)]">
          {noCategory
            ? "This organization has no category on file, so demand can't be scoped to it yet."
            : "Genuine directory search demand, not click-through to this specific organization — HAKI does not yet track which organization a searcher ultimately chooses."}
        </p>
      </div>

      {noCategory ? (
        <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
          <CardContent className="p-8 space-y-2">
            <Badge className="bg-[var(--oic-border)] text-[var(--oic-text-muted)] border border-[var(--oic-border)] text-[10px] font-bold uppercase tracking-wider">Not yet connected</Badge>
            <p className="text-sm text-[var(--oic-text-muted)]">Adding a category to this organization's profile is what connects it to real search demand.</p>
          </CardContent>
        </Card>
      ) : awaitingData ? (
        <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
          <CardContent className="p-8 space-y-3">
            <Badge className="bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider">Live — awaiting data</Badge>
            <p className="text-sm text-[var(--oic-text-muted)] leading-relaxed">
              Real search-demand capture is connected for this category. No directory searches carrying
              "{data.organization.category}" have been recorded in the last 90 days yet — this will populate as
              people search HAKI's directory, not on a fixed schedule.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Dominant surface: the richest real visual on this layer gets a
              full-width row of its own, not a quarter of a grid cell. */}
          <SectionCard icon={TrendingUp} title="Demand trend (by day)">
            {data.byDay.length === 0 ? (
              <p className="text-xs text-[var(--oic-text-muted)]">Not enough recorded days yet to show a trend.</p>
            ) : (
              <div className="h-56">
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

          {/* Evidence strip: the same Metric primitive Layer 1 uses, so this
              reads as one system rather than two differently-composed
              layers. Every value here comes straight off the query above --
              no new fetch, just demoted composition. */}
          <EvidenceStrip>
            <Metric
              label="Total searches"
              value={data.totalSearches}
              sub={`carrying "${data.organization.category}"`}
              provenance={<MetricProvenance kind="observed" source="analytics_events (eventType=search)" period="Last 90 days" sample={`${data.totalSearches} search event(s)`} />}
            />
            <Metric
              label="Top search term"
              value={data.topQueries[0]?.query ?? "—"}
              sub={data.topQueries[0] ? `${data.topQueries[0].count} occurrence(s)` : "none recorded"}
            />
            <Metric
              label="Leading county"
              value={topCounty?.county ?? "—"}
              sub={topCounty ? `${topCounty.count} search(es)` : "no county recorded"}
            />
            <Metric label="Counties reached" value={data.byCounty.length} sub="with at least one recorded search" />
          </EvidenceStrip>

          {/* Supporting detail: the full lists behind the evidence strip's
              headline figures. */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            <SectionCard icon={SearchIcon} title="Top search terms">
              {data.topQueries.length === 0 ? (
                <p className="text-xs text-[var(--oic-text-muted)]">No free-text query terms recorded alongside this category yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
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
        </>
      )}

      {/* A distinct real signal from category-level demand above -- how
          people act on THIS organization's own profile, not the category
          at large. Always shown, including when the layer above is honestly
          empty, since its data source is independent. */}
      <SectionCard icon={Activity} title="Organization Engagement (real activity on this profile)">
        <OrganizationEngagementCard organizationSlug={organizationSlug} />
      </SectionCard>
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
    <div className="space-y-8">
      {/* Hero: the real completion rate stated as a sentence, not buried as
          one of three equal-weight cards -- it's the single number on this
          tab an executive would ask for first. */}
      <div className="space-y-1">
        <h1 className="font-display text-[22px] sm:text-[26px] font-bold leading-tight text-[var(--oic-text)]">
          {totalExp === 0
            ? "No journey outcomes recorded yet."
            : `${completionRate}% of real citizen journeys with this organization were completed.`}
        </h1>
        <p className="text-sm text-[var(--oic-text-muted)]">
          HAKI observes real journey <strong className="text-[var(--oic-text)]">outcomes</strong> (completed, abandoned) and citizen-reported
          satisfaction. It does not yet track every intermediate stage (discovery → understanding → comparison → enquiry) — that would require
          step-level event capture that doesn't exist on the platform yet. What's shown below is real, not a reconstructed funnel.
        </p>
      </div>

      {totalExp === 0 ? (
        <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
          <CardContent className="p-8">
            <p className="text-sm text-[var(--oic-text-muted)]">No journey outcomes have been recorded for this organization yet.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <EvidenceStrip>
            <Metric
              label="Completion rate"
              value={`${completionRate}%`}
              sub={`${completions} of ${totalExp} journeys`}
              provenance={<MetricProvenance kind="observed" source="ops_citizen_experiences" sample={`${totalExp} recorded experience(s)`} confidence={statisticalReliability.replace("_", " ")} />}
            />
            <Metric label="Abandoned" value={abandonments} sub="journeys not completed" />
            <Metric label="Avg satisfaction" value={experienceAggregates?.avgSatisfaction != null ? Number(experienceAggregates.avgSatisfaction).toFixed(0) : "—"} sub="citizen-reported" />
            <Metric label="Avg effort" value={experienceAggregates?.avgEffort != null ? Number(experienceAggregates.avgEffort).toFixed(0) : "—"} sub="citizen-reported" />
          </EvidenceStrip>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SectionCard icon={AlertTriangle} title="Integrity Signals">
              <div className="text-3xl font-black text-[var(--oic-text)]">{integrityAlerts}</div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--oic-text-muted)]">reports of pressure or unofficial payment requests</p>
            </SectionCard>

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
        </>
      )}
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
