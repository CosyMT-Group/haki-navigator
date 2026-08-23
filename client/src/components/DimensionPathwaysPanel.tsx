import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Route, CheckCircle2, Circle, AlertTriangle, ListChecks, HelpCircle, ChevronRight } from "lucide-react";

const PATHWAY_INSTANCE_STATUS_STYLE: Record<string, string> = {
  active: "bg-blue-100 text-blue-700 border-blue-200",
  blocked: "bg-amber-100 text-amber-700 border-amber-200",
  completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
  skipped: "bg-slate-100 text-slate-500 border-slate-200",
  failed: "bg-red-100 text-red-700 border-red-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${PATHWAY_INSTANCE_STATUS_STYLE[status] || "bg-muted text-muted-foreground border-border"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

// Institutional Reporting & Reference Layer's own sibling: the Pathway /
// Protocol / Checklist / Question engine (migration 0055). Real,
// server-composed response pathways per incident_dimension -- never a
// single global step for the whole incident. canAdvance gates whether the
// viewer (citizen vs admin/responder) may advance a stage; every viewer
// with dimension access can answer questions and fill in checklist items,
// since that's information they naturally have, not a professional
// judgment call.
export function DimensionPathwaysPanel({ dimensionId, canAdvance = false }: { dimensionId: number; canAdvance?: boolean }) {
  const utils = trpc.useContext();
  const { data: instances, isLoading } = trpc.emergency.listPathwaysForDimension.useQuery({ dimensionId });
  const { data: protocols } = trpc.emergency.listProtocols.useQuery();
  const { data: checklists } = trpc.emergency.listChecklists.useQuery();
  const { data: questions } = trpc.emergency.listQuestions.useQuery();

  const refresh = () => utils.emergency.listPathwaysForDimension.invalidate({ dimensionId });

  const answerMutation = trpc.emergency.answerQuestion.useMutation({ onSuccess: refresh });
  const advanceMutation = trpc.emergency.advanceStage.useMutation({ onSuccess: refresh });
  const checklistMutation = trpc.emergency.executeChecklist.useMutation({ onSuccess: refresh });

  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (isLoading) return <div className="text-[11px] text-muted-foreground py-1 flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" /> Loading response plan…</div>;
  if (!instances || instances.length === 0) return null;

  return (
    <div className="space-y-2 mt-2">
      {instances.map((instance: any) => {
        const activeStageInstance = instance.stages.find((s: any) => s.status === "active") ?? instance.stages[instance.stages.length - 1];
        const stageDef = activeStageInstance?.stage;
        const protocol = stageDef?.protocolId ? protocols?.find((p: any) => p.id === stageDef.protocolId) : null;
        const checklist = stageDef?.checklistId ? checklists?.find((c: any) => c.id === stageDef.checklistId) : null;
        const question = stageDef?.questionId ? questions?.find((q: any) => q.id === stageDef.questionId) : null;

        return (
          <div key={instance.id} className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-indigo-900 flex items-center gap-1.5">
                <Route className="h-3.5 w-3.5" /> {instance.pathway?.label ?? "Response pathway"}
              </span>
              <StatusBadge status={instance.status} />
            </div>

            {activeStageInstance && instance.status === "active" && (
              <div className="rounded-md border border-indigo-100 bg-white p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                    <ChevronRight className="h-3 w-3 text-indigo-500" /> {stageDef?.label ?? "Current step"}
                  </p>
                  {stageDef?.requiresResponderAction && (
                    <Badge variant="outline" className="text-[9px] uppercase">Needs responder</Badge>
                  )}
                </div>
                {stageDef?.description && <p className="text-[10px] text-muted-foreground">{stageDef.description}</p>}

                {protocol && (
                  <div className="rounded bg-amber-50 border border-amber-200 p-2 space-y-1">
                    <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wide">{protocol.label}</p>
                    <ol className="space-y-1">
                      {(protocol.stepsJson as any[]).map((step: any) => (
                        <li key={step.order} className={`text-[10px] flex gap-1.5 ${step.warning ? "text-red-700 font-semibold" : "text-amber-900"}`}>
                          {step.warning ? <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" /> : <Circle className="h-2.5 w-2.5 shrink-0 mt-1" />}
                          <span>{step.instruction}</span>
                        </li>
                      ))}
                    </ol>
                    {protocol.sourceName && <p className="text-[9px] text-amber-600">Source: {protocol.sourceName}</p>}
                  </div>
                )}

                {question && (
                  <div className="rounded bg-slate-50 border border-slate-200 p-2 space-y-1.5">
                    <p className="text-[10px] font-semibold text-slate-800 flex items-center gap-1.5"><HelpCircle className="h-3 w-3" /> {question.label}</p>
                    {question.answerType === "boolean" ? (
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="outline" className="h-6 text-[10px]" disabled={answerMutation.isPending}
                          onClick={() => answerMutation.mutate({ dimensionId, questionKey: question.key, answerValue: "true" })}>Yes</Button>
                        <Button size="sm" variant="outline" className="h-6 text-[10px]" disabled={answerMutation.isPending}
                          onClick={() => answerMutation.mutate({ dimensionId, questionKey: question.key, answerValue: "false" })}>No</Button>
                      </div>
                    ) : (
                      <div className="flex gap-1.5">
                        <Input className="h-6 text-[10px]" value={drafts[`q-${question.id}`] ?? ""} onChange={(e) => setDrafts((d) => ({ ...d, [`q-${question.id}`]: e.target.value }))} />
                        <Button size="sm" variant="outline" className="h-6 text-[10px]" disabled={answerMutation.isPending || !drafts[`q-${question.id}`]}
                          onClick={() => answerMutation.mutate({ dimensionId, questionKey: question.key, answerValue: drafts[`q-${question.id}`] })}>Submit</Button>
                      </div>
                    )}
                  </div>
                )}

                {checklist && (
                  <div className="rounded bg-slate-50 border border-slate-200 p-2 space-y-1.5">
                    <p className="text-[10px] font-semibold text-slate-800 flex items-center gap-1.5"><ListChecks className="h-3 w-3" /> {checklist.label}</p>
                    {checklist.items.map((item: any) => (
                      <div key={item.id} className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-600 flex-1">{item.label}{item.isRequired && <span className="text-red-500">*</span>}</span>
                        <Input className="h-6 text-[10px] max-w-[160px]" value={drafts[`c-${item.id}`] ?? ""} onChange={(e) => setDrafts((d) => ({ ...d, [`c-${item.id}`]: e.target.value }))} />
                      </div>
                    ))}
                    <Button size="sm" variant="outline" className="h-6 text-[10px]" disabled={checklistMutation.isPending}
                      onClick={() => {
                        const itemCompletions: Record<string, any> = {};
                        checklist.items.forEach((item: any) => {
                          const value = drafts[`c-${item.id}`];
                          if (value) itemCompletions[item.id] = { completed: true, value };
                        });
                        checklistMutation.mutate({ stageInstanceId: activeStageInstance.id, checklistId: checklist.id, itemCompletions, status: "completed" });
                      }}>
                      Save checklist
                    </Button>
                  </div>
                )}

                {canAdvance && (
                  <div className="flex gap-1.5 pt-1">
                    <Button size="sm" className="h-6 text-[10px] gap-1" disabled={advanceMutation.isPending}
                      onClick={() => advanceMutation.mutate({ stageInstanceId: activeStageInstance.id, status: "completed" })}>
                      <CheckCircle2 className="h-3 w-3" /> Mark step complete
                    </Button>
                    <Button size="sm" variant="outline" className="h-6 text-[10px]" disabled={advanceMutation.isPending}
                      onClick={() => advanceMutation.mutate({ stageInstanceId: activeStageInstance.id, status: "skipped" })}>
                      Skip step
                    </Button>
                  </div>
                )}
              </div>
            )}

            {instance.status !== "active" && (
              <p className="text-[10px] text-muted-foreground">This pathway is {instance.status}.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
