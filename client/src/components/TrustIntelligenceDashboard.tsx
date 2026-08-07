/**
 * Haki Navigator — Trust Intelligence Dashboard
 * Implementation Sprint 02: Trust Intelligence Dashboard & Organizational Insights
 *
 * ARCHITECTURAL COMPLIANCE:
 * - Consumes: ops.getOrganisationTrustDashboard (tRPC, no schema changes)
 * - Zero hardcoded civic data
 * - Stateless presentation component
 * - Mobile-first, accessible, low-bandwidth friendly
 *
 * INTELLIGENCE AREAS:
 * 1. Executive Summary
 * 2. Trust Trend Intelligence
 * 3. Operational Intelligence
 * 4. Citizen Intelligence
 * 5. Organizational Intelligence
 * 6. Comparative & Predictive Intelligence
 */

import React, { useState } from "react";
import { trpc } from "../lib/trpc";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TrustDashboardProps {
  entityType: string;
  entityId: number;
  organisationName: string;
  jurisdictionCode?: string;
  stakeholderRole?: "citizen" | "organisation" | "government" | "regulator" | "researcher";
}

// ─── Helper: Score colour ─────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 80) return "text-green-700";
  if (score >= 60) return "text-yellow-700";
  if (score >= 40) return "text-orange-600";
  return "text-red-700";
}

function scoreBg(score: number): string {
  if (score >= 80) return "bg-green-100 border-green-300";
  if (score >= 60) return "bg-yellow-100 border-yellow-300";
  if (score >= 40) return "bg-orange-100 border-orange-300";
  return "bg-red-100 border-red-300";
}

function trendIcon(trend: string): string {
  if (trend === "improving") return "↑";
  if (trend === "declining") return "↓";
  if (trend === "stable") return "→";
  return "?";
}

function trendColor(trend: string): string {
  if (trend === "improving") return "text-green-700";
  if (trend === "declining") return "text-red-700";
  if (trend === "stable") return "text-blue-700";
  return "text-gray-500";
}

function severityBadge(severity: string): string {
  if (severity === "emergency") return "bg-red-100 text-red-800 border border-red-300";
  if (severity === "critical")  return "bg-orange-100 text-orange-800 border border-orange-300";
  if (severity === "warning")   return "bg-yellow-100 text-yellow-800 border border-yellow-300";
  return "bg-gray-100 text-gray-700 border border-gray-300";
}

function statusBadge(status: string): string {
  if (status === "operational") return "bg-green-100 text-green-800";
  if (status === "degraded")    return "bg-yellow-100 text-yellow-800";
  if (status === "disrupted")   return "bg-orange-100 text-orange-800";
  if (status === "offline")     return "bg-red-100 text-red-800";
  return "bg-gray-100 text-gray-700";
}

function reliabilityLabel(r: string): string {
  if (r === "very_high")         return "Very High Confidence";
  if (r === "high")              return "High Confidence";
  if (r === "moderate")          return "Moderate Confidence";
  if (r === "low")               return "Low Confidence";
  return "Insufficient Data";
}

function momentumLabel(val: number | null, unit: string): string {
  if (val === null) return "Insufficient data";
  if (Math.abs(val) < 1) return `Stable (${unit})`;
  const dir = val > 0 ? "+" : "";
  return `${dir}${val.toFixed(1)} ${unit}`;
}

function formatDate(d: string): string {
  try { return new Date(d).toLocaleDateString("en-KE", { year: "numeric", month: "short", day: "numeric" }); }
  catch { return d; }
}

function formatMonth(m: string): string {
  try {
    const [y, mo] = m.split("-");
    return new Date(parseInt(y), parseInt(mo) - 1, 1).toLocaleDateString("en-KE", { year: "numeric", month: "short" });
  } catch { return m; }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
    </div>
  );
}

function ScoreRing({ score, label, size = "md" }: { score: number; label: string; size?: "sm" | "md" | "lg" }) {
  const sizeClass = size === "lg" ? "w-24 h-24 text-2xl" : size === "sm" ? "w-14 h-14 text-sm" : "w-20 h-20 text-xl";
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`${sizeClass} rounded-full border-4 flex items-center justify-center font-bold ${scoreBg(score)} ${scoreColor(score)}`} role="img" aria-label={`${label}: ${score > 0 ? `${Math.round(score)} out of 100` : "insufficient data"}`}>
        {score > 0 ? Math.round(score) : "—"}
      </div>
      <span className="text-xs text-gray-600 text-center leading-tight max-w-[80px]">{label}</span>
    </div>
  );
}

function QualityBar({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs text-gray-600 mb-0.5">
        <span>{label}</span>
        <span className={`font-medium ${scoreColor(value)}`}>{Math.round(value)}</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${value >= 80 ? "bg-green-500" : value >= 60 ? "bg-yellow-500" : value >= 40 ? "bg-orange-500" : "bg-red-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function MomentumCard({ label, value, unit, positive = true }: { label: string; value: number | null; unit: string; positive?: boolean }) {
  const isPositive = value !== null && (positive ? value > 0 : value < 0);
  const isNegative = value !== null && (positive ? value < 0 : value > 0);
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
      <div className={`text-lg font-bold ${isPositive ? "text-green-700" : isNegative ? "text-red-700" : "text-gray-500"}`}>
        {value === null ? "—" : `${value > 0 ? "+" : ""}${value.toFixed(1)}`}
      </div>
      <div className="text-xs text-gray-500 mt-0.5">{label}</div>
      <div className="text-xs text-gray-400">{unit}</div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
      <div className="text-center py-8 text-muted-foreground text-sm" role="status">
      <div className="text-xs font-semibold uppercase tracking-wider mb-2">No data available</div>
      <p>{message}</p>
    </div>
  );
}

function ExplainabilityBox({ why, evidence, confidence }: { why: string; evidence: string; confidence: string }) {
  return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm mt-3" role="note">
      <div className="font-medium text-blue-900 mb-1">Why is this shown?</div>
      <p className="text-blue-800 mb-1">{why}</p>
      <p className="text-blue-700 text-xs"><strong>Evidence:</strong> {evidence}</p>
      <p className="text-blue-700 text-xs"><strong>Confidence:</strong> {confidence}</p>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function TrustIntelligenceDashboard({
  entityType,
  entityId,
  organisationName,
  jurisdictionCode = "KE",
  stakeholderRole = "citizen",
}: TrustDashboardProps) {
  const [months, setMonths] = useState(12);
  const [activeTab, setActiveTab] = useState<"executive" | "trend" | "operational" | "citizen" | "organisation" | "comparative">("executive");

  const { data, isLoading, isError } = trpc.ops.getOrganisationTrustDashboard.useQuery({
    entityType,
    entityId,
    jurisdictionCode,
    months,
  });

  // ─── Loading ────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse" role="status" aria-label="Loading trust intelligence">
        <div className="h-6 bg-gray-200 rounded w-48 mb-4" />
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-lg" />)}
        </div>
        <div className="h-40 bg-gray-100 rounded-lg" />
      </div>
    );
  }

  // ─── Error ──────────────────────────────────────────────────────────────────

  if (isError || !data) {
    return (
      <div className="bg-white rounded-xl border border-red-200 p-6 text-center" role="alert">
        <div className="text-red-500 text-3xl mb-2" aria-hidden="true">!</div>
        <p className="text-red-700 font-medium">Trust intelligence unavailable</p>
        <p className="text-gray-500 text-sm mt-1">Data could not be loaded. Please try again later.</p>
      </div>
    );
  }

  const { executiveSummary, currentOps, trustTrend, citizenTrend, outcomeDistribution,
          qualityScore, sectorBenchmark, momentum, disruptions, changeIntelligence,
          recoveryStats, statusHistory } = data;

  // ─── Tab definitions ────────────────────────────────────────────────────────

  const tabs = [
    { id: "executive",    label: "Overview" },
    { id: "trend",        label: "Trust Trend" },
    { id: "operational",  label: "Operations" },
    { id: "citizen",      label: "Citizens" },
    { id: "organisation", label: "Performance" },
    { id: "comparative",  label: "Comparison" },
  ] as const;

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="surface-panel rounded-xl overflow-hidden" aria-labelledby="trust-intelligence-heading">

      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 px-5 py-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="trust-intelligence-heading" className="text-lg font-bold leading-tight">Trust Intelligence Dashboard</h2>
            <p className="text-blue-200 text-sm mt-0.5">{organisationName}</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={months}
              onChange={e => setMonths(Number(e.target.value))}
              className="text-xs bg-blue-800 text-white border border-blue-600 rounded px-2 py-1"
              aria-label="Select time period"
            >
              <option value={3}>3 months</option>
              <option value={6}>6 months</option>
              <option value={12}>12 months</option>
              <option value={24}>24 months</option>
            </select>
          </div>
        </div>

        {/* Overall trend badge */}
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
            executiveSummary.overallTrend === "improving" ? "bg-green-500 text-white" :
            executiveSummary.overallTrend === "declining" ? "bg-red-500 text-white" :
            executiveSummary.overallTrend === "stable"    ? "bg-blue-500 text-white" :
            "bg-gray-500 text-white"
          }`}>
            {trendIcon(executiveSummary.overallTrend)} {executiveSummary.overallTrend === "insufficient_data" ? "Insufficient Data" : executiveSummary.overallTrend.charAt(0).toUpperCase() + executiveSummary.overallTrend.slice(1)}
          </span>
          <span className="text-blue-200 text-xs">{reliabilityLabel(executiveSummary.statisticalReliability)}</span>
          {currentOps && (
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(currentOps.operationalStatus)}`}>
              {currentOps.operationalStatus}
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 overflow-x-auto">
        <nav className="flex min-w-max" aria-label="Dashboard sections" role="tablist">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-blue-600 text-blue-700"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
              aria-selected={activeTab === tab.id}
              role="tab"
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="p-5">

        {/* ── Tab 1: Executive Summary ─────────────────────────────────────── */}
        {activeTab === "executive" && (
          <div>
            <SectionHeader
              title="Executive Overview"
              subtitle={`One-minute summary for citizens, executives, regulators, and policymakers`}
            />

            {/* Score grid */}
            <div className="flex flex-wrap gap-4 justify-center mb-6">
              <ScoreRing score={executiveSummary.overallScore} label="Overall Trust Score" size="lg" />
              {qualityScore && (
                <>
                  <ScoreRing score={parseFloat(String(qualityScore.serviceQuality ?? 0))} label="Service Quality" />
                  <ScoreRing score={parseFloat(String(qualityScore.timeliness ?? 0))} label="Timeliness" />
                  <ScoreRing score={parseFloat(String(qualityScore.responsiveness ?? 0))} label="Responsiveness" />
                </>
              )}
            </div>

            {/* Momentum cards */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              <MomentumCard
                label="Completion Rate"
                value={executiveSummary.completionMomentum}
                unit="% change vs prior period"
                positive={true}
              />
              <MomentumCard
                label="Processing Speed"
                value={executiveSummary.daysMomentum}
                unit="days faster vs prior period"
                positive={true}
              />
              <MomentumCard
                label="SLA Compliance"
                value={executiveSummary.slaMomentum}
                unit="% change vs prior period"
                positive={true}
              />
            </div>

            {/* Key facts */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-0.5">Citizen Experiences</div>
                <div className="text-xl font-bold text-gray-900">{executiveSummary.totalExperiences.toLocaleString()}</div>
                <div className="text-xs text-gray-400">in the last {months} months</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-0.5">vs Sector Average</div>
                <div className={`text-xl font-bold ${
                  executiveSummary.vsSector === "above_sector" ? "text-green-700" :
                  executiveSummary.vsSector === "below_sector" ? "text-red-700" : "text-blue-700"
                }`}>
                  {executiveSummary.vsSector === "above_sector" ? "Above" :
                   executiveSummary.vsSector === "below_sector" ? "Below" : "In Line"}
                </div>
                <div className="text-xs text-gray-400">sector average ({Math.round(executiveSummary.sectorAvg)})</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-0.5">Disruptions</div>
                <div className={`text-xl font-bold ${executiveSummary.disruptionCount > 0 ? "text-orange-700" : "text-green-700"}`}>
                  {executiveSummary.disruptionCount}
                </div>
                <div className="text-xs text-gray-400">in the last {months} months</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-0.5">Signal Resolution</div>
                <div className="text-xl font-bold text-gray-900">
                  {executiveSummary.totalSignals > 0
                    ? `${Math.round((executiveSummary.resolvedSignals / executiveSummary.totalSignals) * 100)}%`
                    : "—"}
                </div>
                <div className="text-xs text-gray-400">{executiveSummary.resolvedSignals} of {executiveSummary.totalSignals} resolved</div>
              </div>
            </div>

            <ExplainabilityBox
              why="This overview aggregates all available operational intelligence for this organisation over the selected period."
              evidence={`${executiveSummary.totalExperiences.toLocaleString()} citizen experiences, ${executiveSummary.totalSignals} operational signals, and ${executiveSummary.changeCount} structural changes.`}
              confidence={reliabilityLabel(executiveSummary.statisticalReliability)}
            />

            {/* Stakeholder-specific guidance */}
            {stakeholderRole === "regulator" && (
              <div className="mt-4 bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm">
                <div className="font-medium text-purple-900 mb-1">Regulatory View</div>
                <p className="text-purple-800">
                  {executiveSummary.disruptionCount > 5
                    ? "This organisation has experienced significant operational disruptions. Consider a formal compliance review."
                    : "Operational disruption levels are within normal range. Continue standard monitoring."}
                </p>
              </div>
            )}
            {stakeholderRole === "government" && (
              <div className="mt-4 bg-indigo-50 border border-indigo-200 rounded-lg p-3 text-sm">
                <div className="font-medium text-indigo-900 mb-1">Government View</div>
                <p className="text-indigo-800">
                  {executiveSummary.vsSector === "below_sector"
                    ? "This organisation is performing below sector average. Policy intervention or resource allocation may be warranted."
                    : "Performance is at or above sector average. Maintain current oversight level."}
                </p>
              </div>
            )}
          </div>
        )}

        {/* ── Tab 2: Trust Trend Intelligence ──────────────────────────────── */}
        {activeTab === "trend" && (
          <div>
            <SectionHeader
              title="Trust Trend Intelligence"
              subtitle="Long-term and short-term movement, momentum, stability, improvement, and decline"
            />

            {trustTrend.length === 0 ? (
              <EmptyState message="No trend data available for this period." />
            ) : (
              <>
                {/* Trend table */}
                <div className="overflow-x-auto mb-4">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="text-left px-3 py-2 text-xs font-medium text-gray-600 border-b">Period</th>
                        <th className="text-right px-3 py-2 text-xs font-medium text-gray-600 border-b">Completion %</th>
                        <th className="text-right px-3 py-2 text-xs font-medium text-gray-600 border-b">Median Days</th>
                        <th className="text-right px-3 py-2 text-xs font-medium text-gray-600 border-b">SLA %</th>
                        <th className="text-right px-3 py-2 text-xs font-medium text-gray-600 border-b">Requests</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trustTrend.map((row: any, i: number) => (
                        <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="px-3 py-2 font-medium text-gray-800">{formatMonth(row.period)}</td>
                          <td className={`px-3 py-2 text-right font-medium ${scoreColor(parseFloat(row.completionRatePct ?? 0))}`}>
                            {row.completionRatePct ? `${parseFloat(row.completionRatePct).toFixed(1)}%` : "—"}
                          </td>
                          <td className="px-3 py-2 text-right text-gray-700">
                            {row.actualMedianDays ? parseFloat(row.actualMedianDays).toFixed(1) : "—"}
                          </td>
                          <td className={`px-3 py-2 text-right font-medium ${scoreColor(parseFloat(row.slaCompliancePct ?? 0))}`}>
                            {row.slaCompliancePct ? `${parseFloat(row.slaCompliancePct).toFixed(1)}%` : "—"}
                          </td>
                          <td className="px-3 py-2 text-right text-gray-700">
                            {row.totalRequests ? parseInt(row.totalRequests).toLocaleString() : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Momentum summary */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm font-medium text-gray-700 mb-3">Trend Momentum (Last 3 vs Prior 3 Months)</div>
                  <div className="grid grid-cols-3 gap-3">
                    <MomentumCard
                      label="Completion Rate"
                      value={executiveSummary.completionMomentum}
                      unit="percentage points"
                      positive={true}
                    />
                    <MomentumCard
                      label="Processing Speed"
                      value={executiveSummary.daysMomentum}
                      unit="days faster"
                      positive={true}
                    />
                    <MomentumCard
                      label="SLA Compliance"
                      value={executiveSummary.slaMomentum}
                      unit="percentage points"
                      positive={true}
                    />
                  </div>
                </div>

                <ExplainabilityBox
                  why="Trend data is derived from monthly service performance records. Momentum compares the most recent 3 months against the preceding 3 months."
                  evidence={`${trustTrend.length} monthly periods of operational data.`}
                  confidence={reliabilityLabel(executiveSummary.statisticalReliability)}
                />
              </>
            )}
          </div>
        )}

        {/* ── Tab 3: Operational Intelligence ──────────────────────────────── */}
        {activeTab === "operational" && (
          <div>
            <SectionHeader
              title="Operational Intelligence"
              subtitle="Service consistency, reliability, responsiveness, availability, and disruption patterns"
            />

            {/* Current status */}
            {currentOps ? (
              <div className={`rounded-lg border p-4 mb-4 ${scoreBg(parseFloat(String(currentOps.availabilityScore ?? 0)))}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-gray-800">Current Status</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(currentOps.operationalStatus)}`}>
                    {currentOps.operationalStatus}
                  </span>
                </div>
                {currentOps.statusMessage && (
                  <p className="text-sm text-gray-700 mb-2">{currentOps.statusMessage}</p>
                )}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500">Availability: </span>
                    <span className={`font-medium ${scoreColor(parseFloat(String(currentOps.availabilityScore ?? 0)))}`}>
                      {currentOps.availabilityScore ? `${Math.round(parseFloat(String(currentOps.availabilityScore)))}%` : "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Confidence: </span>
                    <span className="font-medium text-gray-800">
                      {currentOps.operationalConfidence ? `${Math.round(parseFloat(String(currentOps.operationalConfidence)))}%` : "—"}
                    </span>
                  </div>
                  {currentOps.estimatedWaitMinutes && (
                    <div>
                      <span className="text-gray-500">Est. Wait: </span>
                      <span className="font-medium text-gray-800">{currentOps.estimatedWaitMinutes} min</span>
                    </div>
                  )}
                  {currentOps.lastVerifiedAt && (
                    <div>
                      <span className="text-gray-500">Verified: </span>
                      <span className="font-medium text-gray-800">{formatDate(currentOps.lastVerifiedAt)}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-4 mb-4 text-sm text-gray-500 text-center">
                No current operational status recorded.
              </div>
            )}

            {/* Disruptions */}
            <div className="mb-4">
              <div className="text-sm font-medium text-gray-700 mb-2">
                Disruption Events ({disruptions.length} in {months} months)
              </div>
              {disruptions.length === 0 ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800 text-center">
                  No disruptions recorded in this period.
                </div>
              ) : (
                <div className="space-y-2">
                  {disruptions.map((d: any, i: number) => (
                    <div key={i} className="border border-gray-200 rounded-lg p-3">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-sm font-medium text-gray-800">{d.signalTitle || d.signalCategory}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${severityBadge(d.severity)}`}>
                          {d.severity}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span>{formatDate(d.observedAt)}</span>
                        {d.resolutionStatus && (
                          <span className={d.resolutionStatus === "resolved" ? "text-green-600" : "text-orange-600"}>
                            {d.resolutionStatus}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Status history */}
            {statusHistory.length > 0 && (
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">Status Timeline</div>
                <div className="space-y-1">
                  {statusHistory.slice(0, 8).map((h: any, i: number) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-gray-600 py-1 border-b border-gray-100">
                      <span className="text-gray-400 flex-shrink-0">{formatDate(h.createdAt)}</span>
                      <span className="text-gray-400">→</span>
                      <span className={`font-medium ${statusBadge(h.newStatus)} px-1.5 py-0.5 rounded text-xs`}>{h.newStatus}</span>
                      {h.reason && <span className="text-gray-500 truncate">{h.reason}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ExplainabilityBox
              why="Operational intelligence is derived from verified operational signals and status records. Disruptions are signals classified as warning, critical, or emergency severity."
              evidence={`${disruptions.length} disruption events and ${statusHistory.length} status changes in the last ${months} months.`}
              confidence="Based on verified operational records only."
            />
          </div>
        )}

        {/* ── Tab 4: Citizen Intelligence ───────────────────────────────────── */}
        {activeTab === "citizen" && (
          <div>
            <SectionHeader
              title="Citizen Intelligence"
              subtitle="Experience trends, satisfaction evolution, complaint behaviour, resolution behaviour, and journey friction"
            />

            {citizenTrend.length === 0 ? (
              <EmptyState message="No citizen experience data available for this period." />
            ) : (
              <>
                {/* Citizen trend table */}
                <div className="overflow-x-auto mb-4">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="text-left px-3 py-2 text-xs font-medium text-gray-600 border-b">Period</th>
                        <th className="text-right px-3 py-2 text-xs font-medium text-gray-600 border-b">Experiences</th>
                        <th className="text-right px-3 py-2 text-xs font-medium text-gray-600 border-b">Satisfaction</th>
                        <th className="text-right px-3 py-2 text-xs font-medium text-gray-600 border-b">Effort</th>
                        <th className="text-right px-3 py-2 text-xs font-medium text-gray-600 border-b">Integrity Alerts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {citizenTrend.map((row: any, i: number) => (
                        <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="px-3 py-2 font-medium text-gray-800">{formatMonth(row.period)}</td>
                          <td className="px-3 py-2 text-right text-gray-700">{parseInt(row.total).toLocaleString()}</td>
                          <td className={`px-3 py-2 text-right font-medium ${row.avgSatisfaction ? scoreColor(parseFloat(row.avgSatisfaction) * 20) : "text-gray-400"}`}>
                            {row.avgSatisfaction ? parseFloat(row.avgSatisfaction).toFixed(1) : "—"}
                          </td>
                          <td className="px-3 py-2 text-right text-gray-700">
                            {row.avgEffort ? parseFloat(row.avgEffort).toFixed(1) : "—"}
                          </td>
                          <td className={`px-3 py-2 text-right font-medium ${parseInt(row.integrityAlerts) > 0 ? "text-red-700" : "text-green-700"}`}>
                            {parseInt(row.integrityAlerts).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Outcome distribution */}
                {outcomeDistribution.length > 0 && (
                  <div className="mb-4">
                    <div className="text-sm font-medium text-gray-700 mb-2">Journey Outcome Distribution</div>
                    <div className="space-y-2">
                      {outcomeDistribution.map((o: any, i: number) => {
                        const total = outcomeDistribution.reduce((s: number, r: any) => s + parseInt(r.count), 0);
                        const pct = total > 0 ? (parseInt(o.count) / total) * 100 : 0;
                        return (
                          <div key={i} className="flex items-center gap-3">
                            <span className="text-sm text-gray-600 w-32 flex-shrink-0">{o.outcomeType}</span>
                            <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden">
                              <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-sm text-gray-700 w-16 text-right">{pct.toFixed(1)}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <ExplainabilityBox
                  why="Citizen intelligence is derived from anonymised experience records submitted through verified service interactions."
                  evidence={`${executiveSummary.totalExperiences.toLocaleString()} citizen experiences across ${citizenTrend.length} months.`}
                  confidence={reliabilityLabel(executiveSummary.statisticalReliability)}
                />
              </>
            )}
          </div>
        )}

        {/* ── Tab 5: Organizational Intelligence ───────────────────────────── */}
        {activeTab === "organisation" && (
          <div>
            <SectionHeader
              title="Organizational Intelligence"
              subtitle="Performance strengths, improvement areas, operational excellence, and service maturity"
            />

            {qualityScore ? (
              <>
                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div>
                    <div className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wide">Quality Dimensions</div>
                    <QualityBar label="Information Quality" value={parseFloat(String(qualityScore.informationQuality ?? 0))} />
                    <QualityBar label="Service Quality" value={parseFloat(String(qualityScore.serviceQuality ?? 0))} />
                    <QualityBar label="Timeliness" value={parseFloat(String(qualityScore.timeliness ?? 0))} />
                    <QualityBar label="Responsiveness" value={parseFloat(String(qualityScore.responsiveness ?? 0))} />
                    <QualityBar label="Accessibility" value={parseFloat(String(qualityScore.accessibilityQuality ?? 0))} />
                    <QualityBar label="Consistency" value={parseFloat(String(qualityScore.consistency ?? 0))} />
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    <ScoreRing score={parseFloat(String(qualityScore.overallOpsScore ?? 0))} label="Overall Score" size="lg" />
                    <div className="mt-3 text-center">
                      <div className="text-xs text-gray-500">Sample Size</div>
                      <div className="text-sm font-medium text-gray-800">{parseInt(String(qualityScore.sampleSize ?? 0)).toLocaleString()}</div>
                    </div>
                    <div className="mt-1 text-center">
                      <div className="text-xs text-gray-500">Last Updated</div>
                      <div className="text-sm font-medium text-gray-800">{formatDate(qualityScore.updatedAt)}</div>
                    </div>
                  </div>
                </div>

                {/* Change intelligence */}
                {changeIntelligence.length > 0 && (
                  <div className="mb-4">
                    <div className="text-sm font-medium text-gray-700 mb-2">Structural Changes ({changeIntelligence.length})</div>
                    <div className="space-y-2">
                      {changeIntelligence.map((c: any, i: number) => (
                        <div key={i} className="border border-gray-200 rounded-lg p-3">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <span className="text-sm font-medium text-gray-800">{c.changeType}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${severityBadge(c.severity)}`}>
                              {c.severity}
                            </span>
                          </div>
                          {c.description && <p className="text-xs text-gray-600 mb-1">{c.description}</p>}
                          <div className="text-xs text-gray-400">{formatDate(c.detectedAt)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <ExplainabilityBox
                  why="Quality dimensions are computed from verified operational data, citizen experiences, and service performance records."
                  evidence={`Based on ${parseInt(String(qualityScore.sampleSize ?? 0)).toLocaleString()} verified data points.`}
                  confidence={`Score last updated ${formatDate(qualityScore.updatedAt)}.`}
                />
              </>
            ) : (
              <EmptyState message="No quality intelligence available for this organisation." />
            )}
          </div>
        )}

        {/* ── Tab 6: Comparative & Predictive Intelligence ──────────────────── */}
        {activeTab === "comparative" && (
          <div>
            <SectionHeader
              title="Comparative & Predictive Intelligence"
              subtitle="Sector comparison, trajectory analysis, and forward-looking signals"
            />

            {/* Sector comparison */}
            {sectorBenchmark && qualityScore ? (
              <div className="mb-5">
                <div className="text-sm font-medium text-gray-700 mb-3">Sector Comparison</div>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  {[
                    { label: "Overall Score", org: parseFloat(String(qualityScore.overallOpsScore ?? 0)), sector: parseFloat(String(sectorBenchmark.sectorAvgOpsScore ?? 0)) },
                    { label: "Service Quality", org: parseFloat(String(qualityScore.serviceQuality ?? 0)), sector: parseFloat(String(sectorBenchmark.sectorAvgServiceQuality ?? 0)) },
                    { label: "Timeliness", org: parseFloat(String(qualityScore.timeliness ?? 0)), sector: parseFloat(String(sectorBenchmark.sectorAvgTimeliness ?? 0)) },
                    { label: "Responsiveness", org: parseFloat(String(qualityScore.responsiveness ?? 0)), sector: parseFloat(String(sectorBenchmark.sectorAvgResponsiveness ?? 0)) },
                  ].map((item, i) => (
                    <div key={i} className="bg-gray-50 rounded-lg p-3">
                      <div className="text-xs text-gray-500 mb-1">{item.label}</div>
                      <div className="flex items-end gap-2">
                        <div>
                          <div className={`text-lg font-bold ${scoreColor(item.org)}`}>{Math.round(item.org)}</div>
                          <div className="text-xs text-gray-400">This org</div>
                        </div>
                        <div className="text-gray-300 text-sm mb-1">vs</div>
                        <div>
                          <div className="text-lg font-bold text-gray-500">{Math.round(item.sector)}</div>
                          <div className="text-xs text-gray-400">Sector avg</div>
                        </div>
                        <div className={`ml-auto text-sm font-medium ${item.org > item.sector ? "text-green-700" : item.org < item.sector ? "text-red-700" : "text-gray-500"}`}>
                          {item.org > item.sector ? `+${(item.org - item.sector).toFixed(1)}` : (item.org - item.sector).toFixed(1)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-gray-500 text-center">
                  Sector includes {parseInt(String(sectorBenchmark.sectorEntityCount ?? 0))} organisations in {jurisdictionCode}
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-4 mb-4 text-sm text-gray-500 text-center">
                Sector comparison data not available.
              </div>
            )}

            {/* Predictive intelligence */}
            <div className="mb-4">
              <div className="text-sm font-medium text-gray-700 mb-2">Predictive Intelligence</div>
              <div className={`rounded-lg border p-4 ${
                executiveSummary.overallTrend === "improving" ? "bg-green-50 border-green-200" :
                executiveSummary.overallTrend === "declining" ? "bg-red-50 border-red-200" :
                "bg-blue-50 border-blue-200"
              }`}>
                <div className={`text-base font-semibold mb-1 ${trendColor(executiveSummary.overallTrend)}`}>
                  {trendIcon(executiveSummary.overallTrend)}{" "}
                  {executiveSummary.overallTrend === "improving" ? "Improving Trajectory" :
                   executiveSummary.overallTrend === "declining" ? "Declining Trajectory" :
                   executiveSummary.overallTrend === "stable"    ? "Stable Trajectory" :
                   "Insufficient Data for Prediction"}
                </div>
                <p className="text-sm text-gray-700">
                  {executiveSummary.overallTrend === "improving"
                    ? `This organisation's completion rate has improved by ${executiveSummary.completionMomentum?.toFixed(1) ?? "—"} percentage points compared to the prior period. If this trajectory continues, service quality is likely to improve further.`
                    : executiveSummary.overallTrend === "declining"
                    ? `This organisation's completion rate has declined by ${Math.abs(executiveSummary.completionMomentum ?? 0).toFixed(1)} percentage points compared to the prior period. Operational risks are elevated. Monitoring is recommended.`
                    : executiveSummary.overallTrend === "stable"
                    ? "Performance has remained stable across the comparison period. No significant improvement or decline is detected."
                    : "Insufficient operational data is available to generate a reliable prediction. More data is needed."}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Predictions are based on observed trends only. They are never fabricated and always remain explainable.
                </p>
              </div>
            </div>

            <ExplainabilityBox
              why="Comparative intelligence uses sector-wide quality scores from all organisations of the same type in the same jurisdiction. Predictive intelligence is derived from momentum analysis only — no AI fabrication."
              evidence={`Sector data: ${parseInt(String(sectorBenchmark?.sectorEntityCount ?? 0))} organisations. Momentum: last 3 vs prior 3 months.`}
              confidence={reliabilityLabel(executiveSummary.statisticalReliability)}
            />
          </div>
        )}

      </div>

      {/* Footer */}
      <div className="border-t border-gray-100 px-5 py-3 bg-gray-50 flex items-center justify-between text-xs text-gray-400">
        <span>Trust Intelligence Dashboard · Haki Navigator</span>
        <span>Generated {formatDate(data.generatedAt)}</span>
      </div>
    </div>
  );
}

export default TrustIntelligenceDashboard;
