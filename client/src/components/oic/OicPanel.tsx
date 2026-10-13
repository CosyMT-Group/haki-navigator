/**
 * Shared OIC design primitives -- extracted verbatim from
 * ExecutiveCommandCenterPanel.tsx (Layer 1's dense panel-grid redesign) so
 * the other 6 Organization Intelligence Center layers can reuse the exact
 * same visual language instead of each hand-rolling its own card/strip/
 * header markup. Pure extraction: no visual change to Layer 1, which now
 * imports these instead of defining them locally.
 */
import { useId, type ReactNode } from "react";
import { Link } from "wouter";
import { ShieldCheck, Building2, TrendingUp, TrendingDown, Minus, ChevronRight } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area } from "recharts";
import { cn } from "@/lib/utils";

export function SectionRule({ icon: Icon, children, action }: { icon: React.ElementType; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--oic-border)]">
      <Icon className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
      <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--oic-text-muted)] flex-1">{children}</h2>
      {action}
    </div>
  );
}

// A light color wash per panel -- varied, legible panel tints instead of a
// wall of identical white cards, each tint chosen to match what the panel
// is about rather than assigned decoratively.
export const PANEL_TINT: Record<string, string> = {
  blue: "border-blue-100 bg-blue-50/50",
  rose: "border-rose-100 bg-rose-50/40",
  emerald: "border-emerald-100 bg-emerald-50/40",
  amber: "border-amber-100 bg-amber-50/40",
};

export function Panel({ className, tint, children }: { className?: string; tint?: keyof typeof PANEL_TINT; children: ReactNode }) {
  return (
    <div className={`rounded-2xl border p-5 space-y-4 ${tint ? PANEL_TINT[tint] : "border-[var(--oic-border)] bg-[var(--oic-card)]"} ${className ?? ""}`}>
      {children}
    </div>
  );
}

export function EvidenceTile({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-[var(--oic-border)] bg-[var(--oic-card)] px-4 py-3.5">{children}</div>;
}

function formatDataAsOf(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })}, ${d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
}

// Real fields only: logoUrl/industry/category/verificationStatus all come
// straight from business_profiles via getMyOicAuthorization (threaded
// through useOic()), nothing invented.
export function OrgIdentityHeader({
  organizationName, logoUrl, industry, category, verificationStatus, generatedAt,
}: {
  organizationName: string;
  logoUrl: string | null;
  industry: string | null;
  category: string | null;
  verificationStatus: string | null;
  generatedAt: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--oic-border)] bg-[var(--oic-card)] px-5 py-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--oic-border)] bg-white">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-full w-full object-contain p-1" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          ) : (
            <Building2 className="h-5 w-5 text-[var(--oic-text-muted)]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold text-[var(--oic-text)] truncate">{organizationName}</h2>
            {verificationStatus === "verified" && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                <ShieldCheck className="h-3 w-3" /> Verified organization
              </span>
            )}
          </div>
          {(industry || category) && (
            <p className="text-xs text-[var(--oic-text-muted)] truncate">{[industry, category].filter(Boolean).join(" · ")}</p>
          )}
        </div>
      </div>
      <span className="shrink-0 text-[11px] font-semibold text-[var(--oic-text-muted)] whitespace-nowrap">Data as of {formatDataAsOf(generatedAt)}</span>
    </div>
  );
}

// Same eyebrow/H1/subtitle typography as Layer 1's masthead (its own title/
// subtitle text is dynamic per-screen, so this takes them as props rather
// than hardcoding Layer 1's specific copy).
export function OicMasthead({ eyebrow, title, subtitle, className }: { eyebrow: string; title: ReactNode; subtitle?: ReactNode; className?: string }) {
  return (
    <div className={`max-w-3xl space-y-1 ${className ?? ""}`}>
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--oic-text-muted)]">{eyebrow}</p>
      <h1 className="font-display text-[18px] sm:text-[20px] font-bold leading-[1.2] tracking-tight text-[var(--oic-text)]">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[12px] text-[var(--oic-text-muted)] leading-snug">{subtitle}</p>
      )}
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Executive Command Center rebuild primitives (OIC master-task spec). These
// are the shared pieces the rebuild's own plan designates as the "design
// system baseline" for the remaining six layers, so they live here rather
// than inline in one panel file.

/**
 * A tiny trend line, no axes/labels/tooltip -- a glance-level shape, not a
 * readable chart. Renders NOTHING (not a flat fake line) when fewer than 2
 * real points are given, per the zero-fabrication rule: a single data point
 * cannot honestly show a trend shape. useId() keeps the gradient fill's id
 * collision-free across however many Sparklines mount on one screen.
 */
export function Sparkline({ data, color = "var(--oic-primary-fg)" }: { data: Array<{ x: string | number; y: number }>; color?: string }) {
  const rawId = useId();
  const gradientId = `oic-spark-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!data || data.length < 2) return null;
  return (
    <div className="h-8 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="y" stroke={color} strokeWidth={1.5} fill={`url(#${gradientId})`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// The real, disclosed tier→fill mapping this product actually has (the
// 5-bucket sample-size tier server/routers/ops.ts's getStatisticalReliability
// already computes) -- NOT an invented "evidence coverage %". The ring is a
// visualization of that real tier, nothing more precise than the tier
// itself, which is why the label inside is the tier name, not a number.
const RELIABILITY_FILL: Record<string, number> = {
  insufficient_data: 12,
  low: 35,
  moderate: 60,
  high: 85,
  very_high: 100,
};
const RELIABILITY_LABEL: Record<string, string> = {
  insufficient_data: "Insufficient data",
  low: "Low reliability",
  moderate: "Moderate reliability",
  high: "High reliability",
  very_high: "Very high reliability",
};

export function ReliabilityRing({ tier, sampleLabel }: { tier: string; sampleLabel?: string }) {
  const pct = RELIABILITY_FILL[tier] ?? RELIABILITY_FILL.insufficient_data;
  const label = RELIABILITY_LABEL[tier] ?? "Unknown";
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--oic-border)" strokeWidth="8" />
          <circle
            cx="50" cy="50" r={radius} fill="none"
            stroke="#c6a15b" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 600ms ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center px-3">
          <span className="font-display text-[13px] font-bold leading-tight text-center text-[var(--oic-text)]">{label}</span>
        </div>
      </div>
      {sampleLabel && <span className="text-[11px] text-[var(--oic-text-muted)] text-center leading-snug">{sampleLabel}</span>}
    </div>
  );
}

// The "Intelligence Landscape" tile shape -- icon chip, label, a real
// stat, an optional real trend badge, one line of real interpretation, and
// an optional Sparkline. When a dimension has no real backend support yet
// (e.g. "Opportunity" -- see the rebuild plan's data-reality map), pass
// `notYetConnected` instead of `stat`: an honest gap, never a placeholder
// number invented to fill the tile.
export function LandscapeCard({
  icon: Icon, iconTint, label, stat, statSuffix, trend, interpretation, sparkline, sparklineColor, notYetConnected,
}: {
  icon: React.ElementType;
  iconTint: { bg: string; text: string };
  label: string;
  stat?: ReactNode;
  statSuffix?: string;
  trend?: { direction: "up" | "down" | "flat"; label: string };
  interpretation?: string;
  sparkline?: Array<{ x: string | number; y: number }>;
  sparklineColor?: string;
  notYetConnected?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--oic-border)] bg-[var(--oic-card)] p-4">
      <div className="flex items-center gap-2">
        <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", iconTint.bg)}>
          <Icon className={cn("h-3.5 w-3.5", iconTint.text)} strokeWidth={1.75} />
        </span>
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--oic-text-muted)]">{label}</span>
      </div>
      {notYetConnected ? (
        <div className="flex-1">{notYetConnected}</div>
      ) : (
        <>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-lg font-bold text-[var(--oic-text)] tabular-nums leading-none whitespace-nowrap">{stat}</span>
            {statSuffix && <span className="text-xs text-[var(--oic-text-muted)]">{statSuffix}</span>}
          </div>
          {trend && (
            <span className={cn(
              "inline-flex w-fit items-center gap-1 text-[11px] font-semibold",
              trend.direction === "up" ? "text-[var(--oic-good)]" : trend.direction === "down" ? "text-[var(--oic-critical)]" : "text-[var(--oic-text-muted)]"
            )}>
              {trend.direction === "up" && <TrendingUp className="h-3 w-3" />}
              {trend.direction === "down" && <TrendingDown className="h-3 w-3" />}
              {trend.direction === "flat" && <Minus className="h-3 w-3" />}
              {trend.label}
            </span>
          )}
          {interpretation && <p className="text-[11px] text-[var(--oic-text-muted)] leading-snug">{interpretation}</p>}
          {sparkline && <Sparkline data={sparkline} color={sparklineColor} />}
        </>
      )}
    </div>
  );
}

// The dark Executive Actions card -- deliberately the one place on this
// page that keeps the sidebar's dark palette, echoing it rather than
// repeating the light paper surface a third time in one viewport. Every row
// is a real route; ActionRow takes no default/placeholder subtitle, so a
// caller can't accidentally ship a static count.
export function ExecutiveActionsCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex h-full flex-col gap-1 rounded-2xl bg-[#0b1220] p-4", className)}>
      <span className="px-1 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Executive Actions</span>
      <div className="flex flex-1 flex-col gap-0.5">{children}</div>
    </div>
  );
}

export function ActionRow({ icon: Icon, title, subtitle, href }: { icon: React.ElementType; title: string; subtitle: string; href: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-slate-300">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-white">{title}</p>
        <p className="truncate text-[11px] text-slate-400">{subtitle}</p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-slate-300" />
    </Link>
  );
}
