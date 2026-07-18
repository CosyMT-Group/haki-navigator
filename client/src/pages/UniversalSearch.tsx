/**
 * UniversalSearch — Feature Implementation 01 (FI-01)
 *
 * Citizen-facing search page backed by the UDRE cross-entity query endpoint.
 * Searches across: CKM Workflows, Life Events, Knowledge Articles, and
 * Taxonomy Categories in a single request.
 *
 * Design: deterministic DB search first; AI guidance fallback always visible.
 */
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Search, X, Loader2, ChevronRight, Sparkles } from "lucide-react";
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function UniversalSearch() {
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();
  const debouncedQuery = useDebounce(query, 300);

  const { data, isLoading } = trpc.udre.query.useQuery(
    { query: debouncedQuery, jurisdictionCode: "KE", limit: 20 },
    { enabled: debouncedQuery.length >= 1 }
  );

  const results = data?.results ?? [];
  const total   = data?.total   ?? 0;
  const hasQuery = debouncedQuery.length >= 1;

  return (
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
          <Loader2 className="w-4 h-4 animate-spin" />
          Searching…
        </div>
      )}

      {/* Results */}
      {!isLoading && hasQuery && (
        <UDREResultRenderer
          results={results}
          query={debouncedQuery}
          total={total}
        />
      )}

      {/* AI guidance prompt — always visible when user has typed */}
      {hasQuery && (
        <div className="border border-blue-200 bg-blue-50 rounded-xl p-4">
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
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
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
