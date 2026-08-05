/**
 * Haki Navigator — Trust Governance Dashboard Component
 * Feature Implementation 08 (FI-08)
 *
 * Platform-wide trust governance view for administrators and governance officers.
 * Aggregates trust intelligence across ALL organisations in the jurisdiction.
 *
 * ARCHITECTURAL COMPLIANCE:
 * - All data fetched via tRPC (ops.getTrustGovernanceDashboard) — zero direct DB access
 * - Stateless presentation component — no local state beyond UI toggles
 * - Zero hardcoded civic data — all content sourced from the backend
 * - Fully extensible to other jurisdictions via the jurisdictionCode prop
 */

import React, { useState } from "react";
import { trpc } from "../lib/trpc";

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrgRow {
  entityId: number;
  entitySlug: string;
  entityName: string;
  sector: string;
  availabilityScore: number;
  confidence: number;
  satisfaction: number | null;
  status: string;
  updatedAt: string;
}

interface TrustGovernanceDashboardProps {
  jurisdictionCode?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SECTOR_LABELS: Record<string, string> = {
  government:    "Government",
  private:       "Private Sector",
  ngo:           "NGO / Civil Society",
  healthcare:    "Healthcare",
  judicial:      "Judicial",
  educational:   "Education",
  financial:     "Financial Services",
  utility:       "Utilities",
  police:        "Police / Security",
  huduma:        "Huduma Centres",
  professional:  "Professional Bodies",
};

function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600";
  if (score >= 60) return "text-green-500";
  if (score >= 40) return "text-yellow-500";
  if (score >= 20) return "text-orange-500";
  return "text-red-600";
}

function scoreBg(score: number): string {
  if (score >= 80) return "bg-emerald-100 border-emerald-300";
  if (score >= 60) return "bg-green-50 border-green-300";
  if (score >= 40) return "bg-yellow-50 border-yellow-300";
  if (score >= 20) return "bg-orange-50 border-orange-300";
  return "bg-red-50 border-red-300";
}

function tierLabel(score: number): string {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  if (score >= 20) return "Poor";
  return "Critical";
}

function statusBadge(status: string): string {
  switch (status) {
    case "open":            return "bg-emerald-100 text-emerald-800";
    case "closed":          return "bg-gray-100 text-gray-700";
    case "limited_service": return "bg-yellow-100 text-yellow-800";
    case "emergency_mode":  return "bg-red-100 text-red-800";
    case "strike":          return "bg-red-100 text-red-800";
    case "busy":            return "bg-blue-100 text-blue-800";
    default:                return "bg-gray-100 text-gray-600";
  }
}

function statusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function severityBadge(severity: string): string {
  switch (severity) {
    case "critical":  return "bg-red-100 text-red-800";
    case "high":      return "bg-orange-100 text-orange-800";
    default:          return "bg-yellow-100 text-yellow-800";
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color }: {
  label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color ?? "text-gray-900"}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

function TierBar({ label, count, total, color }: {
  label: string; count: number; total: number; color: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 mb-2">
      <span className="text-xs text-gray-500 w-16 text-right">{label}</span>
      <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
        <div className={`h-3 rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium text-gray-700 w-10 text-right">{count}</span>
      <span className="text-xs text-gray-400 w-8">{pct}%</span>
    </div>
  );
}

function OrgTable({ rows, title, emptyMsg }: {
  rows: OrgRow[]; title: string; emptyMsg: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">{title}</h3>
        <p className="text-sm text-gray-400">{emptyMsg}</p>
      </div>
    );
  }
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-2 text-xs text-gray-500 font-medium">Organisation</th>
              <th className="text-left px-4 py-2 text-xs text-gray-500 font-medium">Sector</th>
              <th className="text-center px-4 py-2 text-xs text-gray-500 font-medium">Score</th>
              <th className="text-center px-4 py-2 text-xs text-gray-500 font-medium">Status</th>
              <th className="text-center px-4 py-2 text-xs text-gray-500 font-medium">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map((r) => (
              <tr key={r.entityId} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-2">
                  <a
                    href={`/organisations/${r.entitySlug}`}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    {r.entityName}
                  </a>
                </td>
                <td className="px-4 py-2 text-gray-500 text-xs">
                  {SECTOR_LABELS[r.sector] ?? r.sector}
                </td>
                <td className="px-4 py-2 text-center">
                  <span className={`font-bold text-base ${scoreColor(r.availabilityScore)}`}>
                    {r.availabilityScore}
                  </span>
                  <span className="text-xs text-gray-400 ml-1">/ 100</span>
                </td>
                <td className="px-4 py-2 text-center">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge(r.status)}`}>
                    {statusLabel(r.status)}
                  </span>
                </td>
                <td className="px-4 py-2 text-center text-xs text-gray-500">
                  {r.confidence}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function TrustGovernanceDashboard({ jurisdictionCode = "KE" }: TrustGovernanceDashboardProps) {
  const [sector, setSector] = useState<string | undefined>(undefined);
  const [limit, setLimit] = useState(10);

  const { data, isLoading, isError, refetch } = trpc.ops.getTrustGovernanceDashboard.useQuery(
    { jurisdictionCode, sector, limit },
    { refetchOnWindowFocus: false }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        <span className="ml-3 text-gray-500 text-sm">Loading governance dashboard…</span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-red-700 font-medium">Unable to load governance dashboard.</p>
        <button
          onClick={() => refetch()}
          className="mt-3 text-sm text-red-600 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  const { platform, sectorBreakdown, topOrganisations, bottomOrganisations, trend30Days, recentCriticalSignals } = data;
  const total = platform.totalEntities;

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Trust Governance Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Platform-wide trust intelligence · {jurisdictionCode} ·{" "}
            <span className="text-gray-400">Updated {new Date(data.generatedAt).toLocaleString()}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={sector ?? ""}
            onChange={e => setSector(e.target.value || undefined)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Sectors</option>
            {Object.entries(SECTOR_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select
            value={limit}
            onChange={e => setLimit(Number(e.target.value))}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={5}>Top 5</option>
            <option value={10}>Top 10</option>
            <option value={20}>Top 20</option>
            <option value={50}>Top 50</option>
          </select>
        </div>
      </div>

      {/* ── Section 1: Platform KPIs ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Total Entities"
          value={total.toLocaleString()}
          sub="Tracked organisations"
        />
        <StatCard
          label="Avg Availability"
          value={`${platform.avgAvailability}%`}
          sub={tierLabel(platform.avgAvailability)}
          color={scoreColor(platform.avgAvailability)}
        />
        <StatCard
          label="Avg Confidence"
          value={`${platform.avgConfidence}%`}
          sub="Signal confidence"
          color={scoreColor(platform.avgConfidence)}
        />
        <StatCard
          label="Avg Satisfaction"
          value={platform.avgSatisfaction != null ? `${platform.avgSatisfaction.toFixed(1)} / 5` : "N/A"}
          sub="Citizen satisfaction"
          color={platform.avgSatisfaction != null ? scoreColor(platform.avgSatisfaction * 20) : undefined}
        />
      </div>

      {/* ── Section 2: Status Breakdown + Tier Distribution ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Status breakdown */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Operational Status Breakdown</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Open",     count: platform.statusBreakdown.open,     color: "bg-emerald-500" },
              { label: "Closed",   count: platform.statusBreakdown.closed,   color: "bg-gray-400" },
              { label: "Limited",  count: platform.statusBreakdown.limited,  color: "bg-yellow-400" },
              { label: "Critical", count: platform.statusBreakdown.critical, color: "bg-red-500" },
            ].map(({ label, count, color }) => (
              <div key={label} className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${color} flex-shrink-0`} />
                <span className="text-xs text-gray-600">{label}</span>
                <span className="ml-auto text-xs font-semibold text-gray-800">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tier distribution */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Trust Tier Distribution</h3>
          <TierBar label="Excellent" count={platform.tierDistribution.excellent} total={total} color="bg-emerald-500" />
          <TierBar label="Good"      count={platform.tierDistribution.good}      total={total} color="bg-green-400" />
          <TierBar label="Fair"      count={platform.tierDistribution.fair}      total={total} color="bg-yellow-400" />
          <TierBar label="Poor"      count={platform.tierDistribution.poor}      total={total} color="bg-orange-400" />
          <TierBar label="Critical"  count={platform.tierDistribution.critical}  total={total} color="bg-red-500" />
        </div>
      </div>

      {/* ── Section 3: 30-Day Trend ── */}
      {trend30Days.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">30-Day Platform Availability Trend</h3>
          <div className="flex items-end gap-0.5 h-16 overflow-x-auto">
            {trend30Days.map((d: any, i: number) => {
              const h = Math.max(4, Math.round((d.avgScore / 100) * 64));
              return (
                <div key={i} className="flex flex-col items-center flex-1 min-w-[6px]" title={`${d.day}: ${d.avgScore}%`}>
                  <div
                    className={`w-full rounded-sm ${d.avgScore >= 80 ? "bg-emerald-400" : d.avgScore >= 60 ? "bg-green-400" : d.avgScore >= 40 ? "bg-yellow-400" : "bg-red-400"}`}
                    style={{ height: `${h}px` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>{trend30Days[0]?.day}</span>
            <span>{trend30Days[trend30Days.length - 1]?.day}</span>
          </div>
        </div>
      )}

      {/* ── Section 4: Sector Breakdown ── */}
      {sectorBreakdown.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Sector Intelligence</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-2 text-xs text-gray-500 font-medium">Sector</th>
                  <th className="text-center px-4 py-2 text-xs text-gray-500 font-medium">Entities</th>
                  <th className="text-center px-4 py-2 text-xs text-gray-500 font-medium">Avg Score</th>
                  <th className="text-center px-4 py-2 text-xs text-gray-500 font-medium">Open</th>
                  <th className="text-center px-4 py-2 text-xs text-gray-500 font-medium">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {sectorBreakdown.map((s: any) => (
                  <tr key={s.sector} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-2 font-medium text-gray-800">
                      {SECTOR_LABELS[s.sector] ?? s.sector}
                    </td>
                    <td className="px-4 py-2 text-center text-gray-600">{s.entityCount}</td>
                    <td className="px-4 py-2 text-center">
                      <span className={`font-bold ${scoreColor(s.avgScore)}`}>{s.avgScore}</span>
                    </td>
                    <td className="px-4 py-2 text-center text-gray-600">{s.countOpen}</td>
                    <td className="px-4 py-2 text-center text-gray-500 text-xs">{s.avgConfidence}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Section 5: Top & Bottom Organisations ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <OrgTable
          rows={topOrganisations}
          title={`Top ${limit} Organisations by Trust Score`}
          emptyMsg="No data available yet."
        />
        <OrgTable
          rows={bottomOrganisations}
          title={`Bottom ${limit} — Flagged for Governance Review`}
          emptyMsg="No underperforming organisations found."
        />
      </div>

      {/* ── Section 6: Recent Critical Signals ── */}
      {recentCriticalSignals.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">Recent Critical Signals (Last 7 Days)</h3>
            <span className="text-xs text-gray-400">{recentCriticalSignals.length} signals</span>
          </div>
          <div className="divide-y divide-gray-50">
            {recentCriticalSignals.map((sig: any, i: number) => (
              <div key={i} className="px-4 py-3 flex items-start gap-3">
                <span className={`mt-0.5 inline-block px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${severityBadge(sig.severity)}`}>
                  {sig.severity.toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{sig.entityName}</p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{sig.summary}</p>
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0">
                  {new Date(sig.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Empty state ── */}
      {total === 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-10 text-center">
          <p className="text-gray-500 font-medium">No operational data available yet.</p>
          <p className="text-sm text-gray-400 mt-1">
            Trust scores will appear once organisations are tracked in the OPS layer.
          </p>
        </div>
      )}
    </div>
  );
}

export default TrustGovernanceDashboard;
