/**
 * ReportServiceIssueDialog — the PROBLEM/ESCALATION step of the A-Z service
 * journey: "I tried this and got stuck" or "this information is wrong."
 * Reuses the existing, generic feedback.submit procedure (no new schema) --
 * journeyId/nodeId are the OTHER journey system's ids and don't apply to a
 * CKM-backed service, so the service's own name/slug is folded into the
 * message text instead, exactly like ServiceAskHakiDialog folds context
 * into its prompt rather than requiring new fields.
 */
import { useState } from "react";
import { AlertTriangle, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export function ReportServiceIssueDialog({ serviceName, serviceSlug }: { serviceName: string; serviceSlug?: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const submitMutation = trpc.feedback.submit.useMutation();

  async function submit() {
    if (!message.trim()) return;
    try {
      await submitMutation.mutateAsync({
        type: "other",
        message: `[Service: ${serviceName}${serviceSlug ? ` / ${serviceSlug}` : ""}] ${message.trim()}`,
      });
      toast.success("Thanks — we've logged this to improve guidance for others.");
      setOpen(false);
      setMessage("");
    } catch {
      toast.error("Couldn't send that right now. Please try again.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 border-orange-200 text-orange-600 hover:bg-orange-50"
        onClick={() => setOpen(true)}
      >
        <AlertTriangle className="h-3.5 w-3.5" /> I'm stuck / report an issue
      </Button>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-orange-500" />
            What happened?
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Describe what went wrong with "{serviceName}" — an office turned you away, a fee was different, a step doesn't
            match reality. This helps HAKI correct the guidance for the next person.
          </p>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. The Land Registry said this caution now needs an extra affidavit not listed here."
            className="text-sm"
            rows={4}
          />
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="flex-1 gap-1.5 bg-orange-600 text-white hover:bg-orange-700"
              onClick={submit}
              disabled={!message.trim() || submitMutation.isPending}
            >
              {submitMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              Send
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
