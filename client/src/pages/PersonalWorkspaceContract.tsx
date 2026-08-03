/**
 * Volume I — Chapter 9: Privacy-First Personal Workspace
 * Page: /personal-workspace
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import ContextualBackButton from "@/components/ContextualBackButton";
import {
  WORKSPACE_DATA_CATEGORIES,
  CONSENT_BASIS_TYPES,
  type WorkspaceDataCategory,
  type ConsentBasisType,
} from "../../../shared/personalWorkspace";

const CATEGORY_LABELS: Record<WorkspaceDataCategory, string> = {
  profile: "Profile",
  journey_history: "Journey History",
  saved_items: "Saved Items",
  household: "Household",
  documents: "Documents",
  archetype_preference: "Archetype",
  county_preference: "County",
  notification_preferences: "Notifications",
  accessibility_settings: "Accessibility",
  consent_records: "Consent Records",
  audit_log: "Audit Log",
};

const CONSENT_STYLES: Record<ConsentBasisType, string> = {
  explicit_opt_in: "bg-green-100 text-green-800 border-green-200",
  functional_necessity: "bg-blue-100 text-blue-800 border-blue-200",
  legitimate_interest: "bg-amber-100 text-amber-800 border-amber-200",
  not_collected: "bg-gray-100 text-gray-600 border-gray-200",
};

const STATUS_STYLES: Record<string, string> = {
  implemented: "bg-green-100 text-green-800 border-green-200",
  partial: "bg-amber-100 text-amber-800 border-amber-200",
  planned: "bg-blue-100 text-blue-800 border-blue-200",
  missing: "bg-red-100 text-red-800 border-red-200",
};

export default function PersonalWorkspaceContract() {
  const [selectedCategory, setSelectedCategory] = useState<WorkspaceDataCategory | "all">("all");

  const { data, isLoading } = trpc.personalWorkspace.list.useQuery({
    category: selectedCategory !== "all" ? selectedCategory : undefined,
  });

  const { data: stats } = trpc.personalWorkspace.stats.useQuery();

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <ContextualBackButton fallbackHref="/profile" />

        <div className="mb-8">
          <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-2">
            Volume I · Chapter 9
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Privacy-First Personal Workspace
          </h1>
          <p className="text-gray-600 max-w-2xl">
            This document defines every category of personal data stored by
            Haki Navigator — the consent basis, retention policy, and your
            rights to export or delete each category. No data is stored without
            your explicit consent.
          </p>
        </div>

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-green-800">{stats.exportableCount}</div>
              <div className="text-xs font-medium text-green-700 mt-1">Exportable</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-blue-800">{stats.deletableCount}</div>
              <div className="text-xs font-medium text-blue-700 mt-1">Deletable</div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-amber-800">{stats.partial}</div>
              <div className="text-xs font-medium text-amber-700 mt-1">Partial</div>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
              <div className="text-xs font-medium text-gray-600 mt-1">Total categories</div>
            </div>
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
          {WORKSPACE_DATA_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(selectedCategory === cat ? "all" : cat)}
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
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-gray-900">{entry.label}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[entry.implementationStatus]}`}>
                        {entry.implementationStatus}
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${CONSENT_STYLES[entry.consentBasis]}`}>
                        {entry.consentBasis.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{entry.description}</p>

                    {/* Rights row */}
                    <div className="flex flex-wrap gap-3 text-xs mb-2">
                      <span className={entry.exportable ? "text-green-700 font-medium" : "text-gray-400"}>
                        {entry.exportable ? "✓ Exportable" : "✗ Not exportable"}
                      </span>
                      <span className={entry.deletable ? "text-green-700 font-medium" : "text-red-700 font-medium"}>
                        {entry.deletable ? "✓ Deletable" : "✗ Immutable"}
                      </span>
                      <span className={entry.encryptedAtRest ? "text-blue-700 font-medium" : "text-gray-400"}>
                        {entry.encryptedAtRest ? "✓ Encrypted at rest" : "Not encrypted"}
                      </span>
                      <span className="text-gray-500">
                        Retention: {entry.retentionPolicy.replace(/_/g, " ")}
                      </span>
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
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 p-4 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-500">
          <strong>Volume I · Chapter 9 — Privacy-First Personal Workspace.</strong> All personal data is citizen-controlled. You can export or delete any deletable category at any time from your Profile page.
        </div>
      </div>
    </AppLayout>
  );
}
