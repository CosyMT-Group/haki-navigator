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
    status === "needs-new-capture" ? { label: "Awaiting platform capability", tone: "bg-amber-50 text-amber-800 border-amber-200" }
    : status === "security-gated" ? { label: "Blocked pending security review", tone: "bg-red-50 text-red-800 border-red-200" }
    : { label: "Not yet connected", tone: "bg-[var(--oic-hover)] text-[var(--oic-text-muted)] border-transparent" };

  return (
    <div className="rounded-xl border border-dashed border-[var(--oic-border)] p-7 space-y-3">
      <Badge className={cn("text-[10px] font-bold uppercase tracking-wider border", badge.tone)}>
        {badge.label}
      </Badge>
      <p className="text-sm text-[var(--oic-text-muted)] leading-relaxed max-w-2xl">{note}</p>
      <p className="text-xs text-[var(--oic-text-muted)] opacity-70">
        No simulated data is shown here. This screen will display real intelligence only once the capability above is genuinely connected.
      </p>
    </div>
  );
}
