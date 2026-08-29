/**
 * OpsEntityPanel — Full operational intelligence panel for any CKM entity.
 * Embeds into OrganisationDetail, WorkflowDetail, etc.
 * Shows: status, wait times, performance trends, experience summary,
 *        recommendations, advisories, and a signal submission form.
 *
 * DESIGN PRINCIPLE: Operational intelligence enriches citizen decisions.
 * It NEVER replaces or modifies official CKM knowledge.
 * Every insight shows its confidence score and data freshness.
 */

import { useState } from "react";
import { trpc } from "../lib/trpc";
import { OpsStatusBadge } from "./OpsStatusBadge";
import { OUTCOME_SENTIMENT, type OpsCitizenOutcome } from "../../../shared/ops";
import {
  Clock, Users, TrendingUp, TrendingDown, AlertTriangle,
  CheckCircle, Star, MessageSquare, MapPin, Zap, Shield,
  ChevronDown, ChevronUp, Send, Info,
} from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { cn } from "../lib/utils";
import { useToast } from "../hooks/use-toast";
import { InteractiveRow } from "./InteractiveRow";

interface OpsEntityPanelProps {
  entityType:  string;
  entityId:    number;
  entitySlug?: string;
  entityName:  string;
  compact?:    boolean;
}

const OUTCOME_LABELS: Record<OpsCitizenOutcome, string> = {
  journey_completed:          "Completed",
  journey_abandoned:          "Abandoned",
  delay_encountered:          "Delay",
  requirement_inconsistency:  "Inconsistent Requirements",
  broker_pressure:            "Broker Pressure",
  unofficial_payment_request: "Unofficial Payment",
  poor_accessibility:         "Poor Accessibility",
  positive_experience:        "Positive Experience",
  exceptional_service:        "Exceptional Service",
  missing_information:        "Missing Information",
  broken_workflow:            "Broken Workflow",
  confusing_guidance:         "Confusing Guidance",
  navigation_issue:           "Navigation Issue",
  support_request:            "Needed Support",
  emergency_outcome:          "Emergency Outcome",
};

const QUICK_OUTCOMES: OpsCitizenOutcome[] = [
  "journey_completed",
  "delay_encountered",
  "requirement_inconsistency",
  "broker_pressure",
  "unofficial_payment_request",
  "positive_experience",
  "exceptional_service",
  "missing_information",
];

export function OpsEntityPanel({
  entityType,
  entityId,
  entitySlug,
  entityName,
  compact = false,
}: OpsEntityPanelProps) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(!compact);
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedOutcome, setSelectedOutcome] = useState<OpsCitizenOutcome | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [satisfactionScore, setSatisfactionScore] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: status } = trpc.ops.getEntityStatus.useQuery(
    { entityType, entityId },
    { staleTime: 2 * 60 * 1000 }
  );

  const { data: experienceSummary } = trpc.ops.getExperienceSummary.useQuery(
    { entityType, entityId },
    { staleTime: 5 * 60 * 1000 }
  );

  // ops_recommendations has no entity-context columns in production (see
  // MASTER/10 ops/pcp reconciliation) — this was never a working entity-scoped
  // filter against real data. Reconnected to the jurisdiction-wide feed the
  // schema actually supports.
  const { data: recommendations } = trpc.ops.getRecommendations.useQuery(
    { limit: 3 },
    { staleTime: 5 * 60 * 1000 }
  );

  const { data: performance } = trpc.ops.getServicePerformance.useQuery(
    { entityType, entityId, periodType: "monthly", limit: 3 },
    { staleTime: 10 * 60 * 1000 }
  );

  const recordExperience = trpc.ops.recordExperience.useMutation();
  const submitSignal = trpc.ops.submitSignal.useMutation();

  const handleSubmitExperience = async () => {
    if (!selectedOutcome) return;
    setSubmitting(true);
    try {
      await recordExperience.mutateAsync({
        entityType,
        entityId,
        entitySlug,
        outcomeType:      selectedOutcome,
        satisfactionScore: satisfactionScore ?? undefined,
        feedbackText:     feedbackText || undefined,
        consentGiven:     true,
        deviceType:       "mobile",
        networkType:      "online",
      });
      toast({ title: "Thank you for your report", description: "Your experience helps improve guidance for everyone." });
      setReportOpen(false);
      setSelectedOutcome(null);
      setFeedbackText("");
      setSatisfactionScore(null);
    } catch {
      toast({ title: "Could not submit", description: "Please try again.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const latestPerf = (performance as any[])?.[0];
  const completionRate = latestPerf?.completionRatePct;
  const avgDays = latestPerf?.actualMedianDays;
  const officialDays = latestPerf?.officialTimelineDays;

  const totalExperiences = (experienceSummary as any)?.totals?.totalExperiences ?? 0;
  const avgSatisfaction  = (experienceSummary as any)?.totals?.overallSatisfaction;
  const completions      = (experienceSummary as any)?.totals?.completions ?? 0;
  const alerts           = (experienceSummary as any)?.totals?.alerts ?? 0;

  return (
    <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
      {/* Header -- only interactive (and only keyboard-focusable) when compact,
          since that's the only mode where clicking it does anything. */}
      {compact ? (
        <InteractiveRow
          className="flex items-center justify-between px-4 py-3 bg-gray-50 cursor-pointer"
          onActivate={() => setExpanded(e => !e)}
          aria-expanded={expanded}
        >
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-semibold text-gray-800">Live Operational Status</span>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Shield className="w-3 h-3" />
              <span>Citizen-reported intelligence</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <OpsStatusBadge entityType={entityType} entityId={entityId} size="sm" />
            {expanded
              ? <ChevronUp className="w-4 h-4 text-gray-400" />
              : <ChevronDown className="w-4 h-4 text-gray-400" />}
          </div>
        </InteractiveRow>
      ) : (
        <div className="flex items-center justify-between px-4 py-3 bg-gray-50">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-semibold text-gray-800">Live Operational Status</span>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Shield className="w-3 h-3" />
              <span>Citizen-reported intelligence</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <OpsStatusBadge entityType={entityType} entityId={entityId} size="sm" />
          </div>
        </div>
      )}

      {expanded && (
        <div className="p-4 space-y-4">
          {/* Status detail */}
          {status && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {status.estimatedWaitMinutes != null && (
                <div className="bg-amber-50 rounded-lg p-3 text-center">
                  <Clock className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                  <div className="text-lg font-bold text-amber-800">
                    {status.estimatedWaitMinutes < 60
                      ? `${status.estimatedWaitMinutes}m`
                      : `${Math.round(status.estimatedWaitMinutes / 60)}h`}
                  </div>
                  <div className="text-xs text-amber-600">Est. Wait</div>
                </div>
              )}
              {status.availabilityScore != null && (
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <CheckCircle className="w-4 h-4 text-green-600 mx-auto mb-1" />
                  <div className="text-lg font-bold text-green-800">{status.availabilityScore}%</div>
                  <div className="text-xs text-green-600">Availability</div>
                </div>
              )}
              {status.capacityPercent != null && (
                <div className={cn(
                  "rounded-lg p-3 text-center",
                  status.capacityPercent > 80 ? "bg-red-50" : status.capacityPercent > 60 ? "bg-amber-50" : "bg-green-50"
                )}>
                  <Users className={cn(
                    "w-4 h-4 mx-auto mb-1",
                    status.capacityPercent > 80 ? "text-red-600" : status.capacityPercent > 60 ? "text-amber-600" : "text-green-600"
                  )} />
                  <div className={cn(
                    "text-lg font-bold",
                    status.capacityPercent > 80 ? "text-red-800" : status.capacityPercent > 60 ? "text-amber-800" : "text-green-800"
                  )}>{status.capacityPercent}%</div>
                  <div className="text-xs text-gray-500">Capacity</div>
                </div>
              )}
              {status.citizenSatisfaction != null && (
                <div className="bg-blue-50 rounded-lg p-3 text-center">
                  <Star className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                  <div className="text-lg font-bold text-blue-800">
                    {Number(status.citizenSatisfaction).toFixed(1)}
                  </div>
                  <div className="text-xs text-blue-600">Satisfaction</div>
                </div>
              )}
            </div>
          )}

          {/* Advisories */}
          {status?.advisoriesJson && (() => {
            try {
              const advisories = JSON.parse(status.advisoriesJson as string);
              if (!advisories?.length) return null;
              return (
                <div className="space-y-2">
                  {advisories.map((a: any, i: number) => (
                    <div key={i} className={cn(
                      "flex items-start gap-2 rounded-lg px-3 py-2 text-sm border",
                      a.severity === "critical" ? "bg-red-50 border-red-200 text-red-800" :
                      a.severity === "warning"  ? "bg-amber-50 border-amber-200 text-amber-800" :
                                                  "bg-blue-50 border-blue-200 text-blue-800"
                    )}>
                      <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{a.message}</span>
                    </div>
                  ))}
                </div>
              );
            } catch { return null; }
          })()}

          {/* Performance trend */}
          {latestPerf && (
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">
                Service Performance (last 30 days)
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                {completionRate != null && (
                  <div>
                    <div className={cn(
                      "text-base font-bold",
                      completionRate >= 80 ? "text-green-700" : completionRate >= 60 ? "text-amber-700" : "text-red-700"
                    )}>
                      {Number(completionRate).toFixed(0)}%
                    </div>
                    <div className="text-xs text-gray-500">Completion</div>
                  </div>
                )}
                {avgDays != null && (
                  <div>
                    <div className="flex items-center justify-center gap-1">
                      <span className="text-base font-bold text-gray-800">{Number(avgDays).toFixed(0)}d</span>
                      {officialDays && avgDays > officialDays && (
                        <TrendingUp className="w-3 h-3 text-red-500" />
                      )}
                      {officialDays && avgDays <= officialDays && (
                        <TrendingDown className="w-3 h-3 text-green-500" />
                      )}
                    </div>
                    <div className="text-xs text-gray-500">
                      Actual {officialDays ? `(official: ${officialDays}d)` : ""}
                    </div>
                  </div>
                )}
                {latestPerf.sampleSize > 0 && (
                  <div>
                    <div className="text-base font-bold text-gray-800">{latestPerf.sampleSize}</div>
                    <div className="text-xs text-gray-500">Reports</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Experience summary */}
          {totalExperiences > 0 && (
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">
                Citizen Experiences ({totalExperiences} reports)
              </div>
              <div className="flex flex-wrap gap-2">
                {completions > 0 && (
                  <Badge variant="outline" className="text-green-700 border-green-200 bg-green-50 text-xs">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    {completions} completed
                  </Badge>
                )}
                {alerts > 0 && (
                  <Badge variant="outline" className="text-red-700 border-red-200 bg-red-50 text-xs">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    {alerts} concern{alerts !== 1 ? "s" : ""}
                  </Badge>
                )}
                {avgSatisfaction != null && (
                  <Badge variant="outline" className="text-blue-700 border-blue-200 bg-blue-50 text-xs">
                    <Star className="w-3 h-3 mr-1" />
                    {Number(avgSatisfaction).toFixed(1)} / 5
                  </Badge>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                <Shield className="w-3 h-3" />
                All experiences are anonymised. No individuals are identified.
              </p>
            </div>
          )}

          {/* Recommendations */}
          {(recommendations as any[])?.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Recommendations
              </div>
              {(recommendations as any[]).map((rec: any) => (
                <div key={rec.id} className="flex items-start gap-2 bg-blue-50 rounded-lg px-3 py-2 text-sm border border-blue-100">
                  <MapPin className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-blue-800 text-xs">{rec.reason}</p>
                    <p className="text-blue-400 text-xs mt-0.5">
                      {rec.confidenceScore}% confidence
                      {rec.lastVerifiedAt && ` · Verified ${new Date(rec.lastVerifiedAt).toLocaleDateString()}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Report experience */}
          <div className="border-t border-gray-100 pt-3">
            {!reportOpen ? (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-xs text-gray-500 hover:text-gray-700"
                onClick={() => setReportOpen(true)}
              >
                <MessageSquare className="w-3.5 h-3.5 mr-1.5" />
                Report your experience at {entityName}
              </Button>
            ) : (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-gray-700">What happened?</div>
                <div className="flex flex-wrap gap-2">
                  {QUICK_OUTCOMES.map(outcome => (
                    <button
                      key={outcome}
                      onClick={() => setSelectedOutcome(outcome)}
                      className={cn(
                        "px-2.5 py-1 rounded-full text-xs border transition-colors",
                        selectedOutcome === outcome
                          ? OUTCOME_SENTIMENT[outcome] === "positive"
                            ? "bg-green-100 border-green-400 text-green-800"
                            : OUTCOME_SENTIMENT[outcome] === "negative"
                            ? "bg-red-100 border-red-400 text-red-800"
                            : "bg-blue-100 border-blue-400 text-blue-800"
                          : "bg-white border-gray-200 text-gray-600 hover:border-gray-400"
                      )}
                    >
                      {OUTCOME_LABELS[outcome]}
                    </button>
                  ))}
                </div>
                {selectedOutcome && (
                  <>
                    <div>
                      <div className="text-xs text-gray-500 mb-1">How satisfied were you? (optional)</div>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map(n => (
                          <button
                            key={n}
                            onClick={() => setSatisfactionScore(n)}
                            className={cn(
                              "w-8 h-8 rounded-full border text-sm font-medium transition-colors",
                              satisfactionScore === n
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "border-gray-200 text-gray-500 hover:border-blue-400"
                            )}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Textarea
                      placeholder="Optional: describe what happened (your identity is never shared)"
                      value={feedbackText}
                      onChange={e => setFeedbackText(e.target.value)}
                      className="text-xs min-h-[60px]"
                      maxLength={500}
                    />
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <Shield className="w-3 h-3" />
                      <span>Fully anonymised. Your identity is never stored or shared.</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={handleSubmitExperience}
                        disabled={submitting}
                      >
                        <Send className="w-3 h-3 mr-1.5" />
                        {submitting ? "Submitting..." : "Submit Report"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs"
                        onClick={() => setReportOpen(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Separation guarantee */}
          <div className="flex items-start gap-2 bg-gray-50 rounded-lg px-3 py-2 text-xs text-gray-400 border border-gray-100">
            <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span>
              This panel shows <strong>operational intelligence</strong> — real-world observations from citizens and partners.
              It is separate from and does not modify the official verified knowledge about this service.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
