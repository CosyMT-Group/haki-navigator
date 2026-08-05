/**
 * Volume I — Chapter 10: Adaptive Guidance Model
 * Page: /guidance-model
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import ContextualBackButton from "@/components/ContextualBackButton";
import {
  GUIDANCE_MODES,
  type GuidanceMode,
} from "../../../shared/guidanceModel";

const MODE_LABELS: Record<GuidanceMode, string> = {
  contextual_tooltip: "Tooltip",
  inline_explainer: "Inline Explainer",
  step_by_step: "Step-by-Step",
  decision_explainer: "Decision Explainer",
  gap_disclosure: "Gap Disclosure",
  emergency_signpost: "Emergency",
  offline_notice: "Offline Notice",
  ai_conversation: "AI Conversation",
  voice_guidance: "Voice",
  accessibility_adaptation: "Accessibility",
};

const STATUS_STYLES: Record<string, string> = {
  implemented: "bg-green-100 text-green-800 border-green-200",
  partial: "bg-amber-100 text-amber-800 border-amber-200",
  planned: "bg-blue-100 text-blue-800 border-blue-200",
  missing: "bg-red-100 text-red-800 border-red-200",
};

const OFFLINE_STYLES: Record<string, string> = {
  full: "text-green-700",
  partial: "text-amber-700",
  unavailable: "text-red-700",
};

export default function GuidanceModelMatrix() {
  const [selectedMode, setSelectedMode] = useState<GuidanceMode | "all">("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  const { data, isLoading } = trpc.guidanceModel.list.useQuery({
    mode: selectedMode !== "all" ? selectedMode : undefined,
    implementationStatus:
      selectedStatus !== "all"
        ? (selectedStatus as "implemented" | "partial" | "planned" | "missing")
        : undefined,
  });

  const { data: stats } = trpc.guidanceModel.stats.useQuery();

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <ContextualBackButton fallbackHref="/" />

        <div className="mb-8">
          <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-2">
            Volume I · Chapter 10
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Adaptive Guidance Model
          </h1>
          <p className="text-gray-600 max-w-2xl">
            This matrix documents every guidance mode in Haki Navigator — how
            citizens receive contextual help, what triggers each mode, and what
            constraints apply. AI guidance is clearly labelled and never
            substitutes for professional advice.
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
          {GUIDANCE_MODES.map((mode) => (
            <button
              key={mode}
              onClick={() => setSelectedMode(selectedMode === mode ? "all" : mode)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                selectedMode === mode
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-700 border-gray-300 hover:border-blue-400"
              }`}
            >
              {MODE_LABELS[mode]}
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
            {data?.items.map((entry) => (
              <div key={entry.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-semibold text-gray-900">{entry.label}</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[entry.implementationStatus]}`}>
                      {entry.implementationStatus}
                    </span>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                      {MODE_LABELS[entry.mode]}
                    </span>
                    <span className={`text-xs font-medium ${OFFLINE_STYLES[entry.offlineBehaviour]}`}>
                      Offline: {entry.offlineBehaviour}
                    </span>
                    {entry.professionalAdviceDisclaimer && (
                      <span className="text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full">
                        Requires disclaimer
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{entry.description}</p>

                  {/* Trigger types */}
                  <div className="flex flex-wrap gap-1 mb-2">
                    {entry.triggerTypes.map((tt) => (
                      <span key={tt} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                        {tt.replace(/_/g, " ")}
                      </span>
                    ))}
                  </div>

                  {entry.gapNote && (
                    <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1.5">
                      <span className="font-semibold shrink-0">Gap:</span>
                      <span>{entry.gapNote}</span>
                    </div>
                  )}
                  {entry.privacyNote && (
                    <div className="mt-1.5 flex items-start gap-1.5 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-1.5">
                      <span className="font-semibold shrink-0">Privacy:</span>
                      <span>{entry.privacyNote}</span>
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
            ))}
          </div>
        )}

        <div className="mt-8 p-4 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-500">
          <strong>Volume I · Chapter 10 — Adaptive Guidance Model.</strong> All guidance is inspectable and attributable. AI guidance is clearly labelled and never substitutes for professional legal, medical, or financial advice.
        </div>
      </div>
    </AppLayout>
  );
}
