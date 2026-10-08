/**
 * Executive Command Center redesign, round two ("The Dossier"). The attention
 * feed's row primitive -- previously a bordered, boxed "alert card" with an
 * icon in a colored chip (see git history for that version), exactly the
 * SaaS-dashboard-alert pattern the Command Center brief explicitly asked to
 * move away from. Rebuilt as a quiet margin note: a thin severity rule on
 * the left, a small inline (not boxed) icon, serif-weight headline, and a
 * CTA that reads as a text link, not a button -- the row should feel like an
 * annotated line in a briefing document, not a toast notification.
 *
 * Severity is still encoded in form, not just color (section D of the
 * original dossier): critical rows carry a heavier rule and bolder
 * headline weight than a stable one, not just a different ink.
 *
 * `tone` is always derived from real data upstream (signal severity, trend
 * direction, review status) -- never set decoratively. A card with no real
 * attention-worthy signal doesn't get a "positive" tone invented for it;
 * see ExecutiveCommandCenterPanel's empty state instead.
 */
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type AttentionTone = "critical" | "warning" | "positive";

export const TONE_INK: Record<AttentionTone, string> = {
  critical: "var(--oic-critical)",
  warning: "var(--oic-warning)",
  positive: "var(--oic-good)",
};

export function AttentionCard({
  tone,
  icon: Icon,
  eyebrow,
  what,
  why,
  action,
}: {
  tone: AttentionTone;
  icon: React.ElementType;
  eyebrow: string;
  what: string;
  why: string;
  action?: { label: string; href: string };
}) {
  const ink = TONE_INK[tone];
  return (
    <div
      className="group flex gap-4 rounded-xl bg-[var(--oic-card)] py-4 pl-5 pr-4 transition-colors hover:bg-[var(--oic-hover)]"
      style={{ borderLeft: `${tone === "critical" ? 3 : 2}px solid ${tone === "positive" ? "var(--oic-border)" : ink}` }}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: ink }} strokeWidth={1.75} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="text-[10.5px] font-bold uppercase tracking-[0.1em]" style={{ color: ink }}>{eyebrow}</div>
        <p className={cn("font-display text-[var(--oic-text)]", tone === "critical" ? "text-[17px] font-bold" : "text-base font-semibold")}>{what}</p>
        <p className="text-[13px] text-[var(--oic-text-muted)] leading-relaxed">{why}</p>
        {action && (
          <Link
            href={action.href}
            className="inline-flex items-center gap-1 pt-1 text-xs font-semibold underline decoration-[var(--oic-border)] underline-offset-4 hover:decoration-current transition-colors"
            style={{ color: "var(--oic-primary-fg)" }}
          >
            {action.label}<ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
