/**
 * Shared OIC design primitives -- extracted verbatim from
 * ExecutiveCommandCenterPanel.tsx (Layer 1's dense panel-grid redesign) so
 * the other 6 Organization Intelligence Center layers can reuse the exact
 * same visual language instead of each hand-rolling its own card/strip/
 * header markup. Pure extraction: no visual change to Layer 1, which now
 * imports these instead of defining them locally.
 */
import type { ReactNode } from "react";
import { ShieldCheck, Building2 } from "lucide-react";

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
