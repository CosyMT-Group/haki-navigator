/**
 * Executive Command Center redesign (see "Command Center Dossier", section
 * D: "severity is encoded in form, not just color"). Used by the attention
 * feed -- the hero of the rebuilt Command Center -- to replace the old flat
 * equal-weight metric grid. A critical item is structurally heavier than a
 * stable one (left accent stripe, bolder icon treatment), not just a
 * different badge color on an identical card.
 *
 * `tone` is always derived from real data upstream (signal severity, trend
 * direction, review status) -- never set decoratively. A card with no real
 * attention-worthy signal doesn't get a "positive" tone invented for it;
 * see ExecutiveCommandCenterPanel's empty state instead.
 */
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type AttentionTone = "critical" | "warning" | "positive";

const TONE_STYLE: Record<AttentionTone, { border: string; iconBg: string; iconColor: string }> = {
  critical: { border: "var(--oic-critical)", iconBg: "var(--oic-critical-soft)", iconColor: "var(--oic-critical)" },
  warning: { border: "var(--oic-warning)", iconBg: "var(--oic-warning-soft)", iconColor: "var(--oic-warning)" },
  positive: { border: "var(--oic-good)", iconBg: "var(--oic-good-soft)", iconColor: "var(--oic-good)" },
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
  const style = TONE_STYLE[tone];
  return (
    <Card
      className="rounded-2xl bg-[var(--oic-card)] border-[var(--oic-border)]"
      style={{ borderLeftWidth: tone === "positive" ? 1 : 3, borderLeftColor: tone === "positive" ? "var(--oic-border)" : style.border }}
    >
      <CardContent className="p-5 flex gap-4">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: style.iconBg, color: style.iconColor }}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: style.iconColor }}>{eyebrow}</div>
          <p className={cn("font-sans text-[var(--oic-text)]", tone === "critical" ? "text-base font-black" : "text-sm font-bold")}>{what}</p>
          <p className="text-xs text-[var(--oic-text-muted)] leading-relaxed">{why}</p>
          {action && (
            <Link href={action.href} className="inline-flex items-center gap-1 pt-1 text-xs font-bold hover:gap-1.5 transition-all" style={{ color: "var(--oic-primary-fg)" }}>
              {action.label}<ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
