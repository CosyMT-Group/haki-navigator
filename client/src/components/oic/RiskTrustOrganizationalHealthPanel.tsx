/**
 * OIC — Risk, Trust & Organizational Health (Section 5, per the product/UX
 * reference mock). A genuinely new screen, but not a new scoring engine:
 * every figure here is reshaped from data ops.getOrganisationTrustProfile
 * and ops.getMyOrganizationOperations already compute for other screens
 * (Executive Command Center, Market & Customer Intelligence) -- no
 * duplicate trust table, no second risk model.
 *
 * The mock shows a single 0-100 "Overall Risk Score". HAKI has no
 * disclosed, defensible formula for that number, so this screen never
 * shows one. Instead it shows a mechanical, disclosed risk TIER derived
 * from real signal severity counts over the trailing 30 days (see
 * riskTierFromSignals below) -- a real, traceable calculation, not a
 * fabricated precision score.
 *
 * 7-layer redesign pass: recomposed onto the same dense panel-grid
 * language as Layer 1/Layer 4 (shared OicPanel.tsx primitives) instead of
 * this layer's older, sparser card stack. No query, no data shape, and no
 * honest-empty branch changed -- only composition did.
 */
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  History,
  Bell,
  MessageSquareWarning,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MetricProvenance } from "./MetricProvenance";
import { Metric } from "./Metric";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import { useOicFocusTarget } from "@/pages/oic/useOicFocus";
import { Panel, EvidenceTile, SectionRule, OicMasthead } from "./OicPanel";

// Cross-layer deep-link landing -- see the matching comment in
// OperationsServiceIntelligencePanel.tsx. Unchanged: Layer 1's attention
// feed deep-links here via focusKey="trust-signals".
function FocusTarget({ focusKey, children }: { focusKey: string; children: React.ReactNode }) {
  const { ref, isFocused } = useOicFocusTarget(focusKey);
  return (
    <div ref={ref} className="rounded-2xl transition-shadow" style={isFocused ? { boxShadow: "0 0 0 2px var(--oic-primary)" } : undefined}>
      {children}
    </div>
  );
}

type Signal = { severity: string | null; createdAt: string | Date | null };

// Mechanical, disclosed risk tier -- never a fabricated 0-100 number. Any
// critical/emergency signal in the trailing 30 days is High; warning-only
// is Medium; none is Low. This is a real count-based rule over real rows,
// the same style of tiering ops.ts already uses (scoreTier) for quality
// scores, just applied to signal severity instead.
export function riskTierFromSignals(signals: Signal[]): { tier: "low" | "medium" | "high"; label: string; tone: string } {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent = signals.filter((s) => s.createdAt && new Date(s.createdAt).getTime() >= thirtyDaysAgo);
  const hasCritical = recent.some((s) => s.severity === "critical" || s.severity === "emergency");
  const hasWarning = recent.some((s) => s.severity === "warning");
  if (hasCritical) return { tier: "high", label: "High", tone: "bg-red-500/15 text-red-700 border-red-500/30" };
  if (hasWarning) return { tier: "medium", label: "Medium", tone: "bg-amber-500/15 text-amber-700 border-amber-500/30" };
  return { tier: "low", label: "Low", tone: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30" };
}

// Same three-bucket severity grouping riskTierFromSignals already uses,
// reapplied per-row for the severity x signalType grid below -- one
// disclosed rule, two presentations, not a second taxonomy.
function severityBucket(sev: string | null | undefined): "info" | "warning" | "high" {
  if (sev === "critical" || sev === "emergency") return "high";
  if (sev === "warning") return "warning";
  return "info";
}

// Color intensity scales with the real count (0/1/2/3+) instead of a flat
// on/off tint -- a genuine heatmap read, still honestly tied to actual
// numbers (never a fabricated gradient). Fixed Tailwind class strings per
// tier, not an interpolated arbitrary value, so nothing depends on a
// dynamic class surviving a CSS build.
const HEAT_TIERS: Record<"info" | "warning" | "high", [string, string, string, string]> = {
  info: ["text-[var(--oic-text-muted)]", "bg-[var(--oic-border)] text-[var(--oic-text)]", "bg-slate-400/30 text-[var(--oic-text)]", "bg-slate-500/40 text-[var(--oic-text)]"],
  warning: ["text-[var(--oic-text-muted)]", "bg-amber-500/15 text-amber-700", "bg-amber-500/30 text-amber-800", "bg-amber-500/50 text-amber-900"],
  high: ["text-[var(--oic-text-muted)]", "bg-red-500/15 text-red-700", "bg-red-500/35 text-red-800", "bg-red-500/55 text-red-900"],
};
function heatCellClass(bucket: "info" | "warning" | "high", count: number): string {
  const tier = count <= 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : 3;
  return HEAT_TIERS[bucket][tier];
}

const EXPERIENCE_COLORS: Record<string, string> = {
  positive: "#34d399",
  neutral: "#94a3b8",
  negative: "#f87171",
  question: "#fbbf24",
};

export function RiskTrustOrganizationalHealthPanel({ organizationId, organizationSlug }: { organizationId: number; organizationSlug: string }) {
  const trust = trpc.ops.getOrganisationTrustProfile.useQuery({ entityType: "business_profile", entityId: organizationId }, { staleTime: 60_000 });
  const ops = trpc.ops.getMyOrganizationOperations.useQuery({ organizationSlug }, { staleTime: 60_000 });

  if (trust.isLoading || ops.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-[var(--oic-text-muted)]" />
      </div>
    );
  }

  if (trust.isError || ops.isError) {
    return (
      <Panel className="text-center">
        <AlertTriangle className="w-6 h-6 text-red-700 mx-auto" />
        <p className="text-sm text-[var(--oic-text)] font-medium">Couldn't load risk & trust intelligence right now.</p>
        <p className="text-xs text-[var(--oic-text-muted)]">This is a connection problem, not a sign there's nothing to show.</p>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { trust.refetch(); ops.refetch(); }}>
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      </Panel>
    );
  }

  if (!trust.data || !ops.data) {
    return (
      <Panel>
        <p className="text-sm text-[var(--oic-text-muted)]">Risk & trust intelligence isn't available right now — this organization couldn't be resolved.</p>
      </Panel>
    );
  }

  const { qualityScore, provisionalQualitySignal, sectorBenchmark, recentSignals, statusHistory, changeIntelligence, statisticalReliability } = trust.data;
  const { serviceExperience } = ops.data;
  const risk = riskTierFromSignals(recentSignals);

  const sectorAvg = sectorBenchmark?.sectorAvgScore != null ? Number(sectorBenchmark.sectorAvgScore) : null;
  const orgScore = qualityScore?.score != null ? Number(qualityScore.score) : null;
  const vsSector = orgScore != null && sectorAvg != null
    ? (orgScore > sectorAvg + 5 ? "above sector average" : orgScore < sectorAvg - 5 ? "below sector average" : "in line with the sector average")
    : null;

  const negativeFeedback = serviceExperience.citizenFeedback.byExperienceType.negative ?? 0;
  const totalFeedback = serviceExperience.citizenFeedback.total;
  const feedbackSlices = Object.entries(serviceExperience.citizenFeedback.byExperienceType)
    .filter(([, count]) => (count as number) > 0)
    .map(([type, count]) => ({ name: type, value: count as number, color: EXPERIENCE_COLORS[type] ?? "#94a3b8" }));

  // signalType x severity grid -- built from the same recentSignals rows
  // already rendered above, no new query.
  const signalTypes: string[] = Array.from(new Set(recentSignals.map((s: any) => String(s.signalType ?? "unspecified"))));
  const grid = signalTypes.map((type: string) => {
    const rows = recentSignals.filter((s: any) => (s.signalType ?? "unspecified") === type);
    return {
      type,
      info: rows.filter((s: any) => severityBucket(s.severity) === "info").length,
      warning: rows.filter((s: any) => severityBucket(s.severity) === "warning").length,
      high: rows.filter((s: any) => severityBucket(s.severity) === "high").length,
    };
  });

  return (
    <div className="space-y-5">
      {/* Hero: a real stated headline, matching Layers 1-4. */}
      <OicMasthead
        eyebrow="Risk, Trust & Organizational Health"
        title={orgScore != null
          ? `Trust score is ${orgScore.toFixed(0)}/100${vsSector ? `, ${vsSector}` : ""}.`
          : provisionalQualitySignal
            ? `No administrative trust score yet — real citizen feedback averages ${provisionalQualitySignal.avgRating}/5.`
            : "No trust score has been computed for this organization yet."}
        subtitle="A mechanical tier over real signal severity — not a fabricated precision score. HAKI does not have a disclosed formula to compute a 0-100 risk number yet."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <EvidenceTile>
          <Metric
            label="Trust score"
            value={orgScore != null ? orgScore.toFixed(0) : provisionalQualitySignal ? `${provisionalQualitySignal.avgRating}/5` : "—"}
            sub={orgScore != null ? "out of 100" : provisionalQualitySignal ? `provisional, ${provisionalQualitySignal.totalReports} report(s)` : "not yet scored"}
            provenance={
              orgScore != null ? <MetricProvenance kind="calculated" source="ops_quality_scores" confidence={statisticalReliability.replace("_", " ")} />
              : provisionalQualitySignal ? <MetricProvenance kind="calculated" source="business_feedback (provisional, not administrative)" sample={`${provisionalQualitySignal.totalReports} report(s)`} />
              : undefined
            }
          />
        </EvidenceTile>
        <EvidenceTile><Metric label="Risk tier" value={<Badge className={cn("text-[10px] font-black uppercase tracking-wider border px-2 py-0.5", risk.tone)}>{risk.label}</Badge>} sub="trailing 30 days" /></EvidenceTile>
        <EvidenceTile><Metric label="Recent signals" value={recentSignals.length} sub="last 30 days" /></EvidenceTile>
        <EvidenceTile><Metric label="Negative feedback" value={totalFeedback > 0 ? negativeFeedback : "—"} sub={totalFeedback > 0 ? `of ${totalFeedback} report(s)` : "none on file"} /></EvidenceTile>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel>
          <SectionRule icon={ShieldCheck} action={orgScore != null && <MetricProvenance kind="calculated" source="ops_quality_scores" confidence={statisticalReliability.replace("_", " ")} />}>Trust Standing</SectionRule>
          {orgScore != null ? (
            <div className="space-y-2">
              <div className="text-3xl font-black text-[var(--oic-text)]">{orgScore.toFixed(0)}<span className="text-sm text-[var(--oic-text-muted)] font-bold"> / 100</span></div>
              {vsSector && <p className="text-xs text-[var(--oic-text-muted)]">{vsSector}{sectorAvg != null && ` (sector average: ${sectorAvg.toFixed(0)})`}</p>}
            </div>
          ) : provisionalQualitySignal ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="text-3xl font-black text-[var(--oic-text)]">{provisionalQualitySignal.avgRating}<span className="text-sm text-[var(--oic-text-muted)] font-bold"> / 5</span></div>
                <Badge className="bg-amber-500/15 text-amber-700 border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider">Provisional</Badge>
              </div>
              <p className="text-xs text-[var(--oic-text-muted)]">{provisionalQualitySignal.methodology}</p>
            </div>
          ) : (
            <p className="text-xs text-[var(--oic-text-muted)]">No trust score has been computed for this organization yet.</p>
          )}
        </Panel>

        <Panel>
          <SectionRule icon={ShieldAlert} action={<MetricProvenance kind="calculated" source="ops_signals severity, trailing 30 days" period="Rule: any critical/emergency signal → High, warning-only → Medium, none → Low" />}>Signal-Based Risk Tier</SectionRule>
          <Badge className={cn("text-xs font-black uppercase tracking-wider border px-3 py-1", risk.tone)}>{risk.label} risk</Badge>
          <p className="text-xs text-[var(--oic-text-muted)] mt-2">
            A mechanical tier over real signal severity — not a fabricated precision score. HAKI does not have a disclosed formula to
            compute a 0-100 risk number yet.
          </p>
        </Panel>
      </div>

      <FocusTarget focusKey="trust-signals">
      <Panel>
        <SectionRule icon={Bell}>Recent Trust Signals (30 days)</SectionRule>
        {recentSignals.length === 0 ? (
          <p className="text-xs text-[var(--oic-text-muted)]">No trust signals have been reported for this organization in the last 30 days.</p>
        ) : (
          <>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {recentSignals.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between text-xs border-b border-[var(--oic-border)] pb-1.5">
                  <div className="min-w-0">
                    <span className="font-bold text-[var(--oic-text)] truncate block">{s.title}</span>
                    <span className="text-[var(--oic-text-muted)]">{s.createdAt ? new Date(s.createdAt).toLocaleDateString() : "—"} · {s.reviewStatus ?? "pending"} review</span>
                  </div>
                  <Badge className={cn("text-[9px] shrink-0 ml-2 border", s.severity === "critical" || s.severity === "emergency" ? "bg-red-500/15 text-red-700 border-red-500/30" : s.severity === "warning" ? "bg-amber-500/15 text-amber-700 border-amber-500/30" : "bg-[var(--oic-border)] text-[var(--oic-text-muted)] border-[var(--oic-border)]")}>
                    {s.severity}
                  </Badge>
                </div>
              ))}
            </div>

            {/* Real severity x signalType breakdown of the signals above,
                as a heatmap grid -- color intensity scales with the real
                count per cell (0/1/2/3+), never a fabricated gradient. */}
            <div className="pt-3 border-t border-[var(--oic-border)] overflow-x-auto">
              <table className="w-full text-[10px] border-separate border-spacing-1">
                <thead>
                  <tr className="text-[var(--oic-text-muted)] uppercase tracking-wider">
                    <th className="text-left font-bold pb-1">Signal type</th>
                    <th className="text-center font-bold pb-1">Info</th>
                    <th className="text-center font-bold pb-1">Warning</th>
                    <th className="text-center font-bold pb-1">High</th>
                  </tr>
                </thead>
                <tbody>
                  {grid.map((row) => (
                    <tr key={row.type}>
                      <td className="py-1 pr-2 font-semibold text-[var(--oic-text)] capitalize whitespace-nowrap">{row.type.replace(/_/g, " ")}</td>
                      <td className="p-0.5">
                        <span className={cn("flex h-6 w-full items-center justify-center rounded font-bold tabular-nums", heatCellClass("info", row.info))}>{row.info || "—"}</span>
                      </td>
                      <td className="p-0.5">
                        <span className={cn("flex h-6 w-full items-center justify-center rounded font-bold tabular-nums", heatCellClass("warning", row.warning))}>{row.warning || "—"}</span>
                      </td>
                      <td className="p-0.5">
                        <span className={cn("flex h-6 w-full items-center justify-center rounded font-bold tabular-nums", heatCellClass("high", row.high))}>{row.high || "—"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>
      </FocusTarget>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel>
          <SectionRule icon={History}>Status History</SectionRule>
          {statusHistory.length === 0 ? (
            <p className="text-xs text-[var(--oic-text-muted)]">No operational status changes are on file for this organization.</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {statusHistory.map((h, i) => (
                <div key={i} className="text-xs text-[var(--oic-text-muted)] border-b border-[var(--oic-border)] pb-1.5">
                  <span className="font-bold text-[var(--oic-text)]">{h.previousStatus ?? "—"} → {h.newStatus}</span>
                  <div className="text-[var(--oic-text-muted)]">{h.createdAt ? new Date(h.createdAt).toLocaleDateString() : "—"}{h.reason ? ` — ${h.reason}` : ""}</div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <SectionRule icon={MessageSquareWarning}>Complaint &amp; Feedback Analysis</SectionRule>
          {totalFeedback === 0 ? (
            <p className="text-xs text-[var(--oic-text-muted)]">No citizen feedback has been submitted for this organization yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 items-center">
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={feedbackSlices} dataKey="value" nameKey="name" innerRadius={28} outerRadius={48} paddingAngle={2}>
                      {feedbackSlices.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} stroke="var(--oic-card)" strokeWidth={1} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: "var(--oic-card)", border: "1px solid var(--oic-border)", borderRadius: 8, fontSize: 11, color: "var(--oic-text)" }}
                      formatter={(value: number, name: string) => [value, name]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--oic-text-muted)]">Negative reports</span>
                  <span className="font-bold text-[var(--oic-text)]">{negativeFeedback} of {totalFeedback}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {feedbackSlices.map((slice) => (
                    <Badge key={slice.name} variant="outline" className="text-[9px] border-[var(--oic-border)] text-[var(--oic-text-muted)] capitalize gap-1">
                      <span className="h-1.5 w-1.5 rounded-full inline-block" style={{ backgroundColor: slice.color }} />
                      {slice.name}: {slice.value}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Panel>
      </div>

      <Panel>
        <SectionRule icon={Bell}>Jurisdiction-Wide Change Intelligence</SectionRule>
        {changeIntelligence.length === 0 ? (
          <p className="text-xs text-[var(--oic-text-muted)]">No jurisdiction-wide regulatory or environmental changes recorded recently.</p>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {changeIntelligence.map((c, i) => (
              <div key={i} className="text-xs text-[var(--oic-text-muted)] border-b border-[var(--oic-border)] pb-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--oic-text)]">{c.changeType}</span>
                  <Badge className={cn("text-[9px] shrink-0 ml-2 border", c.impact === "critical" ? "bg-red-500/15 text-red-700 border-red-500/30" : "bg-amber-500/15 text-amber-700 border-amber-500/30")}>{c.impact}</Badge>
                </div>
                <p className="text-[var(--oic-text-muted)]">{c.description}</p>
              </div>
            ))}
          </div>
        )}
        <p className="text-[10px] text-[var(--oic-text-muted)] pt-2 border-t border-[var(--oic-border)]">
          This feed is jurisdiction-wide (Kenya), not specific to this organization — HAKI's change-intelligence table has no per-organization linkage yet.
        </p>
      </Panel>
    </div>
  );
}
