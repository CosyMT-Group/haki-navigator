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
    status === "needs-new-capture" ? { label: "Awaiting platform capability", tone: "bg-amber-50 text-amber-700 border-amber-200" }
    : status === "security-gated" ? { label: "Blocked pending security review", tone: "bg-red-50 text-red-700 border-red-200" }
    : { label: "Not yet connected", tone: "bg-slate-100 text-slate-500 border-slate-200" };

  return (
    <Card className="rounded-2xl border-slate-200 bg-white">
      <CardContent className="p-8 space-y-4">
        <Badge className={cn("text-[10px] font-bold uppercase tracking-wider border", badge.tone)}>
          {badge.label}
        </Badge>
        <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">{note}</p>
        <p className="text-xs text-slate-400">
          No simulated data is shown here. This screen will display real intelligence only once the capability above is genuinely connected.
        </p>
      </CardContent>
    </Card>
  );
}
