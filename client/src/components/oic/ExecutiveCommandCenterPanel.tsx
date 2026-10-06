/**
 * OIC — Executive Command Center (Section 1, the CEO's first screen, per the
 * product/UX reference mock).
 *
 * "The Dossier" redesign, round two: the ranked attention feed from the
 * first Command Center rebuild stays -- that finding (lead with "what needs
 * a decision," not a flat metric grid) was correct and unchanged here. What
 * changed is everything about HOW it's composed: a dark, boxed, conventional
 * analytics-dashboard shell replaced with a light, editorial briefing-book
 * layout -- a serif masthead, a hairline-divided evidence rail instead of a
 * card full of metric tiles, and quiet text-link cross-references instead of
 * bordered nav boxes. Every number and every signal below is the exact same
 * real evidence the panel always computed (see the Signal-building logic,
 * byte-for-byte unchanged from the prior version) -- this pass only changed
 * presentation, never what's shown or why.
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
 * illustrative UX, not something HAKI can honestly compute yet). The
 * headline above the feed is a real, traceable count of real flagged
 * items -- never a synthesized score standing in for one.
 */
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { AttentionCard, type AttentionTone } from "./AttentionCard";
import { Metric } from "./Metric";
import { ShieldCheck, Package, AlertTriangle, TrendingUp, TrendingDown, Minus, CheckCircle2, RefreshCw, Activity } from "lucide-react";
import { MetricProvenance } from "./MetricProvenance";
import { OicNotYetConnected } from "./OicNotYetConnected";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

// A section rule: small-caps label over a hairline, the document-margin
// heading every section below uses instead of a repeated card header.
function SectionRule({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 pb-3 border-b border-[var(--oic-border)]">
      <Icon className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
      <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--oic-text-muted)]">{children}</h2>
    </div>
  );
}

// Shaped like the real feed + evidence rail below, not a generic spinner --
// so the layout doesn't jump once data arrives.
function OverviewSkeleton() {
  return (
    <div className="space-y-10 animate-pulse">
      <div className="space-y-3">
        <div className="h-8 w-80 rounded bg-[var(--oic-border)]" />
        <div className="h-3.5 w-full max-w-lg rounded bg-[var(--oic-border)] opacity-60" />
      </div>
      {[1, 2].map((i) => (
        <div key={i} className="h-20 rounded-xl bg-[var(--oic-border)] opacity-40" />
      ))}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-7 w-14 rounded bg-[var(--oic-border)]" />
            <div className="h-2.5 w-20 rounded bg-[var(--oic-border)] opacity-60" />
          </div>
        ))}
      </div>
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
      <div className="rounded-xl border border-red-200 bg-red-50/40 p-8 text-center space-y-3">
        <AlertTriangle className="w-6 h-6 text-red-700 mx-auto" />
        <p className="text-sm text-[var(--oic-text)] font-medium">Couldn't load the overview right now.</p>
        <p className="text-xs text-[var(--oic-text-muted)]">This is a connection problem, not a sign there's nothing to show.</p>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { ops.refetch(); trust.refetch(); }}>
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      </div>
    );
  }

  if (!ops.data || !trust.data) {
    return (
      <div className="rounded-xl border border-[var(--oic-border)] p-8">
        <p className="text-sm text-[var(--oic-text-muted)]">Overview isn't available right now — this organization couldn't be resolved.</p>
      </div>
    );
  }

  const { offeringLandscape, geographicOperations, operationalStatus, bottlenecks, insights } = ops.data;
  const { qualityScore, trend, recentSignals, statisticalReliability } = trust.data;
  const engagementObserved = engagement.data?.dataStatus === "observed";
  const qs = `?org=${encodeURIComponent(organizationSlug)}`;

  // Real, evidence-derived signal feed -- what changed, why it matters,
  // what to consider. Each item traces to an actual row; the "why it
  // matters" is a direct, mechanical restatement of that row, never an
  // invented interpretation. `focus` carries the item into its owning
  // layer, pre-scoped (see useOicFocus.ts) -- this is the feed's door, not
  // a dead-end tile.
  type Signal = { eyebrow: string; what: string; why: string; tone: AttentionTone; icon: React.ElementType; href: string; cta: string };
  const signals: Signal[] = [];
  if (bottlenecks.total > 0) {
    signals.push({
      eyebrow: "Operations",
      what: `${bottlenecks.total} open operational bottleneck${bottlenecks.total > 1 ? "s" : ""}`,
      why: "Recorded signals at warning severity or higher, on file right now.",
      tone: "warning",
      icon: AlertTriangle,
      href: `/business/intelligence/operations-service-intelligence${qs}&focus=bottlenecks`,
      cta: "Review the bottlenecks",
    });
  }
  const unreviewedSignals = recentSignals.filter((s) => s.reviewStatus === "pending" || !s.reviewStatus).length;
  if (unreviewedSignals > 0) {
    signals.push({
      eyebrow: "Risk & Trust",
      what: `${unreviewedSignals} unreviewed trust signal${unreviewedSignals > 1 ? "s" : ""} in the last 30 days`,
      why: "Signals awaiting review may indicate a real, unresolved issue.",
      tone: "warning",
      icon: ShieldCheck,
      href: `/business/intelligence/risk-trust-organizational-health${qs}&focus=trust-signals`,
      cta: "Review the signals",
    });
  }
  if (trend.direction === "declining") {
    signals.push({
      eyebrow: "Performance",
      what: "Service completion rate is declining vs. the prior period",
      why: "Measured directly from recorded service-performance periods.",
      tone: "critical",
      icon: TrendingDown,
      href: `/business/intelligence/operations-service-intelligence${qs}&focus=performance`,
      cta: "Investigate the trend",
    });
  }
  if (operationalStatus.dataStatus === "observed" && operationalStatus.status?.operationalStatus && !["open", "operational"].includes(operationalStatus.status.operationalStatus)) {
    signals.push({
      eyebrow: "Status",
      what: `Operational status is currently "${operationalStatus.status.operationalStatus}"`,
      why: "This is the organization's own last-recorded status.",
      tone: "critical",
      icon: Activity,
      href: `/business/intelligence/operations-service-intelligence${qs}&focus=status`,
      cta: "Confirm this is still accurate",
    });
  }
  // Rank critical above warning -- the feed's whole point is "what's most
  // likely to need a decision from you first," not insertion order.
  signals.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "critical" ? -1 : 1));

  return (
    <div className="space-y-12">
      {/* Masthead: a real, traceable count -- never a synthesized score
          standing in for one (see this file's header comment and the
          dossier's Layer-1 boundary note). */}
      <div className="space-y-2.5 max-w-2xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--oic-text-muted)]">Executive Command Center</p>
        <h1 className="font-display text-[32px] sm:text-[38px] font-bold leading-[1.1] tracking-tight text-[var(--oic-text)] text-balance">
          {signals.length === 0
            ? "Nothing needs you right now."
            : `${signals.length} item${signals.length > 1 ? "s" : ""} need${signals.length === 1 ? "s" : ""} your attention.`}
        </h1>
        <p className="text-[13.5px] text-[var(--oic-text-muted)] leading-relaxed">
          Ranked by what's most likely to need a decision from you — not a blended score. HAKI has no disclosed, defensible way to weigh
          trust against operations against demand into one number, so it doesn't pretend to.
        </p>
      </div>

      {signals.length === 0 ? (
        <AttentionCard
          tone="positive"
          icon={CheckCircle2}
          eyebrow="All clear"
          what="No open bottlenecks, no unreviewed signals, and performance isn't declining."
          why="This reflects every real signal HAKI currently tracks for this organization — it will update the moment something real changes."
        />
      ) : (
        <div className="space-y-1">
          {signals.map((s, i) => (
            <AttentionCard key={i} tone={s.tone} icon={s.icon} eyebrow={s.eyebrow} what={s.what} why={s.why} action={{ label: s.cta, href: s.href }} />
          ))}
        </div>
      )}

      {/* Evidence rail: the same core metrics the old layout led with,
          demoted to supporting context beneath the feed -- still the first
          thing an executive would want to verify a flagged item against,
          just no longer competing with it for attention. A hairline-divided
          row, not a boxed metric grid -- reads as a document's own stats
          margin, not another dashboard widget. */}
      <div className="space-y-5">
        <SectionRule icon={Activity}>Evidence</SectionRule>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8 md:divide-x divide-[var(--oic-border)]">
          <div className="md:pr-6">
            <Metric
              label="Trust score"
              value={qualityScore != null ? Number(qualityScore.score).toFixed(0) : "—"}
              sub={qualityScore == null ? "Not yet scored" : "out of 100"}
              provenance={qualityScore != null && <MetricProvenance kind="calculated" source="ops_quality_scores" confidence={statisticalReliability.replace("_", " ")} />}
            />
          </div>
          <div className="md:px-6">
            <Metric label="Services & products" value={offeringLandscape.total} sub={`${geographicOperations.total} location(s) on file`} provenance={<MetricProvenance kind="organization_provided" source="This organization's own published catalogue" />} />
          </div>
          <div className="md:px-6">
            <Metric label="Open bottlenecks" value={bottlenecks.total} sub={bottlenecks.total > 0 ? "needs attention" : "none recorded"} provenance={<MetricProvenance kind="observed" source="ops_signals" period="Warning severity or higher" />} />
          </div>
          <div className="md:pl-6">
            <Metric
              label="Performance trend"
              value={
                <span className="inline-flex items-center gap-1 text-base">
                  {trend.direction === "improving" && <TrendingUp className="w-4 h-4 text-emerald-700" />}
                  {trend.direction === "declining" && <TrendingDown className="w-4 h-4 text-red-700" />}
                  {(trend.direction === "stable" || trend.direction === "insufficient_data") && <Minus className="w-4 h-4 text-[var(--oic-text-muted)]" />}
                  <span className="capitalize">{trend.direction.replace("_", " ")}</span>
                </span>
              }
              provenance={<MetricProvenance kind="derived" source="ops_service_performance, last 2 recorded periods" />}
            />
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <SectionRule icon={TrendingUp}>Real activity, last 90 days</SectionRule>
        {!engagementObserved ? (
          <OicNotYetConnected
            status="reconnect-planned"
            note="No profile views, service clicks, or contact clicks have been recorded for this organization yet. This panel will populate as real visitors interact with the public business profile — nothing here is simulated."
          />
        ) : (
          <div className="space-y-5">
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
              <div className="h-36 -ml-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={engagement.data!.byDay} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="oicEngagementFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--oic-primary-fg)" stopOpacity={0.18} />
                        <stop offset="100%" stopColor="var(--oic-primary-fg)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--oic-border)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} width={24} />
                    <Tooltip contentStyle={{ background: "var(--oic-card)", border: "1px solid var(--oic-border)", borderRadius: 8, fontSize: 11, color: "var(--oic-text)" }} />
                    <Area type="monotone" dataKey="total" name="Activity" stroke="var(--oic-primary-fg)" strokeWidth={1.75} fill="url(#oicEngagementFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}
      </div>

      {insights.length > 0 && (
        <div className="space-y-3 border-l-2 pl-5" style={{ borderColor: "var(--oic-primary-fg)" }}>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--oic-primary-fg)" }}>Operating picture</h2>
          <ul className="space-y-2">
            {insights.map((insight, i) => (
              <li key={i} className="text-[14px] text-[var(--oic-text)] leading-relaxed">{insight}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-x-8 gap-y-3 pt-2 border-t border-[var(--oic-border)] text-[13px]">
        <Link href={`/business/intelligence/operations-service-intelligence${qs}`} className="group inline-flex items-center gap-2 pt-5 text-[var(--oic-text-muted)] hover:text-[var(--oic-text)] transition-colors">
          <Package className="h-3.5 w-3.5 shrink-0" />
          Full service &amp; performance detail <span className="font-semibold underline decoration-[var(--oic-border)] underline-offset-4 group-hover:decoration-current">Operations &amp; Service Intelligence</span>
        </Link>
        <Link href={`/business/intelligence/market-customer-intelligence${qs}`} className="group inline-flex items-center gap-2 pt-5 text-[var(--oic-text-muted)] hover:text-[var(--oic-text)] transition-colors">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          Demand &amp; journey detail <span className="font-semibold underline decoration-[var(--oic-border)] underline-offset-4 group-hover:decoration-current">Market &amp; Customer Intelligence</span>
        </Link>
      </div>
    </div>
  );
}
