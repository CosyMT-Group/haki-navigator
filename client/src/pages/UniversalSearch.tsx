/**
 * UniversalSearch — Feature Implementation 01 (FI-01)
 *
 * Citizen-facing search page backed by the UDRE cross-entity query endpoint.
 * Searches across: CKM Workflows, Life Events, Knowledge Articles, and
 * Taxonomy Categories in a single request.
 *
 * FI-07 addition: Emergency Fast-Path intercept.
 * When udre.query returns an emergencyRedirect payload, the page immediately
 * renders a full-screen emergency banner with a one-tap navigation button to
 * /emergency, bypassing all standard search results and the orchestrator.
 *
 * Design: deterministic DB search first; AI guidance fallback always visible.
 */
import { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useLocation } from "wouter";
import { Search, X, Loader2, ChevronRight, Sparkles, AlertTriangle, Phone } from "lucide-react";
import { trpc } from "../lib/trpc";
import { Input } from "../components/ui/input";
import UDREResultRenderer from "../components/UDREResultRenderer";

// ─── Debounce hook ────────────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ─── Emergency Banner ─────────────────────────────────────────────────────────

interface EmergencyBannerProps {
  message: string;
  keyword: string;
  onNavigate: () => void;
}

function EmergencyBanner({ message, keyword, onNavigate }: EmergencyBannerProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-xl border-2 border-red-500 bg-red-50 p-5 flex flex-col gap-4"
    >
      {/* Icon + heading */}
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 bg-red-100 rounded-full p-2">
          <AlertTriangle className="w-5 h-5 text-red-600" aria-hidden="true" />
        </div>
        <div>
          <p className="text-base font-semibold text-red-800">
            Emergency situation detected
          </p>
          <p className="text-sm text-red-700 mt-0.5">{message}</p>
        </div>
      </div>

      {/* Matched keyword context */}
      <p className="text-xs text-red-600 bg-red-100 rounded px-2 py-1 w-fit">
        Matched: <span className="font-medium">"{keyword}"</span>
      </p>

      {/* CTA */}
      <button
        onClick={onNavigate}
        className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-semibold text-sm rounded-lg py-3 px-4 transition-colors"
        aria-label="Go to emergency services page"
      >
        <Phone className="w-4 h-4" aria-hidden="true" />
        View emergency contacts &amp; guidance
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>

      {/* Reassurance note */}
      <p className="text-xs text-red-500 text-center">
        You will find one-tap dial buttons for police, ambulance, and crisis lines.
      </p>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function UniversalSearch() {
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();
  const debouncedQuery = useDebounce(query, 300);

  const { data, isLoading } = trpc.udre.query.useQuery(
    { query: debouncedQuery, jurisdictionCode: "KE", limit: 20 },
    { enabled: debouncedQuery.length >= 1 }
  );

  const results  = data?.results ?? [];
  const total    = data?.total   ?? 0;
  const hasQuery = debouncedQuery.length >= 1;

  // FI-07: Emergency Fast-Path — extract the redirect payload if present
  const emergencyRedirect = (data as any)?.emergencyRedirect as
    | { matched: boolean; keyword: string; route: string; message: string }
    | undefined;

  const isEmergency = emergencyRedirect?.matched === true;

  return (
    <AppLayout>
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Search</h1>
        <p className="text-sm text-gray-500 mt-1">
          Search across workflows, life events, articles, and service categories.
        </p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. national ID, birth certificate, NHIF, land title…"
          className="pl-10 pr-10 h-12 text-base"
          aria-label="Search"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Loading state */}
      {isLoading && hasQuery && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          Searching…
        </div>
      )}

      {/* FI-07: Emergency Fast-Path banner — shown instead of standard results */}
      {!isLoading && isEmergency && emergencyRedirect && (
        <EmergencyBanner
          message={emergencyRedirect.message}
          keyword={emergencyRedirect.keyword}
          onNavigate={() => navigate(emergencyRedirect.route)}
        />
      )}

      {/* Standard results — only shown when NOT an emergency */}
      {!isLoading && hasQuery && !isEmergency && (
        <UDREResultRenderer
          results={results}
          query={debouncedQuery}
          total={total}
        />
      )}

      {/* AI guidance prompt — always visible when user has typed and NOT an emergency */}
      {hasQuery && !isEmergency && (
        <div className="border border-blue-200 bg-blue-50 rounded-xl p-4">
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm text-blue-800 font-medium mb-1">
                Not finding what you need?
              </p>
              <p className="text-xs text-blue-700 mb-3">
                Describe your situation in plain language and the AI will guide
                you step by step.
              </p>
              <button
                onClick={() =>
                  navigate(
                    `/navigate?situation=${encodeURIComponent(debouncedQuery)}`
                  )
                }
                className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1"
              >
                Get AI guidance for "{debouncedQuery}"
                <ChevronRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </AppLayout>
  );
}
