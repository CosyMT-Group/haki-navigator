/**
 * OIC — Decisions & Organizational Memory (master directive §15).
 *
 * A real decision journal: every row is something an authorized OIC user
 * actually typed through this form. Nothing here is inferred or generated
 * by HAKI. This is the platform's long-term memory of what an organization
 * decided, why, and what actually happened.
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Plus, Archive, CheckCircle2, Clock3, AlertTriangle, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function DecisionsMemoryPanel({ organizationSlug }: { organizationSlug: string }) {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [createOpen, setCreateOpen] = useState(false);
  const [outcomeFor, setOutcomeFor] = useState<number | null>(null);
  const [form, setForm] = useState({ title: "", reason: "", supportingEvidence: "", actionTaken: "", expectedOutcome: "" });
  const [outcomeForm, setOutcomeForm] = useState({ actualOutcome: "", lessons: "" });

  const decisionsQuery = trpc.oic.listDecisions.useQuery({ organizationSlug });

  const createMutation = trpc.oic.createDecision.useMutation({
    onSuccess: () => {
      toast({ title: "Decision recorded" });
      setCreateOpen(false);
      setForm({ title: "", reason: "", supportingEvidence: "", actionTaken: "", expectedOutcome: "" });
      utils.oic.listDecisions.invalidate({ organizationSlug });
    },
    // Without this, a failed submit silently left the dialog open with no
    // indication anything went wrong beyond the button relabeling itself --
    // easy to read as "it saved" and walk away.
    onError: (error) => {
      toast({ title: "Couldn't save this decision", description: error.message, variant: "destructive" });
    },
  });

  const outcomeMutation = trpc.oic.recordOutcome.useMutation({
    onSuccess: () => {
      toast({ title: "Outcome recorded" });
      setOutcomeFor(null);
      setOutcomeForm({ actualOutcome: "", lessons: "" });
      utils.oic.listDecisions.invalidate({ organizationSlug });
    },
    onError: (error) => {
      toast({ title: "Couldn't save this outcome", description: error.message, variant: "destructive" });
    },
  });

  if (decisionsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  // Without this, a failed fetch rendered the same "no decisions have been
  // logged yet" empty state as a genuinely empty journal -- risking someone
  // re-logging a decision that's actually already recorded, just temporarily
  // unreachable.
  if (decisionsQuery.isError) {
    return (
      <Card className="rounded-2xl border-red-200 bg-white">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-slate-700 font-medium">Couldn't load the decision journal right now.</p>
          <p className="text-xs text-slate-400">This is a connection problem — your past decisions are still there.</p>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => decisionsQuery.refetch()}>
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const decisions = decisionsQuery.data ?? [];

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-black text-slate-900">Decision journal</h2>
            <p className="text-xs text-slate-400 mt-1">Record what was decided, why, and — once known — what actually happened. Future intelligence can reference this when a similar pattern recurs.</p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="shrink-0" style={{ backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" }}>
            <Plus className="mr-1.5 h-4 w-4" />Log a decision
          </Button>
        </CardContent>
      </Card>

      {decisions.length === 0 ? (
        <Card className="rounded-2xl border-slate-200 bg-white">
          <CardContent className="p-8 flex items-center gap-3">
            <Archive className="h-5 w-5 text-slate-300" />
            <p className="text-sm text-slate-500">No decisions have been logged yet. This journal starts empty and grows only from what your organization actually records here.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {decisions.map((d: any) => (
            <Card key={d.id} className="rounded-2xl border-slate-200 bg-white">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{d.title}</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">{new Date(d.decidedAt).toLocaleDateString()}</p>
                  </div>
                  <Badge className={d.status === "outcome_recorded" ? "bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px]" : "bg-amber-50 text-amber-700 border border-amber-200 text-[10px]"}>
                    {d.status === "outcome_recorded" ? <CheckCircle2 className="mr-1 h-3 w-3" /> : <Clock3 className="mr-1 h-3 w-3" />}
                    {d.status === "outcome_recorded" ? "Outcome recorded" : "Open"}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600"><span className="font-bold text-slate-500">Reason: </span>{d.reason}</p>
                {d.actionTaken && <p className="text-xs text-slate-600"><span className="font-bold text-slate-500">Action taken: </span>{d.actionTaken}</p>}
                {d.expectedOutcome && <p className="text-xs text-slate-600"><span className="font-bold text-slate-500">Expected outcome: </span>{d.expectedOutcome}</p>}
                {d.status === "outcome_recorded" ? (
                  <>
                    <p className="text-xs text-slate-600"><span className="font-bold text-slate-500">Actual outcome: </span>{d.actualOutcome}</p>
                    {d.lessons && <p className="text-xs text-slate-600"><span className="font-bold text-slate-500">Lessons: </span>{d.lessons}</p>}
                  </>
                ) : (
                  <Button variant="outline" size="sm" className="text-xs" onClick={() => setOutcomeFor(d.id)}>Record outcome</Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Log a decision</DialogTitle>
            <DialogDescription>What was decided, and why. This becomes part of this organization's permanent record on HAKI.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate({ organizationSlug, ...form }); }} className="space-y-3">
            <Input required placeholder="Decision title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Textarea required placeholder="Reason — why this decision was made" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            <Textarea placeholder="Supporting evidence (optional) — what intelligence informed this" value={form.supportingEvidence} onChange={(e) => setForm({ ...form, supportingEvidence: e.target.value })} />
            <Textarea placeholder="Action taken (optional)" value={form.actionTaken} onChange={(e) => setForm({ ...form, actionTaken: e.target.value })} />
            <Textarea placeholder="Expected outcome (optional)" value={form.expectedOutcome} onChange={(e) => setForm({ ...form, expectedOutcome: e.target.value })} />
            <Button type="submit" disabled={createMutation.isPending} className="w-full" style={{ backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" }}>
              {createMutation.isPending ? "Saving…" : "Save decision"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={outcomeFor !== null} onOpenChange={(open) => !open && setOutcomeFor(null)}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Record the outcome</DialogTitle>
            <DialogDescription>What actually happened, and what was learned.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (outcomeFor != null) outcomeMutation.mutate({ organizationSlug, decisionId: outcomeFor, ...outcomeForm }); }} className="space-y-3">
            <Textarea required placeholder="Actual outcome" value={outcomeForm.actualOutcome} onChange={(e) => setOutcomeForm({ ...outcomeForm, actualOutcome: e.target.value })} />
            <Textarea placeholder="Lessons (optional)" value={outcomeForm.lessons} onChange={(e) => setOutcomeForm({ ...outcomeForm, lessons: e.target.value })} />
            <Button type="submit" disabled={outcomeMutation.isPending} className="w-full" style={{ backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" }}>
              {outcomeMutation.isPending ? "Saving…" : "Save outcome"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
