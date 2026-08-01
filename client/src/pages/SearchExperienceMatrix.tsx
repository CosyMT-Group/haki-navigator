/**
 * Volume I — Chapter 8: Search Experience
 * Page: /search-experience
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import ContextualBackButton from "@/components/ContextualBackButton";
import {
  SEARCH_MODALITIES,
  type SearchModality,
} from "../../../shared/searchExperience";

const MODALITY_LABELS: Record<SearchModality, string> = {
  text: "Text",
  voice: "Voice",
  image_ocr: "Image/OCR",
  barcode_qr: "Barcode/QR",
  natural_language: "Natural Language",
  semantic: "Semantic",
  personalised: "Personalised",
  offline: "Offline",
};

const STATUS_STYLES: Record<string, string> = {
  implemented: "bg-green-100 text-green-800 border-green-200",
  partial: "bg-amber-100 text-amber-800 border-amber-200",
  planned: "bg-blue-100 text-blue-800 border-blue-200",
  missing: "bg-red-100 text-red-800 border-red-200",
};

const OFFLINE_STYLES: Record<string, string> = {
  full: "text-green-700",
  cached_only: "text-amber-700",
  unavailable: "text-red-700",
};

export default function SearchExperienceMatrix() {
  const [selectedModality, setSelectedModality] = useState<SearchModality | "all">("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  const { data, isLoading } = trpc.searchExperience.list.useQuery({
    modality: selectedModality !== "all" ? selectedModality : undefined,
    implementationStatus:
      selectedStatus !== "all"
        ? (selectedStatus as "implemented" | "partial" | "planned" | "missing")
        : undefined,
  });

  const { data: stats } = trpc.searchExperience.stats.useQuery();
  const { data: coverage } = trpc.searchExperience.corpusCoverage.useQuery();

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <ContextualBackButton fallbackHref="/interaction-capabilities" />

        <div className="mb-8">
          <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-2">
            Volume I · Chapter 8
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Search Experience Matrix
          </h1>
          <p className="text-gray-600 max-w-2xl">
            This matrix documents every search modality supported by Haki
            Navigator — what works, what is partial, and what is honestly
            absent. Privacy constraints are surfaced inline.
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

        {/* Corpus coverage mini-table */}
        {coverage && (
          <div className="mb-8 bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
              <span className="text-sm font-semibold text-gray-700">Corpus Coverage</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-0 divide-x divide-y divide-gray-100">
              {coverage.map((c) => (
                <div key={c.corpusType} className="p-3 text-center">
                  <div className="text-xs text-gray-500 capitalize mb-1">{c.corpusType.replace(/_/g, " ")}</div>
                  <div className="flex justify-center gap-1">
                    {c.implemented > 0 && <span className="w-2 h-2 rounded-full bg-green-500" title={`${c.implemented} implemented`} />}
                    {c.partial > 0 && <span className="w-2 h-2 rounded-full bg-amber-500" title={`${c.partial} partial`} />}
                    {c.missing > 0 && <span className="w-2 h-2 rounded-full bg-red-500" title={`${c.missing} missing`} />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modality filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setSelectedModality("all")}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              selectedModality === "all"
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white text-gray-700 border-gray-300 hover:border-gray-500"
            }`}
          >
            All modalities
          </button>
          {SEARCH_MODALITIES.map((m) => (
            <button
              key={m}
              onClick={() => setSelectedModality(selectedModality === m ? "all" : m)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                selectedModality === m
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-700 border-gray-300 hover:border-blue-400"
              }`}
            >
              {MODALITY_LABELS[m]}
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
              <div className="text-center py-12 text-gray-500">No capabilities match the selected filters.</div>
            )}
            {data?.items.map((entry) => (
              <div key={entry.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-gray-900">{entry.label}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[entry.implementationStatus]}`}>
                        {entry.implementationStatus}
                      </span>
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                        {MODALITY_LABELS[entry.modality]}
                      </span>
                      <span className={`text-xs font-medium ${OFFLINE_STYLES[entry.offlineBehaviour]}`}>
                        Offline: {entry.offlineBehaviour.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{entry.description}</p>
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
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 p-4 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-500">
          <strong>Volume I · Chapter 8 — Search Experience Matrix.</strong> All search results come from the CKM/UDRE corpus only. No results are fabricated. Privacy constraints are surfaced inline for each modality.
        </div>
      </div>
    </AppLayout>
  );
}
