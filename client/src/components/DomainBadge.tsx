/**
 * DomainBadge.tsx
 * Data-driven domain badge.
 *
 * Previously used a hardcoded DOMAIN_CONFIG record.
 * Now resolves label and colour from the taxonomy_categories table via the
 * taxonomy.list tRPC query, keyed by journeyDomain.
 *
 * STATIC_FALLBACK is used only while the query is loading or if the DB is
 * unavailable. It is NOT the source of truth — the DB is.
 *
 * To add a new domain: add a row to taxonomy_categories with the desired
 * journeyDomain value. No code change required here.
 */
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Compass,
  Scale,
  Heart,
  GraduationCap,
  Briefcase,
  Building2,
  Banknote,
  Home,
  Globe,
  Sprout,
  Car,
  Zap,
  Leaf,
  Users,
  Gift,
  Landmark,
} from "lucide-react";

// ─── Static fallback (loading / DB unavailable) ───────────────────────────────
const STATIC_FALLBACK: Record<string, {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
}> = {
  government:  { label: "Government",        icon: Landmark,      colorClass: "bg-blue-50 text-blue-700 border border-blue-200" },
  legal:       { label: "Legal & Justice",   icon: Scale,         colorClass: "bg-purple-50 text-purple-700 border border-purple-200" },
  healthcare:  { label: "Healthcare",        icon: Heart,         colorClass: "bg-rose-50 text-rose-700 border border-rose-200" },
  education:   { label: "Education",         icon: GraduationCap, colorClass: "bg-amber-50 text-amber-700 border border-amber-200" },
  employment:  { label: "Employment",        icon: Briefcase,     colorClass: "bg-teal-50 text-teal-700 border border-teal-200" },
  business:    { label: "Business",          icon: Building2,     colorClass: "bg-indigo-50 text-indigo-700 border border-indigo-200" },
  finance:     { label: "Finance",           icon: Banknote,      colorClass: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  housing:     { label: "Housing & Land",    icon: Home,          colorClass: "bg-orange-50 text-orange-700 border border-orange-200" },
  immigration: { label: "Immigration",       icon: Globe,         colorClass: "bg-cyan-50 text-cyan-700 border border-cyan-200" },
  agriculture: { label: "Agriculture",       icon: Sprout,        colorClass: "bg-green-50 text-green-700 border border-green-200" },
  transport:   { label: "Transport",         icon: Car,           colorClass: "bg-cyan-50 text-cyan-700 border border-cyan-200" },
  utilities:   { label: "Utilities",         icon: Zap,           colorClass: "bg-teal-50 text-teal-700 border border-teal-200" },
  environment: { label: "Environment",       icon: Leaf,          colorClass: "bg-green-50 text-green-700 border border-green-200" },
  social:      { label: "Social Protection", icon: Users,         colorClass: "bg-pink-50 text-pink-700 border border-pink-200" },
  opportunity: { label: "Opportunities",     icon: Gift,          colorClass: "bg-violet-50 text-violet-700 border border-violet-200" },
};

// ─── Colour token → Tailwind classes ─────────────────────────────────────────
const COLOR_CLASSES: Record<string, string> = {
  blue:    "bg-blue-50 text-blue-700 border border-blue-200",
  purple:  "bg-purple-50 text-purple-700 border border-purple-200",
  rose:    "bg-rose-50 text-rose-700 border border-rose-200",
  red:     "bg-red-50 text-red-700 border border-red-200",
  indigo:  "bg-indigo-50 text-indigo-700 border border-indigo-200",
  emerald: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  amber:   "bg-amber-50 text-amber-700 border border-amber-200",
  teal:    "bg-teal-50 text-teal-700 border border-teal-200",
  orange:  "bg-orange-50 text-orange-700 border border-orange-200",
  cyan:    "bg-cyan-50 text-cyan-700 border border-cyan-200",
  green:   "bg-green-50 text-green-700 border border-green-200",
  pink:    "bg-pink-50 text-pink-700 border border-pink-200",
  violet:  "bg-violet-50 text-violet-700 border border-violet-200",
  sky:     "bg-sky-50 text-sky-700 border border-sky-200",
  lime:    "bg-lime-50 text-lime-700 border border-lime-200",
  slate:   "bg-slate-50 text-slate-700 border border-slate-200",
};

// ─── Re-export Domain type for backward compat ────────────────────────────────
export type Domain = string;

// ─── Backward-compat DOMAIN_CONFIG export ────────────────────────────────────
// Previously imported by other files. Keep so existing imports compile.
export const DOMAIN_CONFIG = Object.fromEntries(
  Object.entries(STATIC_FALLBACK).map(([k, v]) => [
    k,
    { label: v.label, icon: v.icon, className: v.colorClass },
  ])
);

interface DomainBadgeProps {
  domain: string;
  size?: "sm" | "md";
  showIcon?: boolean;
  className?: string;
}

/**
 * Resolves the top-level taxonomy category whose journeyDomain matches the
 * given domain string, then renders a coloured badge.
 * Falls back to STATIC_FALLBACK while loading or if DB is unavailable.
 */
export function DomainBadge({ domain, size = "md", showIcon = true, className }: DomainBadgeProps) {
  const { data: categories = [] } = trpc.taxonomy.list.useQuery(
    { jurisdiction: "KE", parentSlug: null, includeChildren: false },
    { staleTime: 5 * 60 * 1000 }
  );

  // Find the top-level category whose journeyDomain matches
  const match = categories.find((c) => c.journeyDomain === domain && !c.parentSlug);

  const label = match ? match.label : (STATIC_FALLBACK[domain]?.label ?? domain);
  const colorClass = match
    ? (COLOR_CLASSES[match.colorToken] ?? COLOR_CLASSES["blue"])
    : (STATIC_FALLBACK[domain]?.colorClass ?? "bg-muted text-muted-foreground border border-border");
  const Icon = STATIC_FALLBACK[domain]?.icon ?? Compass;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium leading-none",
        size === "sm" ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs",
        colorClass,
        className
      )}
      title={label}
      aria-label={`Domain: ${label}`}
    >
      {showIcon && <Icon aria-hidden="true" className={cn("shrink-0", size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3")} />}
      <span className="truncate">{label}</span>
    </span>
  );
}
