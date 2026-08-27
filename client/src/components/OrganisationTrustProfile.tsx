/**
 * OrganisationTrustProfile — Trust Infrastructure: Sprint 01
 *
 * Renders the full Trust Profile for a CKM organisation by aggregating
 * OPS intelligence from ops_entity_status, ops_quality_scores,
 * ops_service_performance, ops_citizen_experiences, ops_signals,
 * ops_change_intelligence, and ops_status_history.
 *
 * ARCHITECTURE COMPLIANCE:
 * - Reads from OPS tables only via ops.getOrganisationTrustProfile tRPC procedure
 * - No hardcoded institution logic
 * - No direct database access
 * - No schema modifications
 * - Stateless presentation component consuming tRPC output
 */

import {
  ShieldCheck, ShieldAlert, ShieldX, TrendingUp, TrendingDown,
  Minus, AlertTriangle, CheckCircle, Info, Clock, Users,
  BarChart2, Activity, Star, Zap, Eye, RefreshCw, HelpCircle,
} from "lucide-react";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import { trpc } from "../lib/trpc";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TrustProfileProps {
  /** The canonical organizations.id — works for a business, institution, or
   * government/regulatory body alike. The component resolves internally to
   * whichever (entityType, entityId) OPS identity that organization has, if
   * any — the caller never needs to know that convention. */
  organizationId: number;
  entityName: string;
  slug?: string;
}

// ─── Honest Assessment States ─────────────────────────────────────────────────
// Absence of evidence is never treated as evidence of low trust. These four
// states are mutually exclusive and must never be conflated: a real
// technical failure ("unavailable") looks and reads differently from "this
// organization genuinely has no assessment yet" (not_yet_assessed), which in
// turn is distinct from "some evidence exists but not enough for a full
// picture" (limited_evidence).
function NotYetAssessedState({ entityName }: { entityName: string }) {
  return (
    <Card className="border-slate-200 bg-slate-50">
      <CardContent className="pt-6 text-center">
        <HelpCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm text-slate-700 font-medium">Trust assessment not yet available</p>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          HAKI Navigator hasn't yet collected enough operational or citizen-reported evidence to assess {entityName}.
          This is not a low score — it means no assessment has been made yet.
        </p>
      </CardContent>
    </Card>
  );
}

function UnavailableState({ reason }: { reason?: string }) {
  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardContent className="pt-6 text-center">
        <AlertTriangle className="w-8 h-8 text-orange-400 mx-auto mb-2" />
        <p className="text-sm text-orange-700 font-medium">Trust Profile Unavailable</p>
        <p className="text-xs text-orange-500 mt-1">
          {reason === "no_organization_profile"
            ? "This organization could not be identified for a trust assessment."
            : "The trust assessment service is temporarily unavailable. Please try again shortly."}
        </p>
      </CardContent>
    </Card>
  );
}

function LimitedEvidenceBanner() {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
      <Info className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
      <p className="text-xs text-amber-800 leading-5">
        <span className="font-semibold">Limited evidence.</span> What's shown below is genuinely on file, but there
        isn't yet enough data for a full assessment — treat it as an early signal, not a final judgement.
      </p>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtScore(val: unknown): string {
  const n = parseFloat(String(val ?? ""));
  return isNaN(n) ? "—" : n.toFixed(0);
}

function fmtFloat(val: unknown, decimals = 1): string {
  const n = parseFloat(String(val ?? ""));
  return isNaN(n) ? "—" : n.toFixed(decimals);
}

function fmtInt(val: unknown): string {
  const n = parseInt(String(val ?? ""), 10);
  return isNaN(n) ? "0" : n.toLocaleString();
}

function fmtDate(val: unknown): string {
  if (!val) return "—";
  try {
    return new Date(String(val)).toLocaleDateString("en-KE", {
      day: "numeric", month: "short", year: "numeric",
    });
  } catch {
    return "—";
  }
}

// ─── Operational Status Badge ─────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  operational:       { label: "Operational",       color: "bg-green-100 text-green-800 border-green-200",  icon: CheckCircle },
  degraded:          { label: "Degraded",           color: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: AlertTriangle },
  disrupted:         { label: "Disrupted",          color: "bg-orange-100 text-orange-800 border-orange-200", icon: ShieldAlert },
  suspended:         { label: "Suspended",          color: "bg-red-100 text-red-800 border-red-200",       icon: ShieldX },
  emergency:         { label: "Emergency",          color: "bg-red-200 text-red-900 border-red-300",       icon: ShieldX },
  unknown:           { label: "Status Unknown",     color: "bg-gray-100 text-gray-600 border-gray-200",    icon: Info },
};

function StatusBadge({ status }: { status: string | null | undefined }) {
  const cfg = STATUS_CONFIG[status ?? "unknown"] ?? STATUS_CONFIG["unknown"];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.color}`}>
      <Icon className="w-3.5 h-3.5" />
      {cfg.label}
    </span>
  );
}

// ─── Score Ring ───────────────────────────────────────────────────────────────

function ScoreRing({ score, label, size = "md" }: { score: number | null | undefined; label: string; size?: "sm" | "md" | "lg" }) {
  const val = score ?? 0;
  const color = val >= 75 ? "text-green-600" : val >= 50 ? "text-yellow-600" : "text-red-500";
  const ring  = val >= 75 ? "stroke-green-500" : val >= 50 ? "stroke-yellow-500" : "stroke-red-400";
  const sizes = { sm: { w: 56, r: 22, sw: 4, fs: "text-sm" }, md: { w: 72, r: 28, sw: 5, fs: "text-base" }, lg: { w: 96, r: 38, sw: 6, fs: "text-xl" } };
  const { w, r, sw, fs } = sizes[size];
  const circ = 2 * Math.PI * r;
  const dash = (val / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: w, height: w }}>
        <svg width={w} height={w} viewBox={`0 0 ${w} ${w}`} className="-rotate-90">
          <circle cx={w / 2} cy={w / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={sw} />
          <circle
            cx={w / 2} cy={w / 2} r={r} fill="none"
            className={ring} strokeWidth={sw}
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
          />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center font-bold ${color} ${fs}`}>
          {score !== null && score !== undefined ? Math.round(val) : "—"}
        </span>
      </div>
      <span className="text-xs text-gray-500 text-center leading-tight">{label}</span>
    </div>
  );
}

// ─── Trend Indicator ──────────────────────────────────────────────────────────

function TrendIndicator({ direction }: { direction: string }) {
  if (direction === "improving")
    return <span className="inline-flex items-center gap-1 text-green-600 text-xs font-medium"><TrendingUp className="w-3.5 h-3.5" />Improving</span>;
  if (direction === "declining")
    return <span className="inline-flex items-center gap-1 text-red-500 text-xs font-medium"><TrendingDown className="w-3.5 h-3.5" />Declining</span>;
  if (direction === "stable")
    return <span className="inline-flex items-center gap-1 text-gray-500 text-xs font-medium"><Minus className="w-3.5 h-3.5" />Stable</span>;
  return <span className="text-xs text-gray-400">Insufficient data</span>;
}

// ─── Reliability Badge ────────────────────────────────────────────────────────

function ReliabilityBadge({ reliability }: { reliability: string }) {
  const cfg: Record<string, { label: string; color: string }> = {
    very_high:          { label: "Very High Confidence", color: "bg-green-100 text-green-700" },
    high:               { label: "High Confidence",      color: "bg-blue-100 text-blue-700" },
    moderate:           { label: "Moderate Confidence",  color: "bg-yellow-100 text-yellow-700" },
    low:                { label: "Low Confidence",       color: "bg-orange-100 text-orange-700" },
    insufficient_data:  { label: "Insufficient Data",    color: "bg-gray-100 text-gray-500" },
  };
  const c = cfg[reliability] ?? cfg["insufficient_data"];
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.color}`}>{c.label}</span>;
}

// ─── Severity Dot ─────────────────────────────────────────────────────────────

function SeverityDot({ severity }: { severity: string }) {
  const colors: Record<string, string> = {
    emergency: "bg-red-600",
    critical:  "bg-red-400",
    warning:   "bg-yellow-400",
    info:      "bg-blue-400",
  };
  return <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${colors[severity] ?? "bg-gray-300"}`} />;
}

// ─── Quality Dimension Bar ────────────────────────────────────────────────────

function QualityBar({ label, value, benchmark }: { label: string; value: number | null | undefined; benchmark?: number | null }) {
  const val = parseFloat(String(value ?? 0));
  const bm  = benchmark != null ? parseFloat(String(benchmark)) : null;
  const color = val >= 75 ? "bg-green-500" : val >= 50 ? "bg-yellow-400" : "bg-red-400";
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-600">{label}</span>
        <div className="flex items-center gap-2">
          {bm !== null && (
            <span className="text-xs text-gray-400">Sector avg: {Math.round(bm)}</span>
          )}
          <span className="text-xs font-semibold text-gray-800">{Math.round(val)}</span>
        </div>
      </div>
      <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(val, 100)}%` }} />
        {bm !== null && (
          <div
            className="absolute top-0 h-full w-0.5 bg-gray-400"
            style={{ left: `${Math.min(bm, 100)}%` }}
          />
        )}
      </div>
    </div>
  );
}

// ─── Outcome Type Label ───────────────────────────────────────────────────────

const OUTCOME_LABELS: Record<string, { label: string; positive: boolean }> = {
  journey_completed:             { label: "Completed",              positive: true },
  journey_abandoned:             { label: "Abandoned",              positive: false },
  delay_encountered:             { label: "Delay Encountered",      positive: false },
  requirement_inconsistency:     { label: "Inconsistent Requirements", positive: false },
  broker_pressure:               { label: "Broker Pressure",        positive: false },
  unofficial_payment_request:    { label: "Unofficial Payment",     positive: false },
  poor_accessibility:            { label: "Poor Accessibility",     positive: false },
  positive_experience:           { label: "Positive Experience",    positive: true },
  exceptional_service:           { label: "Exceptional Service",    positive: true },
  missing_information:           { label: "Missing Information",    positive: false },
  broken_workflow:               { label: "Broken Workflow",        positive: false },
  confusing_guidance:            { label: "Confusing Guidance",     positive: false },
  navigation_issue:              { label: "Navigation Issue",       positive: false },
  support_request:               { label: "Support Request",        positive: false },
  emergency_outcome:             { label: "Emergency Outcome",      positive: false },
};

// ─── Main Component ───────────────────────────────────────────────────────────

export function OrganisationTrustProfile({ organizationId, entityName, slug }: TrustProfileProps) {
  const { data, isLoading, error } = trpc.ops.getTrustProfileForOrganization.useQuery(
    { organizationId },
    { staleTime: 5 * 60 * 1000 }
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return <UnavailableState />;
  }

  if (data.assessmentStatus === "unavailable") {
    return <UnavailableState reason={(data as any).unavailableReason} />;
  }

  if (data.assessmentStatus === "not_yet_assessed") {
    return <NotYetAssessedState entityName={entityName} />;
  }

  const {
    status, qualityScore, sectorBenchmark, performanceHistory,
    trend, experienceAggregates, outcomeDistribution,
    recentSignals, changeIntelligence, statusHistory,
    statisticalReliability, generatedAt, assessmentStatus, organizationKind,
  } = data as NonNullable<typeof data> & {
    status: any; qualityScore: any; sectorBenchmark: any; performanceHistory: any[];
    trend: any; experienceAggregates: any; outcomeDistribution: any[];
    recentSignals: any[]; changeIntelligence: any[]; statusHistory: any[];
    statisticalReliability: string; generatedAt: string; assessmentStatus: string;
    organizationKind?: string;
  };

  const totalExp = parseInt(String(experienceAggregates?.totalExperiences ?? "0"), 10);
  const completions = parseInt(String(experienceAggregates?.completions ?? "0"), 10);
  const abandonments = parseInt(String(experienceAggregates?.abandonments ?? "0"), 10);
  const integrityAlerts = parseInt(String(experienceAggregates?.integrityAlerts ?? "0"), 10);
  const completionRate = totalExp > 0 ? ((completions / totalExp) * 100).toFixed(0) : null;

  return (
    <div className="space-y-5">

      {assessmentStatus === "limited_evidence" && <LimitedEvidenceBanner />}

      {/* ── Header: Status + Reliability ─────────────────────────────────── */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                Trust Profile
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">{entityName}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <StatusBadge status={status?.operationalStatus} />
              <ReliabilityBadge reliability={statisticalReliability} />
            </div>
          </div>

          {status?.statusMessage && (
            <div className="mt-3 p-2.5 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-700">
              {status.statusMessage}
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="p-2 bg-gray-50 rounded-lg">
              <p className="text-lg font-bold text-gray-900">{fmtScore(status?.availabilityScore ?? null)}<span className="text-xs text-gray-400">/100</span></p>
              <p className="text-xs text-gray-500 mt-0.5">Availability</p>
            </div>
            <div className="p-2 bg-gray-50 rounded-lg">
              <p className="text-lg font-bold text-gray-900">{fmtScore(status?.operationalConfidence ?? null)}<span className="text-xs text-gray-400">/100</span></p>
              <p className="text-xs text-gray-500 mt-0.5">Confidence</p>
            </div>
            <div className="p-2 bg-gray-50 rounded-lg">
              <p className="text-lg font-bold text-gray-900">{status?.estimatedWaitMinutes ? `${status.estimatedWaitMinutes}m` : "—"}</p>
              <p className="text-xs text-gray-500 mt-0.5">Est. Wait</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Quality Scores ────────────────────────────────────────────────── */}
      {qualityScore && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500" />
              Quality Intelligence
              <TrendIndicator direction={trend?.direction ?? "insufficient_data"} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center">
              <ScoreRing score={qualityScore.overallOpsScore} label="Overall Score" size="lg" />
            </div>
            <div className="space-y-2.5">
              <QualityBar label="Information Quality"  value={qualityScore.informationQuality}  benchmark={sectorBenchmark?.sectorAvgInfoQuality} />
              <QualityBar label="Service Quality"      value={qualityScore.serviceQuality}      benchmark={sectorBenchmark?.sectorAvgServiceQuality} />
              <QualityBar label="Timeliness"           value={qualityScore.timeliness}          benchmark={sectorBenchmark?.sectorAvgTimeliness} />
              <QualityBar label="Responsiveness"       value={qualityScore.responsiveness}      benchmark={sectorBenchmark?.sectorAvgResponsiveness} />
              <QualityBar label="Accessibility"        value={qualityScore.accessibilityQuality} />
              <QualityBar label="Consistency"          value={qualityScore.consistency} />
            </div>
            {sectorBenchmark?.sectorEntityCount && (
              <p className="text-xs text-gray-400 text-center">
                Compared against {fmtInt(sectorBenchmark.sectorEntityCount)} organisations in this sector. Vertical bar = sector average.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Citizen Experience ────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-500" />
            Citizen Experience
          </CardTitle>
        </CardHeader>
        <CardContent>
          {totalExp === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">No citizen experience data collected yet.</p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-green-50 rounded-lg text-center">
                  <p className="text-xl font-bold text-green-700">{completionRate ?? "—"}%</p>
                  <p className="text-xs text-green-600 mt-0.5">Completion Rate</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg text-center">
                  <p className="text-xl font-bold text-blue-700">{fmtFloat(experienceAggregates?.avgSatisfaction)}<span className="text-sm">/5</span></p>
                  <p className="text-xs text-blue-600 mt-0.5">Avg Satisfaction</p>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg text-center">
                  <p className="text-xl font-bold text-orange-700">{fmtFloat(experienceAggregates?.avgEffort)}<span className="text-sm">/5</span></p>
                  <p className="text-xs text-orange-600 mt-0.5">Effort Score</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg text-center">
                  <p className="text-xl font-bold text-gray-700">{fmtInt(totalExp)}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Total Experiences</p>
                </div>
              </div>

              {integrityAlerts > 0 && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <ShieldAlert className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <p className="text-xs text-red-700 font-medium">
                    {integrityAlerts} integrity alert{integrityAlerts !== 1 ? "s" : ""} reported (broker pressure or unofficial payment requests)
                  </p>
                </div>
              )}

              {outcomeDistribution.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-600 mb-2">Outcome Distribution (last 90 days)</p>
                  <div className="space-y-1.5">
                    {outcomeDistribution.slice(0, 8).map((o: any) => {
                      const cfg = OUTCOME_LABELS[o.outcomeType] ?? { label: o.outcomeType, positive: false };
                      return (
                        <div key={o.outcomeType} className="flex items-center justify-between">
                          <span className={`text-xs ${cfg.positive ? "text-green-700" : "text-gray-600"}`}>{cfg.label}</span>
                          <span className="text-xs font-semibold text-gray-800">{fmtInt(o.count)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Performance History ───────────────────────────────────────────── */}
      {performanceHistory.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-blue-500" />
              Service Performance History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-400 border-b">
                    <th className="text-left pb-2 font-medium">Period</th>
                    <th className="text-right pb-2 font-medium">Completion</th>
                    <th className="text-right pb-2 font-medium">Median Days</th>
                    <th className="text-right pb-2 font-medium">Requests</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {performanceHistory.slice(0, 6).map((p: any) => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="py-1.5 text-gray-600">{p.periodStart ? String(p.periodStart).slice(0, 7) : "—"}</td>
                      <td className="py-1.5 text-right">
                        <span className={`font-semibold ${parseFloat(p.completionRatePct) >= 75 ? "text-green-600" : parseFloat(p.completionRatePct) >= 50 ? "text-yellow-600" : "text-red-500"}`}>
                          {p.completionRatePct ? `${parseFloat(p.completionRatePct).toFixed(0)}%` : "—"}
                        </span>
                      </td>
                      <td className="py-1.5 text-right text-gray-600">{p.actualMedianDays ?? "—"}</td>
                      <td className="py-1.5 text-right text-gray-600">{fmtInt(p.totalRequests)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Recent Signals ────────────────────────────────────────────────── */}
      {recentSignals.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-orange-500" />
              Recent Signals (30 days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentSignals.map((sig: any) => (
                <div key={sig.id} className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-lg">
                  <SeverityDot severity={sig.severity} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-800 truncate">{sig.signalTitle || sig.signalCategory}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{fmtDate(sig.observedAt)}</p>
                  </div>
                  <Badge variant="outline" className="text-xs flex-shrink-0 capitalize">{sig.resolutionStatus}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Change Intelligence ───────────────────────────────────────────── */}
      {changeIntelligence.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-indigo-500" />
              Change Intelligence (6 months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {changeIntelligence.map((c: any, i: number) => (
                <div key={i} className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-lg">
                  <SeverityDot severity={c.severity} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-800 capitalize">{c.changeType?.replace(/_/g, " ")}</p>
                    {c.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{c.description}</p>}
                    <p className="text-xs text-gray-400 mt-0.5">{fmtDate(c.detectedAt)}</p>
                  </div>
                  <Badge variant="outline" className="text-xs flex-shrink-0 capitalize">{c.reviewStatus?.replace(/_/g, " ")}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Status History ────────────────────────────────────────────────── */}
      {statusHistory.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              Status History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {statusHistory.map((h: any, i: number) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="text-gray-400 flex-shrink-0">{fmtDate(h.createdAt)}</span>
                  <span className="text-gray-400">→</span>
                  <StatusBadge status={h.newStatus} />
                  {h.reason && <span className="text-gray-400 truncate">{h.reason}</span>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Dashboard Link ────────────────────────────────────────────── */}
      {/* The deeper sector dashboard (TrustIntelligenceDashboardPage) only
          resolves ckm_organisations identities today -- only offer it for
          government/regulatory organizations until it's generalized too. */}
      {slug && organizationKind === "government" && (
        <div className="flex justify-center">
          <a
            href={`/trust/organisations/${slug}/dashboard`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <BarChart2 className="w-4 h-4" />
            View Full Trust Intelligence Dashboard
          </a>
        </div>
      )}

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between text-xs text-gray-400 px-1">
        <span className="flex items-center gap-1">
          <Eye className="w-3 h-3" />
          Trust Profile generated from {fmtInt(totalExp)} citizen experiences
        </span>
        <span>Updated {fmtDate(generatedAt)}</span>
      </div>

    </div>
  );
}
