/**
 * OIC — Trust, Risk & Health Intelligence.
 *
 * ops.getOrganisationTrustProfile is entity-generic (entityType/entityId,
 * already keyed by opsEntityStatus/opsQualityScores/opsCitizenExperiences/
 * opsSignals/opsChangeIntelligence/opsStatusHistory across the whole ops_*
 * layer) -- it was never actually government-only, it just had never been
 * called with entityType="business_profile" before. No new backend
 * capability was needed here, only this frontend connection.
 *
 * Every section is honest: a real score/trend/count where evidence exists,
 * an explicit "not yet recorded" where it doesn't. statisticalReliability
 * is surfaced directly rather than hidden -- a sparse sample honestly
 * labeled "low reliability" is correct; presenting it as confident is not.
 */
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldCheck, Gauge, Users, History, AlertOctagon, GitCommitHorizontal, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

function SectionCard({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl border-slate-200 bg-white">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-900">{title}</h2>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-slate-400 leading-relaxed">{children}</p>;
}

const RELIABILITY_LABEL: Record<string, string> = {
  insufficient_data: "Insufficient data",
  low: "Low reliability",
  moderate: "Moderate reliability",
  high: "High reliability",
  very_high: "Very high reliability",
};

export function TrustRiskHealthPanel({ organizationId }: { organizationId: number }) {
  const { data, isLoading, isError } = trpc.ops.getOrganisationTrustProfile.useQuery({
    entityType: "business_profile",
    entityId: organizationId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8">
          <p className="text-sm text-slate-500">Trust intelligence isn't available right now — this organization couldn't be resolved.</p>
        </CardContent>
      </Card>
    );
  }

  const { qualityScore, sectorBenchmark, trend, experienceAggregates, outcomeDistribution, recentSignals, changeIntelligence, statusHistory, statisticalReliability } = data;
  const totalExp = Number(experienceAggregates?.totalExperiences ?? 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quality / Trust score */}
        <SectionCard icon={ShieldCheck} title="Trust Score">
          {qualityScore == null ? (
            <EmptyNote>No trust/quality score has been recorded for this organization yet.</EmptyNote>
          ) : (
            <div className="space-y-1">
              <div className="text-3xl font-black text-slate-900">{Number(qualityScore.score).toFixed(0)}</div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">out of 100</div>
              {sectorBenchmark?.sectorEntityCount && Number(sectorBenchmark.sectorEntityCount) > 0 && sectorBenchmark.sectorAvgScore != null && (
                <p className="text-xs text-slate-500 pt-1">
                  Sector average: <span className="font-bold text-slate-700">{Number(sectorBenchmark.sectorAvgScore).toFixed(0)}</span>{" "}
                  across {sectorBenchmark.sectorEntityCount} scored organization(s)
                </p>
              )}
            </div>
          )}
        </SectionCard>

        {/* Performance trend */}
        <SectionCard icon={Gauge} title="Performance Trend">
          {trend.direction === "insufficient_data" ? (
            <EmptyNote>Not enough recorded service-performance history to compute a trend yet.</EmptyNote>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                {trend.direction === "improving" && <TrendingUp className="w-4 h-4 text-emerald-500" />}
                {trend.direction === "declining" && <TrendingDown className="w-4 h-4 text-red-500" />}
                {trend.direction === "stable" && <Minus className="w-4 h-4 text-slate-400" />}
                <span className="text-sm font-black text-slate-900 capitalize">{trend.direction}</span>
              </div>
              {trend.recentCompletionRate != null && (
                <p className="text-xs text-slate-500">
                  Recent completion rate: <span className="font-bold text-slate-700">{Number(trend.recentCompletionRate).toFixed(0)}%</span>
                </p>
              )}
            </div>
          )}
        </SectionCard>

        {/* Statistical reliability -- honest confidence disclosure */}
        <SectionCard icon={Gauge} title="Evidence Reliability">
          <Badge className={cn(
            "text-[10px] font-bold uppercase tracking-wider border",
            statisticalReliability === "insufficient_data" ? "bg-slate-100 text-slate-500 border-slate-200"
            : statisticalReliability === "low" ? "bg-amber-50 text-amber-700 border-amber-200"
            : "bg-emerald-50 text-emerald-700 border-emerald-200"
          )}>
            {RELIABILITY_LABEL[statisticalReliability] ?? statisticalReliability}
          </Badge>
          <p className="text-xs text-slate-400 pt-2">Based on {totalExp} recorded citizen experience(s). Every figure on this screen carries this same confidence level.</p>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Citizen experience aggregates */}
        <SectionCard icon={Users} title="Citizen Experience">
          {totalExp === 0 ? (
            <EmptyNote>No citizen experience telemetry has been recorded for this organization yet.</EmptyNote>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-xl font-black text-slate-900">{totalExp}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Experiences</div>
                </div>
                <div>
                  <div className="text-xl font-black text-slate-900">{experienceAggregates?.avgSatisfaction != null ? Number(experienceAggregates.avgSatisfaction).toFixed(0) : "—"}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Avg satisfaction</div>
                </div>
                <div>
                  <div className="text-xl font-black text-slate-900">{Number(experienceAggregates?.integrityAlerts ?? 0)}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Integrity alerts</div>
                </div>
              </div>
              {outcomeDistribution.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {outcomeDistribution.map((o) => (
                    <Badge key={o.outcomeType} variant="outline" className="text-[9px] border-slate-200 text-slate-500 capitalize">
                      {o.outcomeType?.replace(/_/g, " ")}: {Number(o.count)}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </SectionCard>

        {/* Recent signals */}
        <SectionCard icon={AlertOctagon} title="Recent Signals (30 days)">
          {recentSignals.length === 0 ? (
            <EmptyNote>No signals have been reported for this organization in the last 30 days.</EmptyNote>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {recentSignals.map((s) => (
                <div key={s.id} className="text-xs text-slate-600 border-b border-slate-100 pb-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold truncate text-slate-800">{s.title}</span>
                    <Badge className={cn("text-[9px] shrink-0 ml-2", (s.severity === "critical" || s.severity === "emergency") ? "bg-red-50 text-red-700 border border-red-200" : "bg-amber-50 text-amber-700 border border-amber-200")}>
                      {s.severity}
                    </Badge>
                  </div>
                  <div className="text-slate-400">{s.reviewStatus ?? "pending review"}</div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Status history */}
        <SectionCard icon={History} title="Status History">
          {statusHistory.length === 0 ? (
            <EmptyNote>No operational status changes are on record for this organization.</EmptyNote>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {statusHistory.map((h, i) => (
                <div key={i} className="text-xs text-slate-600 border-b border-slate-100 pb-1.5">
                  <span className="font-bold text-slate-800">{h.previousStatus ?? "—"}</span> → <span className="font-bold text-slate-800">{h.newStatus}</span>
                  {h.reason && <div className="text-slate-400">{h.reason}</div>}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Jurisdiction-wide change intelligence -- not entity-scoped in the schema */}
        <SectionCard icon={GitCommitHorizontal} title="Jurisdiction Change Feed (180 days)">
          {changeIntelligence.length === 0 ? (
            <EmptyNote>No jurisdiction-wide regulatory/operational changes are on record.</EmptyNote>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {changeIntelligence.map((c, i) => (
                <div key={i} className="text-xs text-slate-600 border-b border-slate-100 pb-1.5">
                  <span className="font-bold text-slate-800 capitalize">{c.changeType?.replace(/_/g, " ")}</span>
                  {c.description && <div className="text-slate-400">{c.description}</div>}
                </div>
              ))}
            </div>
          )}
          <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-100">
            Kenya-wide feed, not scoped to this organization specifically — ops_change_intelligence has no per-entity linkage in production.
          </p>
        </SectionCard>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        No simulated data is shown here. Every figure above is real recorded telemetry — sections without recorded data say so explicitly.
      </p>
    </div>
  );
}
