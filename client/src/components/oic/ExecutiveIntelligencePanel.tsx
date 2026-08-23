/**
 * OIC — Executive Intelligence.
 *
 * Assembles real signals from Services & Operations (ops.getMyOrganizationOperations)
 * and Trust (ops.getOrganisationTrustProfile) into one operating picture.
 * Deliberately does NOT compute a single blended "score" -- there is no
 * disclosed, defensible methodology for weighting trust vs. operations vs.
 * bottlenecks into one number, and presenting an undisclosed blend would be
 * exactly the fabrication this platform refuses to do. Instead: real
 * numbers side by side, and a real, evidence-derived "what needs attention"
 * list built only from things that are actually true (open bottlenecks,
 * unreviewed signals, a declining trend) -- never a generic suggestion.
 */
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Gauge, ShieldCheck, Package, AlertTriangle, TrendingUp, TrendingDown, Minus, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

function Metric({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div>
      <div className="text-2xl font-black text-slate-900">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-slate-400">{label}</div>
      {sub && <div className="text-[10px] text-slate-400">{sub}</div>}
    </div>
  );
}

export function ExecutiveIntelligencePanel({ organizationId, organizationSlug }: { organizationId: number; organizationSlug: string }) {
  const ops = trpc.ops.getMyOrganizationOperations.useQuery({ organizationSlug });
  const trust = trpc.ops.getOrganisationTrustProfile.useQuery({ entityType: "business_profile", entityId: organizationId });

  if (ops.isLoading || trust.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!ops.data || !trust.data) {
    return (
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8">
          <p className="text-sm text-slate-500">Executive intelligence isn't available right now — this organization couldn't be resolved.</p>
        </CardContent>
      </Card>
    );
  }

  const { offeringLandscape, geographicOperations, operationalStatus, bottlenecks, insights } = ops.data;
  const { qualityScore, trend, recentSignals, statisticalReliability } = trust.data;

  // Real, evidence-derived attention items only -- each one traces to an
  // actual row that exists, never a generic "consider doing X" suggestion.
  const attentionItems: Array<{ label: string; tone: "critical" | "warning" }> = [];
  if (bottlenecks.total > 0) {
    attentionItems.push({ label: `${bottlenecks.total} open operational bottleneck(s)`, tone: "warning" });
  }
  const unreviewedSignals = recentSignals.filter((s) => s.reviewStatus === "pending" || !s.reviewStatus).length;
  if (unreviewedSignals > 0) {
    attentionItems.push({ label: `${unreviewedSignals} unreviewed trust signal(s) in the last 30 days`, tone: "warning" });
  }
  if (trend.direction === "declining") {
    attentionItems.push({ label: "Service completion rate is declining vs. the prior period", tone: "critical" });
  }
  if (operationalStatus.dataStatus === "observed" && operationalStatus.status?.operationalStatus && operationalStatus.status.operationalStatus !== "open" && operationalStatus.status.operationalStatus !== "operational") {
    attentionItems.push({ label: `Operational status is currently "${operationalStatus.status.operationalStatus}"`, tone: "critical" });
  }

  return (
    <div className="space-y-4">
      {/* Real numbers, side by side -- no invented composite */}
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <Metric label="Trust score" value={qualityScore != null ? Number(qualityScore.score).toFixed(0) : "—"} sub={qualityScore == null ? "Not yet scored" : "out of 100"} />
            <Metric label="Services & products" value={offeringLandscape.total} sub={`${geographicOperations.total} location(s) on file`} />
            <Metric label="Open bottlenecks" value={bottlenecks.total} sub={bottlenecks.total > 0 ? "needs attention" : "none recorded"} />
            <Metric
              label="Performance trend"
              value={
                <span className="inline-flex items-center gap-1 text-xl">
                  {trend.direction === "improving" && <TrendingUp className="w-5 h-5 text-emerald-500" />}
                  {trend.direction === "declining" && <TrendingDown className="w-5 h-5 text-red-500" />}
                  {(trend.direction === "stable" || trend.direction === "insufficient_data") && <Minus className="w-5 h-5 text-slate-400" />}
                  <span className="capitalize">{trend.direction.replace("_", " ")}</span>
                </span>
              }
            />
          </div>
          <p className="text-[10px] text-slate-400 pt-4 border-t border-slate-100 mt-4">
            These are shown separately, not combined into one score — HAKI does not have a disclosed, defensible way to weigh trust against operations against bottlenecks into a single number yet. Evidence reliability: {statisticalReliability.replace("_", " ")}.
          </p>
        </CardContent>
      </Card>

      {/* What needs attention -- only real, traceable items */}
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-900">What Needs Attention</h2>
          </div>
          {attentionItems.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Nothing flagged right now — no open bottlenecks, no unreviewed signals, and performance isn't declining.
            </div>
          ) : (
            <ul className="space-y-1.5">
              {attentionItems.map((item, i) => (
                <li key={i} className="text-sm text-slate-700 flex items-center gap-2">
                  <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", item.tone === "critical" ? "bg-red-500" : "bg-amber-500")} />
                  {item.label}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Operational insights, reused from Services & Operations */}
      {insights.length > 0 && (
        <Card className="rounded-2xl border" style={{ borderColor: "var(--oic-primary)", backgroundColor: "color-mix(in srgb, var(--oic-primary) 6%, white)" }}>
          <CardContent className="p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
              <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--oic-primary)" }}>Operating Picture</h2>
            </div>
            <ul className="space-y-1.5">
              {insights.map((insight, i) => (
                <li key={i} className="text-sm text-slate-700 leading-relaxed flex gap-2">
                  <span style={{ color: "var(--oic-primary)" }}>•</span>
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <Package className="h-4 w-4 text-slate-400" />
          <p className="text-xs text-slate-500">Full service, location, and citizen-feedback detail is on the <span className="font-bold text-slate-700">Services & Operations</span> screen.</p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <ShieldCheck className="h-4 w-4 text-slate-400" />
          <p className="text-xs text-slate-500">Full trust, signal, and change-history detail is on the <span className="font-bold text-slate-700">Trust, Risk & Health</span> screen.</p>
        </div>
      </div>
    </div>
  );
}
