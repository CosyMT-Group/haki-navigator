import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * The shared honest-empty-state card for any OIC screen (or screen section)
 * that has no real data source yet. Never renders a placeholder chart or a
 * plausible-looking number -- per this whole platform's data-honesty
 * standard, a truncated intelligence chain is correct, a simulated one
 * is not. `status` distinguishes "the capability exists, isn't wired to
 * this org type yet" from "the capability doesn't exist anywhere on the
 * platform yet" -- the two are different claims and read differently.
 */
export function OicNotYetConnected({
  status,
  note,
}: {
  status: "reconnect-planned" | "needs-new-capture" | "security-gated";
  note: string;
}) {
  const badge =
    status === "needs-new-capture" ? { label: "Awaiting platform capability", tone: "bg-amber-500/10 text-amber-400 border-amber-500/30" }
    : status === "security-gated" ? { label: "Blocked pending security review", tone: "bg-red-500/10 text-red-400 border-red-500/30" }
    : { label: "Not yet connected", tone: "bg-[var(--oic-border)] text-[var(--oic-text-muted)] border-[var(--oic-border)]" };

  return (
    <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
      <CardContent className="p-8 space-y-4">
        <Badge className={cn("text-[10px] font-bold uppercase tracking-wider border", badge.tone)}>
          {badge.label}
        </Badge>
        <p className="text-sm text-[var(--oic-text-muted)] leading-relaxed max-w-2xl">{note}</p>
        <p className="text-xs text-[var(--oic-text-muted)] opacity-70">
          No simulated data is shown here. This screen will display real intelligence only once the capability above is genuinely connected.
        </p>
      </CardContent>
    </Card>
  );
}
