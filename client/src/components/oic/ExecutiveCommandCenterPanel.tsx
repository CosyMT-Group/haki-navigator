/**
 * OIC — Command Center (Section 1, the CEO's first screen).
 *
 * Executive Briefing rebuild (OIC master-task spec, studied against
 * media/eic.png): recomposed from a dense signal-tile grid into an actual
 * executive briefing -- a narrative Executive Summary synthesizing the same
 * real signals this screen already computed, an Executive Actions card, a
 * 6-dimension Intelligence Landscape strip, an Evidence & Trust / Activity /
 * Emerging Signals row, and a Trust Fabric bar. This still refuses to
 * compute a single blended 0-100 "pulse" score -- there is no disclosed,
 * defensible methodology for weighing trust vs. operations vs. demand into
 * one number, and presenting an undisclosed blend would be exactly the
 * fabrication this platform refuses to do (TrustPulseCard below shows the
 * one genuinely real, independently-computed score the backend has, or an
 * honest "not yet scored" state -- never a synthesized stand-in).
 *
 * Every panel reads from the same four queries the prior version used
 * (ops.getMyOrganizationOperations, ops.getOrganisationTrustProfile,
 * ops.getOrganizationEngagementIntelligence, oic.listDecisions), plus one
 * more real, already-built capability that existed but was never called
 * from this screen: ops.getOrganizationDemandIntelligence (category-level
 * search demand). No new backend procedure was written for this rebuild.
 *
 * Several things the reference image shows have NO real backend support
 * today and are deliberately not reproduced: a smooth daily trust/
 * performance line (no snapshot table is populated for either -- see
 * ops.ts's own comment on ops_analytics_snapshots), "evidence coverage %" /
 * "verified sources" / "conclusions supported" / "uncertainty margin" /
 * "data integrity" / "source reliability" / "bias detection" /
 * "verification rate" (none of these literal concepts are computed
 * anywhere -- the real substitute used throughout is
 * statisticalReliability, the actual 5-tier sample-size bucket this backend
 * computes), a per-org "opportunity count" (GrowthCompetitionOpportunityPanel
 * has real peer-org lists but no opportunity-detection concept, and
 * explicitly refuses to call peers "competitors" -- this screen follows
 * that same restraint), a "critical decisions" subdivision (oic_decisions
 * has no priority column), and the reference's boardroom photograph
 * (decorative stock imagery, not data -- omitted rather than downloaded
 * without it being asked for).
 */
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { TONE_INK, type AttentionTone } from "./AttentionCard";
import { Metric } from "./Metric";
import { MetricProvenance } from "./MetricProvenance";
import { OicNotYetConnected } from "./OicNotYetConnected";
import { OIC_SCREENS, useOic } from "@/pages/oic/OicShell";
import { riskTierFromSignals } from "./RiskTrustOrganizationalHealthPanel";
import {
  SectionRule, Panel, PANEL_TINT, EvidenceTile, OicMasthead,
  Sparkline, ReliabilityRing, LandscapeCard, ExecutiveActionsCard, ActionRow,
} from "./OicPanel";
import { generateExecutiveNarrative } from "./oicNarrative";
import {
  ShieldCheck, AlertTriangle, TrendingUp, TrendingDown, Minus, RefreshCw, Activity,
  ArrowRight, LayoutGrid, Eye, Search, ShieldAlert, Compass, ClipboardList,
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

// A fixed, cycling color per layer-link tile -- purely a visual aid (each
// of the six tiles reads as distinct at a glance) with no meaning beyond
// position.
const LAYER_SWATCHES = [
  { bg: "bg-blue-50", text: "text-blue-600" },
  { bg: "bg-violet-50", text: "text-violet-600" },
  { bg: "bg-amber-50", text: "text-amber-600" },
  { bg: "bg-rose-50", text: "text-rose-600" },
  { bg: "bg-emerald-50", text: "text-emerald-600" },
  { bg: "bg-cyan-50", text: "text-cyan-600" },
];

const LANDSCAPE_TINTS = {
  demand: { bg: "bg-blue-50", text: "text-blue-600" },
  performance: { bg: "bg-indigo-50", text: "text-indigo-600" },
  signals: { bg: "bg-violet-50", text: "text-violet-600" },
  risk: { bg: "bg-rose-50", text: "text-rose-600" },
  opportunity: { bg: "bg-amber-50", text: "text-amber-600" },
  decisions: { bg: "bg-cyan-50", text: "text-cyan-600" },
};

function formatRelative(iso: string | Date): string {
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

// A real trend, only when there's actually enough daily data to say one --
// compares the sum of the first half of recorded days against the second
// half. Returns null (not a guess) under 4 real days on file.
function computeTrendUp(points: Array<{ x: string | number; y: number }>): boolean | null {
  if (points.length < 4) return null;
  const mid = Math.floor(points.length / 2);
  const firstHalf = points.slice(0, mid).reduce((s, p) => s + p.y, 0);
  const secondHalf = points.slice(mid).reduce((s, p) => s + p.y, 0);
  if (firstHalf === 0 && secondHalf === 0) return null;
  return secondHalf > firstHalf;
}

// A real, derived alert -- bottleneck count, unreviewed trust signals,
// declining trend, or an abnormal operational status. This is the exact
// same derivation the prior version used for its signal-tile grid; now it
// feeds both the Executive Summary narrative's inputs AND the Executive
// Actions card's rows, instead of a third, separate tile grid repeating
// the same four conditions a third time.
type DerivedAlert = { what: string; why: string; tone: AttentionTone; icon: React.ElementType; href: string };

// The one real, independently-computed composite score this platform has
// (ops_quality_scores) -- rendered as the hero ring. Falls through to the
// provisional citizen-rating signal, then to an honest "not yet scored"
// state -- never fabricates a number to fill the ring. Unchanged from the
// prior version; this card was already correct.
function TrustPulseCard({ trust }: { trust: any }) {
  const { qualityScore, sectorBenchmark, provisionalQualitySignal, statisticalReliability } = trust;

  if (qualityScore != null) {
    const score = Number(qualityScore.score);
    const pct = Math.max(0, Math.min(100, score));
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - pct / 100);
    const sectorDelta = sectorBenchmark ? Number((score - Number(sectorBenchmark.sectorAvgScore)).toFixed(1)) : null;
    return (
      <Panel className="flex flex-col items-center text-center h-full justify-center">
        <div className="flex items-center gap-1.5 self-start">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--oic-text-muted)]">Trust &amp; Performance</span>
          <MetricProvenance kind="calculated" source="ops_quality_scores" confidence={statisticalReliability?.replace("_", " ")} />
        </div>
        <div className="relative h-32 w-32 shrink-0 my-1">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--oic-border)" strokeWidth="9" />
            <circle
              cx="60" cy="60" r={radius} fill="none"
              stroke="var(--oic-primary-fg)" strokeWidth="9" strokeLinecap="round"
              strokeDasharray={circumference} strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 600ms ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl font-bold text-[var(--oic-text)] tabular-nums">{pct.toFixed(0)}</span>
            <span className="text-[9px] uppercase tracking-wider text-[var(--oic-text-muted)]">/ 100</span>
          </div>
        </div>
        {sectorDelta != null ? (
          <p className="text-xs font-semibold" style={{ color: sectorDelta >= 0 ? "var(--oic-good)" : "var(--oic-warning)" }}>
            {sectorDelta >= 0 ? "+" : ""}{sectorDelta} vs. sector average ({sectorBenchmark!.sectorEntityCount} orgs)
          </p>
        ) : (
          <p className="text-xs text-[var(--oic-text-muted)]">No sector benchmark available yet</p>
        )}
      </Panel>
    );
  }

  if (provisionalQualitySignal != null) {
    return (
      <Panel className="flex flex-col items-center text-center h-full justify-center">
        <div className="flex items-center gap-1.5 self-start">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--oic-text-muted)]">Trust &amp; Performance</span>
        </div>
        <div className="my-2 space-y-0.5">
          <div className="font-display text-3xl font-bold text-[var(--oic-text)] tabular-nums">{Number(provisionalQualitySignal.avgRating).toFixed(1)}<span className="text-base font-normal text-[var(--oic-text-muted)]">/5</span></div>
          <p className="text-[11px] text-[var(--oic-text-muted)]">Provisional citizen rating · {provisionalQualitySignal.totalReports} report{provisionalQualitySignal.totalReports === 1 ? "" : "s"}</p>
        </div>
        <p className="text-[11px] text-[var(--oic-text-muted)] leading-relaxed">A full performance score hasn't been calculated yet — this is a provisional signal only.</p>
      </Panel>
    );
  }

  return (
    <Panel className="h-full justify-center">
      <div className="flex items-center gap-1.5">
        <ShieldCheck className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--oic-text-muted)]">Trust &amp; Performance</span>
      </div>
      <p className="text-sm text-[var(--oic-text-muted)] leading-relaxed">Not yet scored. No calculated quality score or citizen rating is on file for this organization.</p>
    </Panel>
  );
}

// Shaped like the real feed + evidence grid below, not a generic spinner --
// so the layout doesn't jump once data arrives.
function OverviewSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2.5">
        <div className="h-8 w-80 rounded bg-[var(--oic-border)]" />
        <div className="h-3.5 w-full max-w-lg rounded bg-[var(--oic-border)] opacity-60" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        <div className="h-64 rounded-2xl bg-[var(--oic-border)] opacity-40" />
        <div className="h-64 rounded-2xl bg-[var(--oic-border)] opacity-30" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-28 rounded-xl bg-[var(--oic-border)] opacity-30" />)}
      </div>
    </div>
  );
}

const org_query_options = { staleTime: 60_000 };

export function ExecutiveCommandCenterPanel({
  organizationId, organizationSlug,
}: {
  organizationId: number;
  organizationSlug: string;
}) {
  const { verificationStatus } = useOic();
  const ops = trpc.ops.getMyOrganizationOperations.useQuery({ organizationSlug }, org_query_options);
  const trust = trpc.ops.getOrganisationTrustProfile.useQuery({ entityType: "business_profile", entityId: organizationId }, org_query_options);
  const engagement = trpc.ops.getOrganizationEngagementIntelligence.useQuery({ organizationSlug }, org_query_options);
  const decisions = trpc.oic.listDecisions.useQuery({ organizationSlug }, org_query_options);
  const demand = trpc.ops.getOrganizationDemandIntelligence.useQuery({ organizationSlug }, org_query_options);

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

  const { bottlenecks, insights } = ops.data;
  const { qualityScore, provisionalQualitySignal, trend, recentSignals, statisticalReliability } = trust.data;
  const engagementObserved = engagement.data?.dataStatus === "observed";
  const demandObserved = demand.data?.dataStatus === "observed";
  const qs = `?org=${encodeURIComponent(organizationSlug)}`;

  // Real, evidence-derived alerts -- identical derivation to the prior
  // version's signal-tile grid; now rendered as Executive Actions rows
  // instead of a separate grid repeating the same four conditions again.
  const alerts: DerivedAlert[] = [];
  if (bottlenecks.total > 0) {
    alerts.push({
      what: `${bottlenecks.total} open operational bottleneck${bottlenecks.total > 1 ? "s" : ""}`,
      why: "Recorded signals at warning severity or higher, on file right now.",
      tone: "warning",
      icon: AlertTriangle,
      href: `/business/intelligence/operations-service-intelligence${qs}&focus=bottlenecks`,
    });
  }
  const unreviewedSignals = recentSignals.filter((s: any) => s.reviewStatus === "pending" || !s.reviewStatus).length;
  if (unreviewedSignals > 0) {
    alerts.push({
      what: `${unreviewedSignals} unreviewed trust signal${unreviewedSignals > 1 ? "s" : ""} in the last 30 days`,
      why: "Signals awaiting review may indicate a real, unresolved issue.",
      tone: "warning",
      icon: ShieldCheck,
      href: `/business/intelligence/risk-trust-organizational-health${qs}&focus=trust-signals`,
    });
  }
  if (trend.direction === "declining") {
    alerts.push({
      what: "Service completion rate is declining vs. the prior period",
      why: "Measured directly from recorded service-performance periods.",
      tone: "critical",
      icon: TrendingDown,
      href: `/business/intelligence/operations-service-intelligence${qs}&focus=performance`,
    });
  }
  if (ops.data.operationalStatus.dataStatus === "observed" && ops.data.operationalStatus.status?.operationalStatus && !["open", "operational"].includes(ops.data.operationalStatus.status.operationalStatus)) {
    alerts.push({
      what: `Operational status is currently "${ops.data.operationalStatus.status.operationalStatus}"`,
      why: "This is the organization's own last-recorded status.",
      tone: "critical",
      icon: Activity,
      href: `/business/intelligence/operations-service-intelligence${qs}&focus=status`,
    });
  }
  alerts.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "critical" ? -1 : 1));

  // Same mechanical rule the Risk & Trust layer uses (imported, not
  // reimplemented) -- a real count-based tier over recentSignals' own
  // severity/createdAt.
  const riskTier = riskTierFromSignals(recentSignals);
  const openDecisionsAll = (decisions.data ?? []).filter((d: any) => d.status === "open");
  const severityRank: Record<string, number> = { emergency: 0, critical: 1, warning: 2, info: 3 };
  const topTrustSignals = [...recentSignals].sort((a: any, b: any) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9)).slice(0, 5);
  const newSignalsIn7Days = recentSignals.filter((s: any) => Date.now() - new Date(s.createdAt).getTime() < 7 * 24 * 60 * 60 * 1000).length;
  const otherLayers = OIC_SCREENS.filter((s) => s.id !== "executive-command-center");

  // Real demand series -- only when Professional+ access actually unlocked
  // the daily breakdown (getOrganizationDemandIntelligence.detailLevel).
  // Starter-tier orgs correctly get a total only, no sparkline.
  const demandSeries = demandObserved && demand.data?.detailLevel === "full"
    ? demand.data.byDay.map((d: any) => ({ x: d.day, y: d.count }))
    : [];
  const demandTrendUp = computeTrendUp(demandSeries);

  // The narrative Executive Summary -- a pure function over exactly the
  // real values already computed above (see oicNarrative.ts). No sentence
  // in it can appear without a real condition backing it.
  const narrative = generateExecutiveNarrative({
    riskTier: riskTier.tier,
    trendDirection: trend.direction,
    openDecisionsCount: openDecisionsAll.length,
    unreviewedSignalsCount: unreviewedSignals,
    bottlenecksCount: bottlenecks.total,
    demandTrendUp,
    demandTotalSearches: demand.data?.totalSearches ?? null,
    hasQualityScore: qualityScore != null,
    hasProvisionalRating: provisionalQualitySignal != null,
  });

  // The one real activity series this screen can honestly chart -- no
  // daily trust/performance history exists anywhere in the schema (see
  // this file's header comment). Prefers engagement (profile views/
  // clicks); falls back to demand (category search volume) if engagement
  // has nothing; otherwise an honest empty state, never a fabricated line.
  const hasEngagementSeries = engagementObserved && (engagement.data?.byDay?.length ?? 0) >= 2;
  const hasDemandSeries = demandSeries.length >= 2;
  const activitySeries = hasEngagementSeries
    ? { data: engagement.data!.byDay, dataKey: "total" as const, label: "Profile activity, last 90 days", note: "Profile views, service clicks, and contact clicks on this organization's public profile.", source: "analytics_events" }
    : hasDemandSeries
    ? { data: demandSeries.map((p) => ({ day: p.x, total: p.y })), dataKey: "total" as const, label: "Search demand, last 90 days", note: "Real-time category search volume from HAKI's public directory.", source: "analytics_events" }
    : null;

  // Real evidence sample behind the trust/reliability tier -- used by both
  // the Evidence & Trust panel and the Trust Fabric bar.
  const evidenceSampleLabel = qualityScore != null
    ? "Administrative quality score on file"
    : provisionalQualitySignal != null
    ? `${provisionalQualitySignal.totalReports} citizen report${provisionalQualitySignal.totalReports === 1 ? "" : "s"}`
    : "No citizen reports yet";

  return (
    <div className="space-y-6">
      {/* The greeting + "Executive Briefing · date" eyebrow now lives in
          OicShell's own persistent top bar (shown there only on this
          screen) -- the reference's header is one unified row (greeting
          left / org identity center / date+account right), not a
          second row repeating it down here. */}

      {/* 2. Executive Summary -- the real narrative, a real 4-stat strip,
          and Executive Actions beside it. This is the synthesis the
          master-task spec calls for: one read, not six unrelated numbers
          to interpret. Text sizes trimmed a step down from the first pass
          (real feedback, live: too loud/bold for a restrained executive
          read) -- same hierarchy, quieter execution. */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-stretch">
        <Panel className="justify-between relative overflow-hidden">
          {/* The reference composition's one deliberate decorative moment --
              a boardroom photograph (with its own real plant) on the right.
              Not a downloaded stock photo: cropped directly out of the
              reference image itself (media/eic.png, the asset the user
              supplied as this rebuild's own visual reference) rather than
              fetching new content from the web, which would need separate
              explicit go-ahead.
              Round nine, corrected against careful measurement of the
              reference itself (not a guess): the photo there occupies
              roughly the right THIRD of the panel, clearly separated from
              the text column, with only a short soft seam at its own left
              edge -- not a wide image with a deep fade reaching far into
              the text zone, which is what was crowding the headline
              before. w-[34%] + a short 0-16% mask (instead of the prior
              6-40%) matches that measured proportion; the text column's
              max-width grows to match (there's real room now that the
              photo takes less space). Hidden below `lg` where there isn't
              width to spare for decoration over real content. */}
          <img
            src="/oic-boardroom.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-y-0 right-0 hidden lg:block h-full w-[34%] object-cover"
            style={{
              objectPosition: "right center",
              WebkitMaskImage: "linear-gradient(to right, transparent, black 16%)",
              maskImage: "linear-gradient(to right, transparent, black 16%)",
            }}
          />
          <div className="relative z-10 space-y-1.5 max-w-full lg:max-w-[62%]">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--oic-text-muted)]">Executive Summary</p>
            <h2 className="font-display text-[18px] sm:text-[20px] font-bold leading-[1.25] tracking-tight text-[var(--oic-text)]">{narrative.headline}</h2>
            {narrative.supportingLines.length > 0 && (
              <div className="space-y-1 pt-1">
                {narrative.supportingLines.map((line, i) => (
                  <p key={i} className="text-[12px] text-[var(--oic-text-muted)] leading-relaxed">{line}</p>
                ))}
              </div>
            )}
          </div>
          {/* Real feedback, live: the stat row's rightmost columns (Risk
              Posture, Decisions Awaiting) sit under the photo's fully-
              opaque right portion, which only fades at its own left edge
              -- `relative z-10` alone doesn't give THIS row any
              background of its own, so those two columns were reading
              directly off the photo with no backing. An explicit solid
              `--oic-card` strip (not transparent, not relying on the
              photo's own fade) fixes it -- every stat column, including
              the ones over the clear photo, now sits on the same flat
              paper surface as the headline above it. -mx-5 -mb-5 px-5
              pb-5 extends that solid strip flush to the panel's own
              padded edges (the Panel component's own p-5) so there's no
              visible seam where the white strip stops short. */}
          <div className="relative z-10 -mx-5 -mb-5 grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-b-2xl bg-[var(--oic-card)] px-5 pt-4 pb-5 mt-4 border-t border-[var(--oic-border)]">
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-wide text-[var(--oic-text-muted)]">Overall Trust</p>
              <p className="font-display text-sm font-bold text-[var(--oic-text)]">
                {qualityScore != null ? `${Number(qualityScore.score).toFixed(0)}/100` : provisionalQualitySignal != null ? `${Number(provisionalQualitySignal.avgRating).toFixed(1)}/5` : "—"}
              </p>
              <p className="text-[10.5px] text-[var(--oic-text-muted)]">{qualityScore != null ? "Administrative score" : provisionalQualitySignal != null ? "Provisional rating" : "Not yet scored"}</p>
            </div>
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-wide text-[var(--oic-text-muted)]">Performance Trend</p>
              <p className="font-display text-sm font-bold flex items-center gap-1 whitespace-nowrap" style={{ color: trend.direction === "improving" ? "var(--oic-good)" : trend.direction === "declining" ? "var(--oic-critical)" : "var(--oic-text)" }}>
                {trend.direction === "improving" && <TrendingUp className="h-3.5 w-3.5 shrink-0" />}
                {trend.direction === "declining" && <TrendingDown className="h-3.5 w-3.5 shrink-0" />}
                {(trend.direction === "stable" || trend.direction === "insufficient_data") && <Minus className="h-3.5 w-3.5 shrink-0" />}
                <span>{trend.direction === "insufficient_data" ? "Limited data" : trend.direction === "stable" ? "Stable" : trend.direction === "improving" ? "Improving" : "Declining"}</span>
              </p>
              <p className="text-[10.5px] text-[var(--oic-text-muted)]">vs. prior period</p>
            </div>
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-wide text-[var(--oic-text-muted)]">Risk Posture</p>
              <p className="font-display text-sm font-bold" style={{ color: riskTier.tier === "high" ? "var(--oic-critical)" : riskTier.tier === "medium" ? "var(--oic-warning)" : "var(--oic-good)" }}>{riskTier.label}</p>
              <p className="text-[10.5px] text-[var(--oic-text-muted)]">trailing 30 days</p>
            </div>
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-wide text-[var(--oic-text-muted)]">Decisions Awaiting</p>
              <p className="font-display text-sm font-bold text-[var(--oic-text)]">{openDecisionsAll.length}</p>
              <p className="text-[10.5px] text-[var(--oic-text-muted)]">{openDecisionsAll.length > 0 ? "Requires action" : "None open"}</p>
            </div>
          </div>
        </Panel>

        <ExecutiveActionsCard>
          {/* Four fixed rows, matching the reference exactly -- but unlike
              the reference's example content, a row never disappears or
              gets invented a count; each subtitle states whatever is
              REALLY true right now, including "none." The first row folds
              in the same bottleneck/unreviewed-signal/declining-trend
              priority order `alerts` above already computes (worst-first),
              so the one real highest-priority issue still surfaces here,
              just as this row's subtitle instead of a whole extra tile. */}
          <ActionRow
            icon={alerts[0]?.icon ?? ShieldCheck}
            title="Review emerging signals"
            subtitle={alerts[0]?.what ?? "No new signals"}
            href={alerts[0]?.href ?? `/business/intelligence/risk-trust-organizational-health${qs}&focus=trust-signals`}
          />
          <ActionRow
            icon={ClipboardList}
            title="Decisions awaiting you"
            subtitle={openDecisionsAll.length > 0 ? `${openDecisionsAll.length} decision${openDecisionsAll.length > 1 ? "s" : ""} need${openDecisionsAll.length > 1 ? "" : "s"} your input` : "No open decisions"}
            href={`/business/intelligence/decision-future-intelligence${qs}`}
          />
          <ActionRow
            icon={Activity}
            title="View performance report"
            subtitle="Last 90 days"
            href={`/business/intelligence/operations-service-intelligence${qs}`}
          />
          <ActionRow
            icon={Search}
            title="Explore intelligence"
            subtitle="Deep dive into evidence"
            href={`/business/intelligence/intelligence-explorer${qs}`}
          />
          <Link
            href={`/business/intelligence/decision-future-intelligence${qs}`}
            className="mt-auto flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[12px] font-bold uppercase tracking-wide text-[#0b1220] transition-opacity hover:opacity-90"
            style={{ backgroundColor: "#c6a15b" }}
          >
            All Actions <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </ExecutiveActionsCard>
      </div>

      {/* 3. Intelligence Landscape -- the six executive dimensions, each a
          real number or an honest gap, never a placeholder. */}
      <div className="space-y-3">
        <SectionRule icon={LayoutGrid}>Intelligence Landscape</SectionRule>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          <LandscapeCard
            icon={Search} iconTint={LANDSCAPE_TINTS.demand} label="Demand"
            stat={demand.data && demand.data.totalSearches > 0 ? demand.data.totalSearches.toLocaleString() : "—"}
            trend={demandTrendUp != null ? { direction: demandTrendUp ? "up" : "down", label: demandTrendUp ? "Strengthening" : "Softening" } : undefined}
            interpretation="Category search volume, last 90 days"
            sparkline={demandSeries.length >= 2 ? demandSeries : undefined}
            sparklineColor="#2563eb"
          />
          <LandscapeCard
            icon={Activity} iconTint={LANDSCAPE_TINTS.performance} label="Performance"
            stat={trend.direction === "insufficient_data" ? "Limited data" : trend.direction.charAt(0).toUpperCase() + trend.direction.slice(1)}
            trend={trend.direction === "improving" ? { direction: "up", label: "vs. prior period" } : trend.direction === "declining" ? { direction: "down", label: "vs. prior period" } : undefined}
            interpretation="Service completion rate, recorded periods"
          />
          <LandscapeCard
            icon={ShieldCheck} iconTint={LANDSCAPE_TINTS.signals} label="Signals"
            stat={recentSignals.length}
            trend={newSignalsIn7Days > 0 ? { direction: "flat", label: `${newSignalsIn7Days} new in 7 days` } : undefined}
            interpretation="Trust signals on file, last 30 days"
          />
          <LandscapeCard
            icon={ShieldAlert} iconTint={LANDSCAPE_TINTS.risk} label="Risk"
            stat={<span style={{ color: riskTier.tier === "high" ? "var(--oic-critical)" : riskTier.tier === "medium" ? "var(--oic-warning)" : "var(--oic-good)" }}>{riskTier.label}</span>}
            interpretation="Mechanical tier over signal severity"
          />
          <LandscapeCard
            icon={Compass} iconTint={LANDSCAPE_TINTS.opportunity} label="Opportunity"
            notYetConnected={
              // Not the full OicNotYetConnected treatment here (3 stacked
              // paragraphs) -- real bug found live: at this tile's ~1/6
              // width that much text wraps to one word per line and
              // stretches the entire Landscape row to an unusable height.
              // A compact, honest version of the same message instead.
              <div className="space-y-1.5">
                <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-800">
                  Awaiting capability
                </span>
                <p className="text-[11px] text-[var(--oic-text-muted)] leading-snug">No opportunity-detection signal exists yet for any organization.</p>
              </div>
            }
          />
          <LandscapeCard
            icon={ClipboardList} iconTint={LANDSCAPE_TINTS.decisions} label="Decisions"
            stat={openDecisionsAll.length}
            interpretation={openDecisionsAll.length > 0 ? "Awaiting your input" : "No open decisions logged"}
          />
        </div>
      </div>

      {/* 4. Evidence & Trust / Activity / Emerging Signals. */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Panel className="items-center text-center">
          <SectionRule icon={ShieldCheck}>Evidence &amp; Trust</SectionRule>
          <ReliabilityRing tier={statisticalReliability} sampleLabel={evidenceSampleLabel} />
          <div className="w-full space-y-1.5 pt-2 border-t border-[var(--oic-border)] text-left">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[var(--oic-text-muted)]">Signals tracked (30d)</span>
              <span className="font-semibold text-[var(--oic-text)]">{recentSignals.length}</span>
            </div>
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[var(--oic-text-muted)]">Verification</span>
              <span className="font-semibold" style={{ color: verificationStatus === "verified" ? "var(--oic-good)" : "var(--oic-text)" }}>{verificationStatus === "verified" ? "Verified" : "Not verified"}</span>
            </div>
          </div>
          <Link href={`/business/intelligence/risk-trust-organizational-health${qs}`} className="text-[11px] font-semibold" style={{ color: "var(--oic-primary-fg)" }}>
            Explore evidence behind our conclusions →
          </Link>
        </Panel>

        <Panel tint="blue">
          <SectionRule icon={Eye}>{activitySeries ? activitySeries.label : "Activity"}</SectionRule>
          {!activitySeries ? (
            <OicNotYetConnected
              status="reconnect-planned"
              note="No profile activity or search demand has been recorded for this organization yet. This panel populates as real visitors interact with the public directory — nothing here is simulated."
            />
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-[var(--oic-text-muted)]">{activitySeries.note}</p>
              <div className="h-40 -ml-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activitySeries.data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="oicActivityFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--oic-primary-fg)" stopOpacity={0.18} />
                        <stop offset="100%" stopColor="var(--oic-primary-fg)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--oic-border)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--oic-text-muted)" }} axisLine={false} tickLine={false} width={24} />
                    <Tooltip contentStyle={{ background: "var(--oic-card)", border: "1px solid var(--oic-border)", borderRadius: 8, fontSize: 11, color: "var(--oic-text)" }} />
                    <Area type="monotone" dataKey={activitySeries.dataKey} name="Activity" stroke="var(--oic-primary-fg)" strokeWidth={1.75} fill="url(#oicActivityFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <MetricProvenance kind="observed" source={activitySeries.source} period="Last 90 days" />
            </div>
          )}
        </Panel>

        <Panel tint="rose">
          <SectionRule
            icon={ShieldCheck}
            action={<Link href={`/business/intelligence/risk-trust-organizational-health${qs}`} className="text-[11px] font-semibold text-[var(--oic-text-muted)] hover:text-[var(--oic-text)]">View all</Link>}
          >
            Emerging Signals
          </SectionRule>
          {topTrustSignals.length === 0 ? (
            <p className="text-xs text-[var(--oic-text-muted)] py-1">No trust signals recorded in the last 30 days.</p>
          ) : (
            <ul className="space-y-2.5">
              {topTrustSignals.map((s: any) => {
                const sevTone = s.severity === "critical" || s.severity === "emergency" ? "critical" : s.severity === "warning" ? "warning" : "positive";
                const hasEvidence = typeof s.evidenceJson === "string" && s.evidenceJson.trim().length > 0;
                return (
                  <li key={s.id} className="flex items-start justify-between gap-3 rounded-lg hover:bg-white/60 -mx-2 px-2 py-1.5 transition-colors">
                    <div className="min-w-0 flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: TONE_INK[sevTone] }} />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[var(--oic-text)] truncate">{s.title}</p>
                        <p className="text-[11px] text-[var(--oic-text-muted)] capitalize">
                          {s.signalType?.replace(/_/g, " ")}
                          {typeof s.confidenceScore === "number" && <> · {s.confidenceScore}% confidence</>}
                          {hasEvidence && <> · evidence on file</>}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide whitespace-nowrap"
                        style={{ color: TONE_INK[sevTone], backgroundColor: sevTone === "positive" ? "var(--oic-hover)" : `color-mix(in srgb, ${TONE_INK[sevTone]} 12%, transparent)` }}
                      >
                        {s.severity}
                      </span>
                      <span className="text-[10px] text-[var(--oic-text-muted)] whitespace-nowrap">{formatRelative(s.createdAt)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      {/* 5. Operating picture -- real mechanical insight sentences, kept
          from the prior version (ops.ts assembles these server-side from
          already-computed fields only). */}
      <Panel tint="amber">
        <SectionRule icon={Eye}>Operating picture</SectionRule>
        {insights.length === 0 ? (
          <p className="text-xs text-[var(--oic-text-muted)] py-1">No mechanical insights to report yet.</p>
        ) : (
          <ul className="space-y-2">
            {insights.map((insight, i) => (
              <li key={i} className="flex gap-2 text-[13px] text-[var(--oic-text)] leading-relaxed">
                <span className="mt-1.5 h-1 w-1 rounded-full shrink-0" style={{ backgroundColor: "var(--oic-primary-fg)" }} />
                {insight}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* 6. Trust Fabric -- a full-width bar, not another card in the
          grid, per the master-task spec's §11 ("not another navigation
          module" -- the one place this screen uses a bar instead of a
          card). Every figure here is real: the same statisticalReliability
          tier and verification status shown above, restated as the
          foundation beneath all seven lenses rather than one evidence
          panel among several. */}
      <div className="rounded-2xl border border-[var(--oic-border)] bg-[var(--oic-card)] px-5 py-4 flex flex-wrap items-center gap-x-8 gap-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" style={{ color: "#c6a15b" }} />
          <span className="font-display text-sm font-bold text-[var(--oic-text)]">Trust Fabric</span>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--oic-text-muted)]">Evidence reliability</p>
          <p className="text-[13px] font-semibold text-[var(--oic-text)] capitalize">{statisticalReliability.replace(/_/g, " ")}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--oic-text-muted)]">Verification</p>
          <p className="text-[13px] font-semibold" style={{ color: verificationStatus === "verified" ? "var(--oic-good)" : "var(--oic-text)" }}>{verificationStatus === "verified" ? "Verified organization" : "Not yet verified"}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--oic-text-muted)]">Real evidence sample</p>
          <p className="text-[13px] font-semibold text-[var(--oic-text)]">{evidenceSampleLabel}</p>
        </div>
        <p className="ml-auto text-[12px] font-semibold italic" style={{ color: "#c6a15b" }}>Trust is the foundation of every insight.</p>
      </div>

      {/* 7. The full intelligence map -- every remaining layer, one click
          away, now also naming the real executive question each lens
          answers (same copy as the sidebar, OIC_SCREENS' own `question`
          field), so the Command Center reads as an entry point into all
          seven, not just the two it happened to compute alerts from
          above. */}
      <div className="space-y-3">
        <SectionRule icon={LayoutGrid}>Explore the full intelligence map</SectionRule>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          {otherLayers.map((layer, i) => {
            const LayerIcon = layer.icon;
            const swatch = LAYER_SWATCHES[i % LAYER_SWATCHES.length];
            return (
              <Link
                key={layer.id}
                href={`/business/intelligence/${layer.id}${qs}`}
                className="group flex flex-col gap-2 rounded-xl border border-[var(--oic-border)] bg-[var(--oic-card)] p-4 hover:bg-[var(--oic-hover)] transition-colors"
              >
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${swatch.bg}`}>
                  <LayerIcon className={`h-3.5 w-3.5 ${swatch.text}`} strokeWidth={1.75} />
                </span>
                <span className="text-[12px] font-semibold leading-snug text-[var(--oic-text)]">{layer.label}</span>
                <span className="text-[10.5px] leading-snug text-[var(--oic-text-muted)]">{layer.question}</span>
                <span className="mt-auto inline-flex items-center gap-1 text-[11px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: "var(--oic-primary-fg)" }}>
                  Open <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
