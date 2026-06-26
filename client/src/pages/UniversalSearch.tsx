/**
 * UniversalSearch — Cross-entity search connected to all CKM entity types.
 * One search box. All entity types. No hardcoded categories.
 */
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  Search, Building2, GitBranch, Scale, BookOpen, MapPin,
  Briefcase, CalendarHeart, X, Loader2, ChevronRight,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import type { CKMEntityType } from "../../shared/ckm";

// ─── Entity Type Config ───────────────────────────────────────────────────────
const ENTITY_CONFIG: Record<string, { icon: React.ElementType; color: string; label: string; route: string }> = {
  organisation: { icon: Building2, color: "text-indigo-600 bg-indigo-50", label: "Organisation", route: "/knowledge/organisations" },
  workflow: { icon: GitBranch, color: "text-orange-600 bg-orange-50", label: "Workflow", route: "/knowledge/workflows" },
  law: { icon: Scale, color: "text-purple-600 bg-purple-50", label: "Law", route: "/knowledge/laws" },
  knowledge_article: { icon: BookOpen, color: "text-slate-600 bg-slate-50", label: "Article", route: "/knowledge/articles" },
  location: { icon: MapPin, color: "text-green-600 bg-green-50", label: "Office", route: "/knowledge/locations" },
  service: { icon: Briefcase, color: "text-cyan-600 bg-cyan-50", label: "Service", route: "/knowledge/services" },
  life_event: { icon: CalendarHeart, color: "text-pink-600 bg-pink-50", label: "Life Event", route: "/navigate" },
};

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function UniversalSearch() {
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();
  const debouncedQuery = useDebounce(query, 300);

  const { data: results, isLoading } = trpc.ckm.search.useQuery(
    { query: debouncedQuery, jurisdictionCode: "KE", limit: 30 },
    { enabled: debouncedQuery.length >= 2 }
  );

  function handleResultClick(result: { entityType: string; slug: string | null; title: string }) {
    const cfg = ENTITY_CONFIG[result.entityType];
    if (!cfg) return;
    if (result.slug) {
      navigate(`${cfg.route}/${result.slug}`);
    } else {
      navigate(cfg.route);
    }
  }

  // Group results by entity type
  const grouped: Record<string, typeof results> = {};
  if (results) {
    for (const r of results) {
      if (!grouped[r.entityType]) grouped[r.entityType] = [];
      grouped[r.entityType]!.push(r);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Search</h1>
        <p className="text-sm text-gray-500 mt-1">Search across all organisations, workflows, laws, articles, and more.</p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <Input
          autoFocus
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="e.g. national ID, birth certificate, NHIF, land title..."
          className="pl-10 pr-10 h-12 text-base"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Loading */}
      {isLoading && debouncedQuery.length >= 2 && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          Searching...
        </div>
      )}

      {/* Results */}
      {results && results.length === 0 && debouncedQuery.length >= 2 && (
        <div className="text-center py-10 text-gray-400">
          <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No results for "{debouncedQuery}"</p>
          <p className="text-xs mt-1">Try describing your situation instead — the AI will help you navigate.</p>
          <button
            onClick={() => navigate(`/navigate?situation=${encodeURIComponent(debouncedQuery)}`)}
            className="mt-4 text-sm text-blue-600 hover:underline flex items-center gap-1 mx-auto"
          >
            Ask the AI about this
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {results && results.length > 0 && (
        <div className="space-y-6">
          {Object.entries(grouped).map(([entityType, items]) => {
            const cfg = ENTITY_CONFIG[entityType];
            if (!cfg || !items) return null;
            const Icon = cfg.icon;
            return (
              <div key={entityType}>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`p-1.5 rounded-md ${cfg.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{cfg.label}s</span>
                  <Badge variant="secondary" className="text-xs">{items.length}</Badge>
                </div>
                <div className="space-y-1">
                  {items.map(item => (
                    <button
                      key={`${item.entityType}-${item.id}`}
                      onClick={() => handleResultClick(item)}
                      className="w-full flex items-start gap-3 p-3 rounded-lg border bg-white hover:bg-gray-50 transition-colors text-left"
                    >
                      <div className={`p-1.5 rounded-md flex-shrink-0 ${cfg.color}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.title}</p>
                        {item.summary && (
                          <p className="text-xs text-gray-500 truncate mt-0.5">{item.summary}</p>
                        )}
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Prompt to use AI for complex queries */}
      {debouncedQuery.length >= 2 && (
        <div className="border border-blue-200 bg-blue-50 rounded-xl p-4">
          <p className="text-sm text-blue-800 font-medium mb-1">Not finding what you need?</p>
          <p className="text-xs text-blue-700 mb-3">
            Describe your situation in plain language and the AI will guide you step by step.
          </p>
          <button
            onClick={() => navigate(`/navigate?situation=${encodeURIComponent(debouncedQuery)}`)}
            className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1"
          >
            Get AI guidance for "{debouncedQuery}"
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
