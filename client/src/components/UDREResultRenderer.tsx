/**
 * UDREResultRenderer — Feature Implementation 01 (FI-01)
 *
 * Renders normalised results returned by the `udre.query` tRPC procedure.
 * Each entity type has its own visual treatment; the component is deliberately
 * stateless and purely presentational — all data fetching lives in the caller.
 *
 * Entity priority order (matches backend ranking):
 *   workflow > life_event > knowledge_article > taxonomy
 */
import { useLocation } from "wouter";
import {
  GitBranch,
  CalendarHeart,
  BookOpen,
  Tag,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ChevronRight,
  Layers,
} from "lucide-react";
import { Badge } from "./ui/badge";

// ─── Types ────────────────────────────────────────────────────────────────────

export type UDREQueryResultItem = {
  entityType: "workflow" | "life_event" | "knowledge_article" | "taxonomy";
  id: number;
  slug: string | null;
  title: string;
  summary: string | null;
  urgency?: string | null;
  domainTag?: string | null;
  verificationStatus?: string | null;
  estimatedDays?: number | null;
  icon?: string | null;
  colorToken?: string | null;
};

// ─── Entity Config ────────────────────────────────────────────────────────────

const ENTITY_CONFIG = {
  workflow: {
    icon: GitBranch,
    color: "text-orange-600 bg-orange-50 border-orange-100",
    badgeColor: "bg-orange-100 text-orange-700",
    label: "Workflow",
    // FI-03: workflow cards route through the Context Intake before the Orchestrator
    route: "/intake",
  },
  life_event: {
    icon: CalendarHeart,
    color: "text-pink-600 bg-pink-50 border-pink-100",
    badgeColor: "bg-pink-100 text-pink-700",
    label: "Life Event",
    route: "/navigate",
  },
  knowledge_article: {
    icon: BookOpen,
    color: "text-slate-600 bg-slate-50 border-slate-100",
    badgeColor: "bg-slate-100 text-slate-700",
    label: "Article",
    route: "/knowledge/articles",
  },
  taxonomy: {
    icon: Tag,
    color: "text-teal-600 bg-teal-50 border-teal-100",
    badgeColor: "bg-teal-100 text-teal-700",
    label: "Category",
    route: "/navigate",
  },
} as const;

// ─── Urgency Badge ────────────────────────────────────────────────────────────

const URGENCY_LABELS: Record<string, { label: string; className: string }> = {
  immediate:       { label: "Urgent",       className: "bg-red-100 text-red-700" },
  within_30_days:  { label: "Within 30 days", className: "bg-amber-100 text-amber-700" },
  within_90_days:  { label: "Within 90 days", className: "bg-yellow-100 text-yellow-700" },
  anytime:         { label: "Anytime",      className: "bg-gray-100 text-gray-600" },
};

function UrgencyBadge({ urgency }: { urgency: string }) {
  const cfg = URGENCY_LABELS[urgency] ?? URGENCY_LABELS.anytime;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-1.5 py-0.5 rounded ${cfg.className}`}>
      <AlertTriangle className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

// ─── Verification Badge ───────────────────────────────────────────────────────

function VerificationBadge({ status }: { status: string }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 px-1.5 py-0.5 rounded">
        <ShieldCheck className="w-3 h-3" />
        Verified
      </span>
    );
  }
  return null;
}

// ─── Single Result Card ───────────────────────────────────────────────────────

function ResultCard({ item, onClick }: { item: UDREQueryResultItem; onClick: () => void }) {
  const cfg = ENTITY_CONFIG[item.entityType];
  const Icon = cfg.icon;

  return (
    <button
      onClick={onClick}
      className="w-full flex items-start gap-3 p-3 rounded-lg border bg-white hover:bg-gray-50 active:bg-gray-100 transition-colors text-left group"
    >
      {/* Entity icon */}
      <div className={`p-1.5 rounded-md flex-shrink-0 border ${cfg.color}`}>
        <Icon className="w-3.5 h-3.5" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate leading-snug">{item.title}</p>

        {/* Meta badges */}
        <div className="flex flex-wrap items-center gap-1.5 mt-1">
          {item.urgency && item.urgency !== "anytime" && (
            <UrgencyBadge urgency={item.urgency} />
          )}
          {item.verificationStatus && (
            <VerificationBadge status={item.verificationStatus} />
          )}
          {item.domainTag && (
            <span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
              {item.domainTag}
            </span>
          )}
          {item.estimatedDays != null && (
            <span className="inline-flex items-center gap-1 text-xs text-gray-500">
              <Clock className="w-3 h-3" />
              ~{item.estimatedDays}d
            </span>
          )}
        </div>

        {/* Summary */}
        {item.summary && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">{item.summary}</p>
        )}
      </div>

      {/* Arrow */}
      <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5 group-hover:text-gray-600 transition-colors" />
    </button>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────

function SectionHeader({
  entityType,
  count,
}: {
  entityType: keyof typeof ENTITY_CONFIG;
  count: number;
}) {
  const cfg = ENTITY_CONFIG[entityType];
  const Icon = cfg.icon;
  return (
    <div className="flex items-center gap-2 mb-2">
      <div className={`p-1.5 rounded-md border ${cfg.color}`}>
        <Icon className="w-3.5 h-3.5" />
      </div>
      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {cfg.label}s
      </span>
      <Badge variant="secondary" className="text-xs">
        {count}
      </Badge>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface UDREResultRendererProps {
  results: UDREQueryResultItem[];
  query: string;
  total: number;
}

export default function UDREResultRenderer({
  results,
  query,
  total,
}: UDREResultRendererProps) {
  const [, navigate] = useLocation();

  function handleClick(item: UDREQueryResultItem) {
    const cfg = ENTITY_CONFIG[item.entityType];
    if (item.slug) {
      navigate(`${cfg.route}/${item.slug}`);
    } else {
      navigate(cfg.route);
    }
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-10 text-gray-400">
        <Layers className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p className="text-sm">No results for "{query}"</p>
        <p className="text-xs mt-1">
          Try describing your situation — the AI will guide you step by step.
        </p>
        <button
          onClick={() => navigate(`/navigate?situation=${encodeURIComponent(query)}`)}
          className="mt-4 text-sm text-blue-600 hover:underline flex items-center gap-1 mx-auto"
        >
          Ask the AI about this
          <ChevronRight className="w-3 h-3" />
        </button>
      </div>
    );
  }

  // Group by entity type in priority order
  const ORDER: Array<keyof typeof ENTITY_CONFIG> = [
    "workflow",
    "life_event",
    "knowledge_article",
    "taxonomy",
  ];

  const grouped = ORDER.reduce<Record<string, UDREQueryResultItem[]>>((acc, type) => {
    const items = results.filter((r) => r.entityType === type);
    if (items.length > 0) acc[type] = items;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Result count */}
      {total > results.length && (
        <p className="text-xs text-gray-400 text-right">
          Showing {results.length} of {total} results
        </p>
      )}

      {Object.entries(grouped).map(([entityType, items]) => (
        <div key={entityType}>
          <SectionHeader
            entityType={entityType as keyof typeof ENTITY_CONFIG}
            count={items.length}
          />
          <div className="space-y-1.5">
            {items.map((item) => (
              <ResultCard
                key={`${item.entityType}-${item.id}`}
                item={item}
                onClick={() => handleClick(item)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
