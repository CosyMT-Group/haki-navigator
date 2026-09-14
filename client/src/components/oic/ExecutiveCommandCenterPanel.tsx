/**
 * OIC — Executive Command Center (Section 1, the CEO's first screen, per the
 * product/UX reference mock).
 *
 * Assembles real signals from Operations & Service Intelligence
 * (ops.getMyOrganizationOperations), Trust telemetry
 * (ops.getOrganisationTrustProfile), and real per-organization activity
 * (ops.getOrganizationEngagementIntelligence -- profile views, service
 * clicks, contact clicks, all genuinely logged from BusinessProfile.tsx)
 * into one operating picture. Deliberately does NOT compute a single
 * blended "score" -- there is no disclosed, defensible methodology for
 * weighing trust vs. operations vs. bottlenecks into one number, and
 * presenting an undisclosed blend would be exactly the fabrication this
 * platform refuses to do (the mock's single 0-100 "pulse" score is
 * illustrative UX, not something HAKI can honestly compute yet).
 * Attention items are framed as what/why-it-matters/potential-action --
 * never a bare number, but also never inventing a "why" beyond what the
 * underlying row actually supports.
 */
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Gauge, ShieldCheck, Package, AlertTriangle, TrendingUp, TrendingDown, Minus, CheckCircle2, RefreshCw, Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import { MetricProvenance } from "./MetricProvenance";
import { OicNotYetConnected } from "./OicNotYetConnected";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

function Metric({ label, value, sub, provenance }: { label: string; value: React.ReactNode; sub?: string; provenance?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5">
        <div className="text-2xl font-black text-[var(--oic-text)]">{value}</div>
        {provenance}
      </div>
      <div className="text-[10px] uppercase tracking-wider text-[var(--oic-text-muted)]">{label}</div>
      {sub && <div className="text-[10px] text-[var(--oic-text-muted)] opacity-80">{sub}</div>}
    </div>
  );
}

// Shaped like the real metric grid + attention card below, not a generic
// spinner -- so the layout doesn't jump once data arrives.
function OverviewSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-7 w-14 rounded bg-[var(--oic-border)]" />
                <div className="h-2.5 w-20 rounded bg-[var(--oic-border)] opacity-60" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-6 space-y-3">
          <div className="h-4 w-40 rounded bg-[var(--oic-border)]" />
          <div className="h-3 w-full max-w-md rounded bg-[var(--oic-border)] opacity-60" />
        </CardContent>
      </Card>
    </div>
  );
}

const org_query_options = { staleTime: 60_000 };

export function ExecutiveCommandCenterPanel({ organizationId, organizationSlug }: { organizationId: number; organizationSlug: string }) {
  const ops = trpc.ops.getMyOrganizationOperations.useQuery({ organizationSlug }, org_query_options);
  const trust = trpc.ops.getOrganisationTrustProfile.useQuery({ entityType: "business_profile", entityId: organizationId }, org_query_options);
  const engagement = trpc.ops.getOrganizationEngagementIntelligence.useQuery({ organizationSlug }, org_query_options);

  if (ops.isLoading || trust.isLoading) {
    return <OverviewSkeleton />;
  }

  if (ops.isError || trust.isError) {
    return (
      <Card className="rounded-2xl border-red-500/30 bg-[var(--oic-card)]">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-[var(--oic-text)] font-medium">Couldn't load the overview right now.</p>
          <p className="text-xs text-[var(--oic-text-muted)]">This is a connection problem, not a sign there's nothing to show.</p>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { ops.refetch(); trust.refetch(); }}>
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!ops.data || !trust.data) {
    return (
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-8">
          <p className="text-sm text-[var(--oic-text-muted)]">Overview isn't available right now — this organization couldn't be resolved.</p>
        </CardContent>
      </Card>
    );
  }

  const { offeringLandscape, geographicOperations, operationalStatus, bottlenecks, insights } = ops.data;
  const { qualityScore, trend, recentSignals, statisticalReliability } = trust.data;
  const engagementObserved = engagement.data?.dataStatus === "observed";

  // Real, evidence-derived signal feed -- what changed, why it matters,
  // what to consider. Each item traces to an actual row; the "why it
  // matters" is a direct, mechanical restatement of that row, never an
  // invented interpretation.
  type Signal = { what: string; why: string; action: string; tone: "critical" | "warning" };
  const signals: Signal[] = [];
  if (bottlenecks.total > 0) {
    signals.push({
      what: `${bottlenecks.total} open operational bottleneck(s)`,
      why: "These are recorded signals at warning severity or higher, on file right now.",
      action: "Review them on Operations & Service Intelligence.",
      tone: "warning",
    });
  }
  const unreviewedSignals = recentSignals.filter((s) => s.reviewStatus === "pending" || !s.reviewStatus).length;
  if (unreviewedSignals > 0) {
    signals.push({
      what: `${unreviewedSignals} unreviewed trust signal(s) in the last 30 days`,
      why: "Signals awaiting review may indicate a real, unresolved issue.",
      action: "Review them on Risk, Trust & Organizational Health.",
      tone: "warning",
    });
  }
  if (trend.direction === "declining") {
    signals.push({
      what: "Service completion rate is declining vs. the prior period",
      why: "Measured directly from recorded service-performance periods.",
      action: "Investigate on Operations & Service Intelligence.",
      tone: "critical",
    });
  }
  if (operationalStatus.dataStatus === "observed" && operationalStatus.status?.operationalStatus && !["open", "operational"].includes(operationalStatus.status.operationalStatus)) {
    signals.push({
      what: `Operational status is currently "${operationalStatus.status.operationalStatus}"`,
      why: "This is the organization's own last-recorded status.",
      action: "Confirm this is still accurate.",
      tone: "critical",
    });
  }

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <Metric
              label="Trust score"
              value={qualityScore != null ? Number(qualityScore.score).toFixed(0) : "—"}
              sub={qualityScore == null ? "Not yet scored" : "out of 100"}
              provenance={qualityScore != null && <MetricProvenance kind="calculated" source="ops_quality_scores" confidence={statisticalReliability.replace("_", " ")} />}
            />
            <Metric label="Services & products" value={offeringLandscape.total} sub={`${geographicOperations.total} location(s) on file`} provenance={<MetricProvenance kind="organization_provided" source="This organization's own published catalogue" />} />
            <Metric label="Open bottlenecks" value={bottlenecks.total} sub={bottlenecks.total > 0 ? "needs attention" : "none recorded"} provenance={<MetricProvenance kind="observed" source="ops_signals" period="Warning severity or higher" />} />
            <Metric
              label="Performance trend"
              value={
                <span className="inline-flex items-center gap-1 text-xl">
                  {trend.direction === "improving" && <TrendingUp className="w-5 h-5 text-emerald-500" />}
                  {trend.direction === "declining" && <TrendingDown className="w-5 h-5 text-red-500" />}
                  {(trend.direction === "stable" || trend.direction === "insufficient_data") && <Minus className="w-5 h-5 text-[var(--oic-text-muted)]" />}
                  <span className="capitalize">{trend.direction.replace("_", " ")}</span>
                </span>
              }
              provenance={<MetricProvenance kind="derived" source="ops_service_performance, last 2 recorded periods" />}
            />
          </div>
          <p className="text-[10px] text-[var(--oic-text-muted)] opacity-80 pt-4 border-t border-[var(--oic-border)] mt-4">
            Shown separately, not combined into one score — HAKI does not have a disclosed, defensible way to weigh trust against operations against bottlenecks into a single number yet.
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-[var(--oic-text)]">Real Activity (last 90 days)</h2>
          </div>
          {!engagementObserved ? (
            <OicNotYetConnected
              status="reconnect-planned"
              note="No profile views, service clicks, or contact clicks have been recorded for this organization yet. This panel will populate as real visitors interact with the public business profile — nothing here is simulated."
            />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-6">
                <Metric
                  label="Profile views"
                  value={engagement.data!.totals.businessViewed}
                  provenance={<MetricProvenance kind="observed" source="analytics_events" period="Last 90 days" />}
                />
                <Metric
                  label="Service clicks"
                  value={engagement.data!.totals.serviceClicked}
                  provenance={<MetricProvenance kind="observed" source="analytics_events" period="Last 90 days" />}
                />
                <Metric
                  label="Contact clicks"
                  value={engagement.data!.totals.contactClicked}
                  provenance={<MetricProvenance kind="observed" source="analytics_events" period="Last 90 days" />}
                />
              </div>
              {engagement.data!.byDay.length > 0 && (
                <div className="h-40 -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={engagement.data!.byDay} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="oicEngagementFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--oic-primary)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--oic-primary)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--oic-border)" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} width={24} />
                      <Tooltip contentStyle={{ background: "var(--oic-card)", border: "1px solid var(--oic-border)", borderRadius: 8, fontSize: 11, color: "var(--oic-text)" }} />
                      <Area type="monotone" dataKey="total" name="Activity" stroke="var(--oic-primary)" strokeWidth={2} fill="url(#oicEngagementFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-[var(--oic-text)]">What Needs Attention</h2>
          </div>
          {signals.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-[var(--oic-text-muted)]">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Nothing flagged right now — no open bottlenecks, no unreviewed signals, and performance isn't declining.
            </div>
          ) : (
            <div className="space-y-3">
              {signals.map((s, i) => (
                <div key={i} className="flex gap-3">
                  <span className={cn("mt-1.5 h-1.5 w-1.5 rounded-full shrink-0", s.tone === "critical" ? "bg-red-500" : "bg-amber-500")} />
                  <div>
                    <p className="text-sm font-bold text-[var(--oic-text)]">{s.what}</p>
                    <p className="text-xs text-[var(--oic-text-muted)]">{s.why}</p>
                    <p className="text-xs font-semibold mt-0.5" style={{ color: "var(--oic-primary)" }}>{s.action}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {insights.length > 0 && (
        <Card className="rounded-2xl border" style={{ borderColor: "var(--oic-primary)", backgroundColor: "color-mix(in srgb, var(--oic-primary) 12%, var(--oic-card))" }}>
          <CardContent className="p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
              <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--oic-primary)" }}>Operating Picture</h2>
            </div>
            <ul className="space-y-1.5">
              {insights.map((insight, i) => (
                <li key={i} className="text-sm text-[var(--oic-text)] leading-relaxed flex gap-2">
                  <span style={{ color: "var(--oic-primary)" }}>•</span>
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href={`/business/intelligence/operations-service-intelligence?org=${encodeURIComponent(organizationSlug)}`}
          className="flex items-center gap-3 rounded-2xl border border-[var(--oic-border)] bg-[var(--oic-card)] p-4 transition-colors hover:border-[var(--oic-primary)]"
        >
          <Package className="h-4 w-4 text-[var(--oic-text-muted)] shrink-0" />
          <p className="text-xs text-[var(--oic-text-muted)]">Full service, location, and performance detail is on <span className="font-bold text-[var(--oic-text)]">Operations & Service Intelligence</span>.</p>
        </Link>
        <Link
          href={`/business/intelligence/market-customer-intelligence?org=${encodeURIComponent(organizationSlug)}`}
          className="flex items-center gap-3 rounded-2xl border border-[var(--oic-border)] bg-[var(--oic-card)] p-4 transition-colors hover:border-[var(--oic-primary)]"
        >
          <ShieldCheck className="h-4 w-4 text-[var(--oic-text-muted)] shrink-0" />
          <p className="text-xs text-[var(--oic-text-muted)]">Demand, customers, and journey detail is on <span className="font-bold text-[var(--oic-text)]">Market & Customer Intelligence</span>.</p>
        </Link>
      </div>
    </div>
  );
}
