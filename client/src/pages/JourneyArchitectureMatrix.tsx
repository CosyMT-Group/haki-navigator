/**
 * Volume I — Chapter 6: Journey Architecture
 * Page: /journey-architecture
 *
 * Displays the canonical journey component coverage matrix with category
 * filter, coverage score, and honest gap indicators.
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import ContextualBackButton from "@/components/ContextualBackButton";
import {
  JOURNEY_COMPONENT_CATEGORIES,
  JOURNEY_COMPONENT_STATUSES,
  type JourneyComponentCategory,
  type JourneyComponentStatus,
} from "../../../shared/journeyArchitecture";

const CATEGORY_LABELS: Record<JourneyComponentCategory, string> = {
  intent_eligibility: "Intent & Eligibility",
  requirements: "Requirements",
  steps_process: "Steps & Process",
  organisations: "Organisations",
  documents: "Documents",
  costs_risks: "Costs & Risks",
  alternatives: "Alternatives",
  state_resume: "State & Resume",
  trust_compliance: "Trust & Compliance",
  analytics_monitoring: "Analytics & Monitoring",
  guidance_ai: "Guidance & AI",
  maps_location: "Maps & Location",
  offline: "Offline",
};

const STATUS_STYLES: Record<
  JourneyComponentStatus,
  { badge: string; label: string; dot: string }
> = {
  covered: {
    badge: "bg-green-100 text-green-800 border-green-200",
    label: "Covered",
    dot: "bg-green-500",
  },
  partial: {
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    label: "Partial",
    dot: "bg-amber-500",
  },
  missing: {
    badge: "bg-red-100 text-red-800 border-red-200",
    label: "Missing",
    dot: "bg-red-500",
  },
  not_applicable: {
    badge: "bg-gray-100 text-gray-600 border-gray-200",
    label: "N/A",
    dot: "bg-gray-400",
  },
};

export default function JourneyArchitectureMatrix() {
  const [selectedCategory, setSelectedCategory] = useState<
    JourneyComponentCategory | "all"
  >("all");
  const [selectedStatus, setSelectedStatus] = useState<
    JourneyComponentStatus | "all"
  >("all");

  const { data, isLoading } = trpc.journeyArchitecture.list.useQuery({
    category:
      selectedCategory !== "all" ? selectedCategory : undefined,
    status: selectedStatus !== "all" ? selectedStatus : undefined,
  });

  const { data: coverageStats } =
    trpc.journeyArchitecture.coverageStats.useQuery();

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <ContextualBackButton fallbackHref="/" />

        {/* Header */}
        <div className="mb-8">
          <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-2">
            Volume I · Chapter 6
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Journey Architecture
          </h1>
          <p className="text-gray-600 max-w-2xl">
            This matrix maps every required component of a complete citizen
            journey to its current implementation status. Gaps are documented
            honestly — never hidden or simulated.
          </p>
        </div>

        {/* Coverage score */}
        {coverageStats && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 mb-8">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-700">
                Overall Journey Coverage
              </span>
              <span className="text-2xl font-bold text-gray-900">
                {coverageStats.scorePercent}%
              </span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
              <div
                className="h-3 rounded-full bg-gradient-to-r from-green-500 to-emerald-400 transition-all"
                style={{ width: `${coverageStats.scorePercent}%` }}
              />
            </div>
            <div className="flex gap-4 mt-3 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                {coverageStats.covered} covered
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                {coverageStats.partial} partial
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                {coverageStats.missing} missing
              </span>
              <span className="text-gray-400">
                of {coverageStats.total} components
              </span>
            </div>
          </div>
        )}

        {/* Status filter */}
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => setSelectedStatus("all")}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              selectedStatus === "all"
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white text-gray-700 border-gray-300 hover:border-gray-500"
            }`}
          >
            All statuses
          </button>
          {JOURNEY_COMPONENT_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() =>
                setSelectedStatus(selectedStatus === s ? "all" : s)
              }
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                selectedStatus === s
                  ? `${STATUS_STYLES[s].badge} ring-2 ring-offset-1 ring-blue-500`
                  : `bg-white text-gray-700 border-gray-300 hover:border-gray-500`
              }`}
            >
              {STATUS_STYLES[s].label}
            </button>
          ))}
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              selectedCategory === "all"
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white text-gray-700 border-gray-300 hover:border-gray-500"
            }`}
          >
            All categories
          </button>
          {JOURNEY_COMPONENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() =>
                setSelectedCategory(
                  selectedCategory === cat ? "all" : cat
                )
              }
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                selectedCategory === cat
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-700 border-gray-300 hover:border-blue-400"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Component list */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-20 bg-gray-100 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {data?.items.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No components match the selected filters.
              </div>
            )}
            {data?.items.map((entry) => (
              <div
                key={entry.id}
                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                      STATUS_STYLES[entry.status].dot
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-gray-900">
                        {entry.label}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                          STATUS_STYLES[entry.status].badge
                        }`}
                      >
                        {STATUS_STYLES[entry.status].label}
                      </span>
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                        {CATEGORY_LABELS[entry.category]}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{entry.description}</p>

                    {/* Gap note */}
                    {entry.gapNote && (
                      <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1.5">
                        <span className="font-semibold shrink-0">Gap:</span>
                        <span>{entry.gapNote}</span>
                      </div>
                    )}

                    {/* Constitutional constraint */}
                    {entry.constitutionalConstraint && (
                      <div className="mt-1.5 flex items-start gap-1.5 text-xs text-purple-700 bg-purple-50 border border-purple-200 rounded px-2 py-1.5">
                        <span className="font-semibold shrink-0">
                          Constraint:
                        </span>
                        <span>{entry.constitutionalConstraint}</span>
                      </div>
                    )}

                    {/* Existing artifacts */}
                    {entry.existingArtifacts.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {entry.existingArtifacts.map((a) => (
                          <span
                            key={a}
                            className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-mono"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 p-4 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-500">
          <strong>Volume I · Chapter 6 — Journey Architecture.</strong> This
          matrix is a governance and reference document. All journey content
          flows through CKM and UDRE — never hardcoded. Gaps are documented
          honestly and will be addressed incrementally.
        </div>
      </div>
    </AppLayout>
  );
}
