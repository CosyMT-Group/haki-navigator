/**
 * Volume I — Chapter 5: Universal Interaction Model
 * Page: /interaction-capabilities
 *
 * Displays the canonical interaction capability matrix with category
 * filter, status badges, and honest gap indicators.
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import ContextualBackButton from "@/components/ContextualBackButton";
import {
  INTERACTION_CATEGORIES,
  INTERACTION_MODE_STATUSES,
  type InteractionCategory,
  type InteractionModeStatus,
} from "../../../shared/interactionCapabilities";

const CATEGORY_LABELS: Record<InteractionCategory, string> = {
  touch_web: "Touch & Web",
  search: "Search",
  maps_location: "Maps & Location",
  offline: "Offline",
  accessibility: "Accessibility",
  voice: "Voice",
  camera_ocr: "Camera & OCR",
  multilingual: "Multilingual",
  anonymous_guest: "Anonymous / Guest",
  ai_conversation: "AI Conversation",
  notifications: "Notifications",
};

const STATUS_STYLES: Record<
  InteractionModeStatus,
  { badge: string; label: string }
> = {
  available: { badge: "bg-green-100 text-green-800 border-green-200", label: "Available" },
  partial: { badge: "bg-amber-100 text-amber-800 border-amber-200", label: "Partial" },
  planned: { badge: "bg-blue-100 text-blue-800 border-blue-200", label: "Planned" },
  missing: { badge: "bg-red-100 text-red-800 border-red-200", label: "Missing" },
};

export default function InteractionCapabilityMatrix() {
  const [selectedCategory, setSelectedCategory] = useState<
    InteractionCategory | "all"
  >("all");
  const [selectedStatus, setSelectedStatus] = useState<
    InteractionModeStatus | "all"
  >("all");

  const { data, isLoading } = trpc.interactionCapabilities.list.useQuery({
    category:
      selectedCategory !== "all" ? selectedCategory : undefined,
    status: selectedStatus !== "all" ? selectedStatus : undefined,
  });

  const { data: summary } =
    trpc.interactionCapabilities.statusSummary.useQuery();

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <ContextualBackButton fallbackHref="/accessibility" />

        {/* Header */}
        <div className="mb-8">
          <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-2">
            Volume I · Chapter 5
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Universal Interaction Model
          </h1>
          <p className="text-gray-600 max-w-2xl">
            This matrix documents every interaction mode supported by Haki
            Navigator — what is available, what is partial, what is planned, and
            what is honestly absent. Gaps are never hidden.
          </p>
        </div>

        {/* Summary bar */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {INTERACTION_MODE_STATUSES.map((s) => (
              <div
                key={s}
                className={`rounded-lg border p-3 text-center cursor-pointer transition-all ${
                  selectedStatus === s
                    ? "ring-2 ring-offset-1 ring-blue-500"
                    : ""
                } ${STATUS_STYLES[s].badge}`}
                onClick={() =>
                  setSelectedStatus(selectedStatus === s ? "all" : s)
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) =>
                  e.key === "Enter" &&
                  setSelectedStatus(selectedStatus === s ? "all" : s)
                }
                aria-pressed={selectedStatus === s}
              >
                <div className="text-2xl font-bold">
                  {summary[s as keyof typeof summary]}
                </div>
                <div className="text-xs font-medium mt-1">
                  {STATUS_STYLES[s].label}
                </div>
              </div>
            ))}
          </div>
        )}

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
          {INTERACTION_CATEGORIES.map((cat) => (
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

        {/* Capability list */}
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
                No capabilities match the selected filters.
              </div>
            )}
            {data?.items.map((entry) => (
              <div
                key={entry.id}
                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between gap-3">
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

                    {/* Privacy note */}
                    {entry.privacyNote && (
                      <div className="mt-1.5 flex items-start gap-1.5 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-1.5">
                        <span className="font-semibold shrink-0">Privacy:</span>
                        <span>{entry.privacyNote}</span>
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
          <strong>Volume I · Chapter 5 — Universal Interaction Model.</strong>{" "}
          This matrix is a capability reference only. It does not collect or
          infer user behaviour. Capabilities marked as "planned" or "missing"
          will surface an honest gap message in the relevant UI surface.
        </div>
      </div>
    </AppLayout>
  );
}
