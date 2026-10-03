import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowRightLeft, CheckCircle2 } from "lucide-react";

const HANDOVER_STATUS_STYLE: Record<string, string> = {
  initiated: "bg-amber-100 text-amber-700 border-amber-200",
  acknowledged: "bg-emerald-100 text-emerald-700 border-emerald-200",
  disputed: "bg-red-100 text-red-700 border-red-200",
};

const HANDOVER_TYPE_LABEL: Record<string, string> = {
  responder_to_responder: "Responder to responder",
  responder_to_facility: "Responder to facility",
  responder_to_family: "Responder to family",
  other: "Other",
};

// Migration 0089's own backend (initiateHandover/acknowledgeHandover/
// listHandoversForDimension) had zero frontend consumer before this --
// fully real and tested, just never wired to any UI. Mounted alongside
// DimensionPathwaysPanel wherever it already appears (MyEmergencyReports.tsx
// citizen, AdminEmergency.tsx admin/responder), same dimension-scoped shape.
// canInitiate gates the "Initiate Handover" form and the Acknowledge button
// UI-side (matching DimensionPathwaysPanel's own canAdvance convention) --
// the real authorization (receiving-org member or admin) is still enforced
// server-side regardless of what this renders.
export function HandoverPanel({ dimensionId, canInitiate = false }: { dimensionId: number; canInitiate?: boolean }) {
  const utils = trpc.useUtils();
  const { data: handovers, isLoading } = trpc.emergency.listHandoversForDimension.useQuery({ dimensionId });
  const [showForm, setShowForm] = useState(false);
  const [handoverType, setHandoverType] = useState<"responder_to_responder" | "responder_to_facility" | "responder_to_family" | "other">("responder_to_facility");
  const [toDescription, setToDescription] = useState("");
  const [notes, setNotes] = useState("");

  const refresh = () => utils.emergency.listHandoversForDimension.invalidate({ dimensionId });

  const initiateMutation = trpc.emergency.initiateHandover.useMutation({
    onSuccess: () => { refresh(); setShowForm(false); setToDescription(""); setNotes(""); },
  });
  const acknowledgeMutation = trpc.emergency.acknowledgeHandover.useMutation({ onSuccess: refresh });

  if (isLoading) return <div className="text-[11px] text-muted-foreground py-1 flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" /> Loading handovers…</div>;
  if (!canInitiate && (!handovers || handovers.length === 0)) return null;

  return (
    <div className="space-y-1.5 mt-2">
      {handovers && handovers.length > 0 && (
        <div className="space-y-1.5">
          {handovers.map((h: any) => (
            <div key={h.id} className="rounded-lg border border-border bg-muted/20 p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                  <ArrowRightLeft className="h-3.5 w-3.5 text-indigo-600" /> {HANDOVER_TYPE_LABEL[h.handoverType] ?? h.handoverType}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${HANDOVER_STATUS_STYLE[h.status] || "bg-muted text-muted-foreground border-border"}`}>
                  {h.status}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                To: {h.toDescription || (h.toOrganizationId ? `Organization #${h.toOrganizationId}` : "Not specified")}
              </p>
              {h.notes && <p className="text-[10px] text-muted-foreground">{h.notes}</p>}
              {canInitiate && h.status === "initiated" && (
                <Button size="sm" variant="outline" className="h-6 text-[10px] gap-1" disabled={acknowledgeMutation.isPending}
                  onClick={() => acknowledgeMutation.mutate({ handoverId: h.id })}>
                  <CheckCircle2 className="h-3 w-3" /> Acknowledge
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {canInitiate && (
        showForm ? (
          <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
            <select value={handoverType} onChange={(e) => setHandoverType(e.target.value as any)} className="w-full text-[11px] p-2 rounded-md border bg-background">
              <option value="responder_to_facility">Responder to facility</option>
              <option value="responder_to_responder">Responder to responder</option>
              <option value="responder_to_family">Responder to family</option>
              <option value="other">Other</option>
            </select>
            <Input
              type="text"
              value={toDescription}
              onChange={(e) => setToDescription(e.target.value)}
              placeholder="Who is this being handed over to? (e.g. KNH Ward 4, a family member)"
              className="w-full text-[11px] p-2 rounded-md border bg-background outline-none"
            />
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" rows={2} className="w-full text-[11px] p-2 rounded-md border bg-background resize-none" />
            <div className="flex gap-1.5">
              <Button
                size="sm"
                className="text-[10px] h-7 gap-1"
                disabled={initiateMutation.isPending || !toDescription.trim()}
                onClick={() => initiateMutation.mutate({ dimensionId, handoverType, toDescription: toDescription.trim(), notes: notes.trim() || undefined })}
              >
                <ArrowRightLeft className="h-3 w-3" /> Initiate Handover
              </Button>
              <Button size="sm" variant="outline" className="text-[10px] h-7" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowForm(true)} className="text-[10px] font-semibold text-primary hover:underline">
            Initiate handover
          </button>
        )
      )}
    </div>
  );
}
