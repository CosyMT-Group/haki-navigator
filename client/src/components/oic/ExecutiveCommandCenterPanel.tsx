/**
 * OIC — Executive Command Center (Section 1, the CEO's first screen).
 *
 * Command Center redesign, round three: recomposed from a single scrolling
 * editorial column into a dense, responsive panel grid -- studied from two
 * reference CEO-dashboard compositions for their panel arrangement,
 * information density, and hierarchy (media/ceo profile.png, media/ioc.png),
 * NOT their dark styling or their invented 0-100 "pulse" score. This screen
 * still refuses to compute a single blended score: there is no disclosed,
 * defensible methodology for weighing trust vs. operations vs. demand into
 * one number, and presenting an undisclosed blend would be exactly the
 * fabrication this platform refuses to do. Where the references show a hero
 * gauge, this screen shows the one genuinely real, independently-computed
 * score the backend has (ops_quality_scores' qualityScore) -- or an honest
 * "not yet scored" state -- never a synthesized stand-in.
 *
 * Every panel below reads from the exact same three queries the prior
 * version used (ops.getMyOrganizationOperations, ops.getOrganisationTrustProfile,
 * ops.getOrganizationEngagementIntelligence), plus one real capability that
 * existed but was never surfaced here: the decision journal (oic.listDecisions).
 * No new backend capability was invented for this redesign -- only real,
 * already-computed fields recomposed into denser, better-organized panels,
 * each a real entry point (via real hrefs, some carrying the existing
 * ?focus= deep-link convention) into its owning layer.
 */
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { TONE_INK, type AttentionTone } from "./AttentionCard";
import { Metric } from "./Metric";
import { MetricProvenance } from "./MetricProvenance";
import { OicNotYetConnected } from "./OicNotYetConnected";
import { OIC_SCREENS } from "@/pages/oic/OicShell";
import { riskTierFromSignals } from "./RiskTrustOrganizationalHealthPanel";
import {
  ShieldCheck, AlertTriangle, TrendingUp, TrendingDown, Minus, CheckCircle2, RefreshCw, Activity,
  ArrowRight, LayoutGrid, ClipboardList, Eye, Building2,
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

function SectionRule({ icon: Icon, children, action }: { icon: React.ElementType; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--oic-border)]">
      <Icon className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
      <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--oic-text-muted)] flex-1">{children}</h2>
      {action}
    </div>
  );
}

// A light color wash per panel -- not from the reference images' own
// colors (studied for composition, not copied for palette) but the same
// principle they use: varied, legible panel tints instead of a wall of
// identical white cards, each tint chosen to match what the panel is
// about (decisions = blue, risk/trust = rose, activity = emerald,
// insight = amber) rather than assigned decoratively.
const PANEL_TINT: Record<string, string> = {
  blue: "border-blue-100 bg-blue-50/50",
  rose: "border-rose-100 bg-rose-50/40",
  emerald: "border-emerald-100 bg-emerald-50/40",
  amber: "border-amber-100 bg-amber-50/40",
};

function Panel({ className, tint, children }: { className?: string; tint?: keyof typeof PANEL_TINT; children: React.ReactNode }) {
  return (
    <div className={`rounded-2xl border p-5 space-y-4 ${tint ? PANEL_TINT[tint] : "border-[var(--oic-border)] bg-[var(--oic-card)]"} ${className ?? ""}`}>
      {children}
    </div>
  );
}

// A fixed, cycling color per layer-link tile -- purely a visual aid (each
// of the six tiles reads as distinct at a glance) with no meaning beyond
// position, the same role color plays across the varied panel cards in
// the reference compositions this screen was studied from.
const LAYER_SWATCHES = [
  { bg: "bg-blue-50", text: "text-blue-600" },
  { bg: "bg-violet-50", text: "text-violet-600" },
  { bg: "bg-amber-50", text: "text-amber-600" },
  { bg: "bg-rose-50", text: "text-rose-600" },
  { bg: "bg-emerald-50", text: "text-emerald-600" },
  { bg: "bg-cyan-50", text: "text-cyan-600" },
];

function EvidenceTile({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-[var(--oic-border)] bg-[var(--oic-card)] px-4 py-3.5">{children}</div>;
}

function formatDataAsOf(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })}, ${d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
}

// The organization-identity strip the Command Center was missing entirely
// -- the shell's sidebar carries a small org chip, but the screen itself
// never showed who this actually is. Real fields only: logoUrl/industry/
// category/verificationStatus all come straight from business_profiles via
// getMyOicAuthorization (threaded through useOic()), nothing invented.
function OrgIdentityHeader({
  organizationName, logoUrl, industry, category, verificationStatus, generatedAt,
}: {
  organizationName: string;
  logoUrl: string | null;
  industry: string | null;
  category: string | null;
  verificationStatus: string | null;
  generatedAt: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--oic-border)] bg-[var(--oic-card)] px-5 py-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--oic-border)] bg-white">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-full w-full object-contain p-1" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          ) : (
            <Building2 className="h-5 w-5 text-[var(--oic-text-muted)]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold text-[var(--oic-text)] truncate">{organizationName}</h2>
            {verificationStatus === "verified" && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                <ShieldCheck className="h-3 w-3" /> Verified organization
              </span>
            )}
          </div>
          {(industry || category) && (
            <p className="text-xs text-[var(--oic-text-muted)] truncate">{[industry, category].filter(Boolean).join(" · ")}</p>
          )}
        </div>
      </div>
      <span className="shrink-0 text-[11px] font-semibold text-[var(--oic-text-muted)] whitespace-nowrap">Data as of {formatDataAsOf(generatedAt)}</span>
    </div>
  );
}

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

// The compact grid-tile rendering of a real signal -- same severity tone
// system as AttentionCard (its full-width row variant, still used nowhere
// else, is untouched), just composed for a dense multi-column "what matters
// now" grid instead of a single stacked list.
type Signal = { eyebrow: string; what: string; why: string; tone: AttentionTone; icon: React.ElementType; href: string; cta: string };

function SignalTile({ tone, icon: Icon, eyebrow, what, why, action }: { tone: AttentionTone; icon: React.ElementType; eyebrow: string; what: string; why: string; action?: { label: string; href: string } }) {
  const ink = TONE_INK[tone];
  return (
    <div
      className="flex h-full flex-col gap-2 rounded-xl bg-[var(--oic-card)] p-4"
      style={{ border: `1px solid ${tone === "positive" ? "var(--oic-border)" : ink}`, borderLeftWidth: tone === "critical" ? 3 : 2 }}
    >
      <div className="flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: ink }} strokeWidth={1.75} />
        <span className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: ink }}>{eyebrow}</span>
      </div>
      <p className={tone === "critical" ? "font-display text-[15px] font-bold leading-snug text-[var(--oic-text)]" : "font-display text-[14px] font-semibold leading-snug text-[var(--oic-text)]"}>{what}</p>
      <p className="text-[12px] text-[var(--oic-text-muted)] leading-relaxed flex-1">{why}</p>
      {action && (
        <Link href={action.href} className="group inline-flex items-center gap-1 text-xs font-semibold" style={{ color: "var(--oic-primary-fg)" }}>
          {action.label}<ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

// The one real, independently-computed composite score this platform has
// (ops_quality_scores) -- rendered as the hero ring the reference
// compositions use for their (fabricated) pulse score. Falls through to the
// provisional citizen-rating signal, then to an honest "not yet scored"
// state -- never fabricates a number to fill the ring.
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
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4">
        <div className="h-64 rounded-2xl bg-[var(--oic-border)] opacity-40" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 rounded-xl bg-[var(--oic-border)] opacity-40" />)}
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-20 rounded-xl bg-[var(--oic-border)] opacity-30" />)}
      </div>
    </div>
  );
}

const org_query_options = { staleTime: 60_000 };

export function ExecutiveCommandCenterPanel({
  organizationId, organizationSlug, organizationName, logoUrl, industry, category, verificationStatus,
}: {
  organizationId: number;
  organizationSlug: string;
  organizationName: string;
  logoUrl: string | null;
  industry: string | null;
  category: string | null;
  verificationStatus: string | null;
}) {
  const ops = trpc.ops.getMyOrganizationOperations.useQuery({ organizationSlug }, org_query_options);
  const trust = trpc.ops.getOrganisationTrustProfile.useQuery({ entityType: "business_profile", entityId: organizationId }, org_query_options);
  const engagement = trpc.ops.getOrganizationEngagementIntelligence.useQuery({ organizationSlug }, org_query_options);
  const decisions = trpc.oic.listDecisions.useQuery({ organizationSlug }, org_query_options);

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

  const { offeringLandscape, geographicOperations, operationalStatus, bottlenecks, insights, generatedAt } = ops.data;
  const { qualityScore, trend, recentSignals, statisticalReliability } = trust.data;
  const engagementObserved = engagement.data?.dataStatus === "observed";
  const qs = `?org=${encodeURIComponent(organizationSlug)}`;

  // Real, evidence-derived signal feed -- byte-identical derivation to the
  // prior version, only the rendering changed (a dense tile grid instead of
  // a stacked list; see SignalTile above).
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
  const unreviewedSignals = recentSignals.filter((s: any) => s.reviewStatus === "pending" || !s.reviewStatus).length;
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
  signals.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "critical" ? -1 : 1));

  // Same mechanical rule the Risk, Trust & Organizational Health layer
  // uses (imported, not reimplemented) -- a real count-based tier over
  // recentSignals' own severity/createdAt, which this screen already
  // fetches. Surfacing it here closes a real gap: the Command Center
  // previously showed bottleneck/trust-signal COUNTS but never this
  // disclosed low/medium/high classification of them.
  const riskTier = riskTierFromSignals(recentSignals);
  const openDecisions = (decisions.data ?? []).filter((d: any) => d.status === "open").slice(0, 4);
  const severityRank: Record<string, number> = { emergency: 0, critical: 1, warning: 2, info: 3 };
  const topTrustSignals = [...recentSignals].sort((a: any, b: any) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9)).slice(0, 5);
  const otherLayers = OIC_SCREENS.filter((s) => s.id !== "executive-command-center");

  return (
    <div className="space-y-6">
      <OrgIdentityHeader
        organizationName={organizationName}
        logoUrl={logoUrl}
        industry={industry}
        category={category}
        verificationStatus={verificationStatus}
        generatedAt={generatedAt}
      />

      {/* Masthead: a real, traceable count -- never a synthesized score
          standing in for one. */}
      <div className="max-w-2xl space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--oic-text-muted)]">Executive Command Center</p>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold leading-[1.1] tracking-tight text-[var(--oic-text)] text-balance">
          {signals.length === 0
            ? "Nothing needs you right now."
            : `${signals.length} item${signals.length > 1 ? "s" : ""} need${signals.length === 1 ? "s" : ""} your attention.`}
        </h1>
        <p className="text-[13px] text-[var(--oic-text-muted)] leading-relaxed">
          Ranked by what's most likely to need a decision from you — not a blended score. HAKI has no disclosed, defensible way to weigh
          trust against operations against demand into one number, so it doesn't pretend to.
        </p>
      </div>

      {/* Hero row: the one real composite score, next to a dense grid of
          every real signal that currently needs a decision. */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4 items-stretch">
        <TrustPulseCard trust={trust.data} />
        {signals.length === 0 ? (
          <Panel className="flex flex-row items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: "var(--oic-good)" }} />
            <div>
              <p className="font-display text-[15px] font-bold text-[var(--oic-text)]">All clear</p>
              <p className="text-xs text-[var(--oic-text-muted)]">No open bottlenecks, no unreviewed signals, and performance isn't declining — this reflects every real signal HAKI currently tracks.</p>
            </div>
          </Panel>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {signals.map((s, i) => (
              <SignalTile key={i} tone={s.tone} icon={s.icon} eyebrow={s.eyebrow} what={s.what} why={s.why} action={{ label: s.cta, href: s.href }} />
            ))}
          </div>
        )}
      </div>

      {/* Evidence snapshot: the same core metrics the prior layout led
          with, as a dense bordered tile strip rather than a hairline row. */}
      <div className="space-y-3">
        <SectionRule icon={Activity}>Evidence snapshot</SectionRule>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-7 gap-3">
          <EvidenceTile>
            <Metric
              label="Trust score"
              value={qualityScore != null ? Number(qualityScore.score).toFixed(0) : "—"}
              sub={qualityScore == null ? "Not yet scored" : "out of 100"}
              provenance={qualityScore != null && <MetricProvenance kind="calculated" source="ops_quality_scores" confidence={statisticalReliability.replace("_", " ")} />}
            />
          </EvidenceTile>
          <EvidenceTile>
            <Metric label="Services & products" value={offeringLandscape.total} sub={`${geographicOperations.total} location(s) on file`} provenance={<MetricProvenance kind="organization_provided" source="This organization's own published catalogue" />} />
          </EvidenceTile>
          <EvidenceTile>
            <Metric label="Open bottlenecks" value={bottlenecks.total} sub={bottlenecks.total > 0 ? "needs attention" : "none recorded"} provenance={<MetricProvenance kind="observed" source="ops_signals" period="Warning severity or higher" />} />
          </EvidenceTile>
          <EvidenceTile>
            <Metric
              label="Risk tier"
              value={<span className="text-base" style={{ color: riskTier.tier === "high" ? "var(--oic-critical)" : riskTier.tier === "medium" ? "var(--oic-warning)" : "var(--oic-good)" }}>{riskTier.label}</span>}
              sub="trailing 30 days"
              provenance={<MetricProvenance kind="derived" source="ops_signals severity, same rule as the Risk & Trust layer" period="Trailing 30 days" />}
            />
          </EvidenceTile>
          <EvidenceTile>
            <Metric
              label="Performance trend"
              value={
                <span className="inline-flex items-center gap-1 text-base whitespace-nowrap">
                  {trend.direction === "improving" && <TrendingUp className="w-4 h-4 shrink-0 text-emerald-700" />}
                  {trend.direction === "declining" && <TrendingDown className="w-4 h-4 shrink-0 text-red-700" />}
                  {(trend.direction === "stable" || trend.direction === "insufficient_data") && <Minus className="w-4 h-4 shrink-0 text-[var(--oic-text-muted)]" />}
                  <span>{trend.direction === "insufficient_data" ? "Limited data" : trend.direction === "stable" ? "Stable" : trend.direction === "improving" ? "Improving" : "Declining"}</span>
                </span>
              }
              provenance={<MetricProvenance kind="derived" source="ops_service_performance, last 2 recorded periods" />}
            />
          </EvidenceTile>
          <EvidenceTile>
            <Metric label="Profile views" value={engagementObserved ? engagement.data!.totals.businessViewed : "—"} sub="last 90 days" provenance={engagementObserved && <MetricProvenance kind="observed" source="analytics_events" period="Last 90 days" />} />
          </EvidenceTile>
          <EvidenceTile>
            <Metric label="Open decisions" value={decisions.data ? openDecisions.length : "—"} sub="awaiting outcome" provenance={decisions.data && <MetricProvenance kind="organization_provided" source="This organization's own decision journal" />} />
          </EvidenceTile>
        </div>
      </div>

      {/* Decisions waiting / recent trust signals -- two real, previously
          un-surfaced-here feeds, each a direct entry point into its owning
          layer (Decision & Future Intelligence / Risk, Trust & Organizational
          Health). */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Panel tint="blue">
          <SectionRule
            icon={ClipboardList}
            action={<Link href={`/business/intelligence/decision-future-intelligence${qs}`} className="text-[11px] font-semibold text-[var(--oic-text-muted)] hover:text-[var(--oic-text)]">View all</Link>}
          >
            Decisions waiting
          </SectionRule>
          {!decisions.data ? (
            <div className="space-y-2 animate-pulse">{[1, 2].map((i) => <div key={i} className="h-10 rounded-lg bg-[var(--oic-border)] opacity-30" />)}</div>
          ) : openDecisions.length === 0 ? (
            <p className="text-xs text-[var(--oic-text-muted)] py-1">No open decisions logged yet. <Link href={`/business/intelligence/decision-future-intelligence${qs}`} className="font-semibold underline" style={{ color: "var(--oic-primary-fg)" }}>Log one</Link>.</p>
          ) : (
            <ul className="space-y-2.5">
              {openDecisions.map((d: any, i: number) => (
                <li key={d.id} className="flex items-start gap-3 rounded-lg hover:bg-white/60 -mx-2 px-2 py-1.5 transition-colors">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">{i + 1}</span>
                  <div className="min-w-0 flex-1 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[var(--oic-text)] truncate">{d.title}</p>
                      <p className="text-[11px] text-[var(--oic-text-muted)] line-clamp-1">{d.reason}</p>
                    </div>
                    <span className="shrink-0 text-[10px] text-[var(--oic-text-muted)] whitespace-nowrap pt-0.5">{formatRelative(d.decidedAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel tint="rose">
          <SectionRule
            icon={ShieldCheck}
            action={<Link href={`/business/intelligence/risk-trust-organizational-health${qs}`} className="text-[11px] font-semibold text-[var(--oic-text-muted)] hover:text-[var(--oic-text)]">View all</Link>}
          >
            Recent trust signals
          </SectionRule>
          {topTrustSignals.length === 0 ? (
            <p className="text-xs text-[var(--oic-text-muted)] py-1">No trust signals recorded in the last 30 days.</p>
          ) : (
            <ul className="space-y-2.5">
              {topTrustSignals.map((s: any) => {
                const sevTone = s.severity === "critical" || s.severity === "emergency" ? "critical" : s.severity === "warning" ? "warning" : "positive";
                return (
                  <li key={s.id} className="flex items-start justify-between gap-3 rounded-lg hover:bg-white/60 -mx-2 px-2 py-1.5 transition-colors">
                    <div className="min-w-0 flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: TONE_INK[sevTone] }} />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[var(--oic-text)] truncate">{s.title}</p>
                        <p className="text-[11px] text-[var(--oic-text-muted)] capitalize">{s.signalType?.replace(/_/g, " ")} · {s.reviewStatus === "pending" || !s.reviewStatus ? "unreviewed" : s.reviewStatus}</p>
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

      {/* Real activity / operating picture. */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Panel tint="emerald">
          <SectionRule icon={TrendingUp}>Real activity, last 90 days</SectionRule>
          {!engagementObserved ? (
            <OicNotYetConnected
              status="reconnect-planned"
              note="No profile views, service clicks, or contact clicks have been recorded for this organization yet. This panel will populate as real visitors interact with the public business profile — nothing here is simulated."
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <Metric label="Profile views" value={engagement.data!.totals.businessViewed} provenance={<MetricProvenance kind="observed" source="analytics_events" period="Last 90 days" />} />
                <Metric label="Service clicks" value={engagement.data!.totals.serviceClicked} provenance={<MetricProvenance kind="observed" source="analytics_events" period="Last 90 days" />} />
                <Metric label="Contact clicks" value={engagement.data!.totals.contactClicked} provenance={<MetricProvenance kind="observed" source="analytics_events" period="Last 90 days" />} />
              </div>
              {engagement.data!.byDay.length > 0 && (
                <div className="h-32 -ml-2">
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
        </Panel>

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
      </div>

      {/* The full intelligence map -- every remaining layer, one click
          away, so the Command Center is a real entry point into all seven,
          not just the two it happened to compute signals from above. */}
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
