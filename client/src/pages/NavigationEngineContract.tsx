/**
 * Volume I — Chapter 7: Navigation Engine
 * Page: /navigation-engine
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import ContextualBackButton from "@/components/ContextualBackButton";
import {
  ROUTING_MODES,
  type RoutingMode,
} from "../../../shared/navigationEngine";

const MODE_STYLES: Record<RoutingMode, { badge: string; label: string }> = {
  deterministic: { badge: "bg-green-100 text-green-800 border-green-200", label: "Deterministic" },
  suggestive: { badge: "bg-blue-100 text-blue-800 border-blue-200", label: "Suggestive" },
  emergency: { badge: "bg-red-100 text-red-800 border-red-200", label: "Emergency" },
  offline: { badge: "bg-amber-100 text-amber-800 border-amber-200", label: "Offline" },
  degraded: { badge: "bg-gray-100 text-gray-700 border-gray-200", label: "Degraded" },
};

const STATUS_STYLES: Record<string, string> = {
  implemented: "bg-green-100 text-green-800 border-green-200",
  partial: "bg-amber-100 text-amber-800 border-amber-200",
  planned: "bg-blue-100 text-blue-800 border-blue-200",
  missing: "bg-red-100 text-red-800 border-red-200",
};

export default function NavigationEngineContract() {
  const [selectedMode, setSelectedMode] = useState<RoutingMode | "all">("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  const { data, isLoading } = trpc.navigationEngine.list.useQuery({
    routingMode: selectedMode !== "all" ? selectedMode : undefined,
    implementationStatus:
      selectedStatus !== "all"
        ? (selectedStatus as "implemented" | "partial" | "planned" | "missing")
        : undefined,
  });

  const { data: stats } = trpc.navigationEngine.stats.useQuery();

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <ContextualBackButton fallbackHref="/" />

        <div className="mb-8">
          <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-2">
            Volume I · Chapter 7
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Navigation Engine Contract
          </h1>
          <p className="text-gray-600 max-w-2xl">
            This document defines every resolution strategy used by the Haki
            Navigator routing engine — how intents are resolved, what signals
            are used, and what fallbacks apply. Gaps are documented honestly.
          </p>
        </div>

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {(["implemented", "partial", "planned", "missing"] as const).map((s) => (
              <div
                key={s}
                className={`rounded-lg border p-3 text-center cursor-pointer transition-all ${
                  selectedStatus === s ? "ring-2 ring-offset-1 ring-blue-500" : ""
                } ${STATUS_STYLES[s]}`}
                onClick={() => setSelectedStatus(selectedStatus === s ? "all" : s)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setSelectedStatus(selectedStatus === s ? "all" : s)}
                aria-pressed={selectedStatus === s}
              >
                <div className="text-2xl font-bold">{stats[s]}</div>
                <div className="text-xs font-medium mt-1 capitalize">{s}</div>
              </div>
            ))}
          </div>
        )}

        {/* Mode filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setSelectedMode("all")}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              selectedMode === "all"
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white text-gray-700 border-gray-300 hover:border-gray-500"
            }`}
          >
            All modes
          </button>
          {ROUTING_MODES.map((mode) => (
            <button
              key={mode}
              onClick={() => setSelectedMode(selectedMode === mode ? "all" : mode)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                selectedMode === mode
                  ? `${MODE_STYLES[mode].badge} ring-2 ring-offset-1 ring-blue-500`
                  : "bg-white text-gray-700 border-gray-300 hover:border-gray-500"
              }`}
            >
              {MODE_STYLES[mode].label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {data?.items.length === 0 && (
              <div className="text-center py-12 text-gray-500">No strategies match the selected filters.</div>
            )}
            {data?.items.map((entry) => (
              <div key={entry.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-gray-900">{entry.label}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${MODE_STYLES[entry.routingMode].badge}`}>
                        {MODE_STYLES[entry.routingMode].label}
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[entry.implementationStatus]}`}>
                        {entry.implementationStatus}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{entry.description}</p>
                    <p className="text-xs text-gray-500 italic">{entry.rationale}</p>
                    {entry.gapNote && (
                      <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1.5">
                        <span className="font-semibold shrink-0">Gap:</span>
                        <span>{entry.gapNote}</span>
                      </div>
                    )}
                    {entry.constitutionalConstraint && (
                      <div className="mt-1.5 flex items-start gap-1.5 text-xs text-purple-700 bg-purple-50 border border-purple-200 rounded px-2 py-1.5">
                        <span className="font-semibold shrink-0">Constraint:</span>
                        <span>{entry.constitutionalConstraint}</span>
                      </div>
                    )}
                    {entry.existingArtifacts.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {entry.existingArtifacts.map((a) => (
                          <span key={a} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-mono">{a}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 p-4 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-500">
          <strong>Volume I · Chapter 7 — Navigation Engine Contract.</strong> This document is a governance reference. All routing decisions must be inspectable and rationale-exposed. No routing decision may fabricate content not present in CKM or UDRE.
        </div>
      </div>
    </AppLayout>
  );
}
