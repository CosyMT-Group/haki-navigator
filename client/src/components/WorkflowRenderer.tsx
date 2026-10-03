/**
 * WorkflowRenderer — Canonical data-driven workflow view.
 *
 * Renders any CKM workflow entirely from data. No hardcoded step logic.
 * Used by JourneyView, workflow detail pages, and offline packs.
 *
 * Internally composed from StepList, WorkflowProgressSummary and
 * WorkflowSecondaryDetails (all exported below) so ServiceDetail.tsx can
 * assemble the same pieces into its own compact panel layout instead of
 * duplicating this logic.
 */
import {
  CheckCircle, Clock, AlertTriangle, ChevronDown, ChevronUp,
  FileText, CreditCard, MapPin, Download, Upload, Phone,
  Globe, Users, Scale, ShieldCheck, ThumbsUp, ThumbsDown,
  HelpCircle, ExternalLink, Wifi, WifiOff, Share2, ClipboardList,
} from "lucide-react";
import React, { useState } from "react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { ReadinessChecklist } from "./ReadinessChecklist";
import { toast } from "sonner";
import type { CKMWorkflow, CKMWorkflowStep } from "@shared/ckm";

// ─── Action Type Icons ────────────────────────────────────────────────────────
const ACTION_ICONS: Record<string, React.ElementType> = {
  submit: FileText,
  pay: CreditCard,
  attend: MapPin,
  wait: Clock,
  download: Download,
  upload: Upload,
  call: Phone,
  online: Globe,
};

const ACTION_LABELS: Record<string, string> = {
  submit: "Submit",
  pay: "Pay",
  attend: "Visit in person",
  wait: "Wait",
  download: "Download",
  upload: "Upload",
  call: "Call",
  online: "Do online",
};

// ─── Step Card ────────────────────────────────────────────────────────────────
export const StepCard = React.memo(function StepCard({
  step,
  index,
  isCompleted,
  isCurrent,
  onMarkComplete,
}: {
  step: CKMWorkflowStep;
  index: number;
  isCompleted?: boolean;
  isCurrent?: boolean;
  onMarkComplete?: (stepId: string | number) => void;
}) {
  // Every step starts open -- a guided journey should read like a
  // continuous scroll (title, description, tips, all visible at once),
  // not a row of boxes each needing its own tap to find out what's
  // actually inside. Still collapsible per-step for anyone who wants to
  // tidy up a step they've already read.
  const [expanded, setExpanded] = useState(true);
  const ActionIcon = ACTION_ICONS[step.actionType] ?? FileText;

  return (
    <div className={`border rounded-xl overflow-hidden transition-all ${isCurrent ? "border-blue-400 shadow-md" : isCompleted ? "border-green-300 bg-green-50/30" : "border-gray-200"}`}>
      {/* Step Header */}
      <button
        className="w-full flex items-start gap-3 p-4 text-left hover:bg-gray-50/50 transition-colors"
        onClick={() => setExpanded(e => !e)}
      >
        {/* Step Number / Status */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
          isCompleted ? "bg-green-500 border-green-500 text-white" :
          isCurrent ? "bg-blue-500 border-blue-500 text-white" :
          "bg-white border-gray-300 text-gray-500"
        }`}>
          {isCompleted ? <CheckCircle className="w-4 h-4" /> : index + 1}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
              isCurrent ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
            }`}>
              <ActionIcon className="w-3 h-3" />
              {ACTION_LABELS[step.actionType] ?? step.actionType}
            </span>
            {!step.isMandatory && (
              <Badge variant="outline" className="text-xs">Optional</Badge>
            )}
            {step.timeEstimate && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {step.timeEstimate}
              </span>
            )}
          </div>
          <p className="font-semibold text-gray-900 text-sm leading-snug">{step.title}</p>
          {step.institution && (
            <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {step.institution}
            </p>
          )}
        </div>

        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0 mt-1" /> : <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0 mt-1" />}
      </button>

      {/* Step Body */}
      {expanded && (
        <div className="px-4 pb-3.5 space-y-3 border-t border-gray-100 pt-3.5">
          <p className="text-sm text-gray-700 leading-relaxed">{step.description}</p>

          {/* Required Documents */}
          {step.requiredDocuments && step.requiredDocuments.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Required Documents</p>
              <ul className="space-y-1">
                {step.requiredDocuments.map((doc, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <FileText className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 mt-0.5" />
                    {typeof doc === "string" ? doc : (doc as any).name ?? JSON.stringify(doc)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Fees */}
          {step.fees && step.fees.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Fees</p>
              <div className="space-y-1">
                {step.fees.map((fee, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{typeof fee === "string" ? fee : (fee as any).label ?? "Fee"}</span>
                    {(fee as any).amountKes && (
                      <span className="font-semibold text-gray-900">KES {(fee as any).amountKes.toLocaleString()}</span>
                    )}
                    {(fee as any).amountDescription && (
                      <span className="text-gray-500">{(fee as any).amountDescription}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Common Failures */}
          {step.commonFailures && step.commonFailures.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-xs font-semibold text-amber-700 mb-2 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Common Pitfalls
              </p>
              <ul className="space-y-1">
                {step.commonFailures.map((f, i) => (
                  <li key={i} className="text-xs text-amber-800">• {f}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Official URL */}
          {step.officialUrl && (
            <a href={step.officialUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
              <ExternalLink className="w-3 h-3" />
              Official resource
            </a>
          )}

          {/* Mark Complete */}
          {onMarkComplete && isCurrent && (
            <Button size="sm" className="w-full mt-2" onClick={() => onMarkComplete(step.id)}>
              <CheckCircle className="w-4 h-4 mr-1" />
              Mark Step Complete
            </Button>
          )}
        </div>
      )}
    </div>
  );
});

// ─── Shared helper: dedup every required document across every step ──────────
// So a citizen can see the full gather-before-you-go list in one place
// instead of piecing it together step by step. Exported so callers that
// build their own "Requirements" panel (ServiceDetail.tsx) use the exact
// same dedup logic rather than reimplementing it.
export function getAllRequiredDocuments(steps: CKMWorkflowStep[]): string[] {
  return Array.from(
    new Set(
      steps.flatMap((s) =>
        (s.requiredDocuments ?? []).map((d) => (typeof d === "string" ? d : (d as any).name ?? String(d)))
      )
    )
  );
}

// ─── Step List (steps section, extracted so it can be its own panel) ─────────
export function StepList({
  steps,
  completedStepIds = [],
  currentStepId,
  onMarkStepComplete,
}: {
  steps: CKMWorkflowStep[];
  completedStepIds?: (string | number)[];
  currentStepId?: string | number;
  onMarkStepComplete?: (stepId: string | number) => void;
}) {
  const completedSet = new Set(completedStepIds.map(String));
  return (
    <div id="workflow-steps" className="scroll-mt-20">
      <h3 className="text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
        Steps ({steps.length})
      </h3>
      <div className="space-y-2">
        {steps.map((step, i) => (
          <StepCard
            key={step.id}
            step={step}
            index={i}
            isCompleted={completedSet.has(String(step.id))}
            isCurrent={String(step.id) === String(currentStepId)}
            onMarkComplete={onMarkStepComplete}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Progress Summary (meta chips + progress bar, extracted for Track panel) ─
export function WorkflowProgressSummary({
  workflow,
  completedStepIds = [],
  alwaysShowProgress = false,
}: {
  workflow: CKMWorkflow & { steps: CKMWorkflowStep[] };
  completedStepIds?: (string | number)[];
  /** Show the "X/Y done" count and bar even at 0 completed -- used by a
   * dedicated Track panel, where "you haven't started yet" is itself
   * useful information. WorkflowRenderer's own default view leaves this
   * off so a fresh, never-touched workflow doesn't show an empty bar. */
  alwaysShowProgress?: boolean;
}) {
  const completedSet = new Set(completedStepIds.map(String));
  const totalSteps = workflow.steps.length;
  const completedCount = workflow.steps.filter(s => completedSet.has(String(s.id))).length;
  const progressPct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {workflow.estimatedDays && (
          <Badge variant="outline" className="text-xs">
            <Clock className="w-3 h-3 mr-1" />
            ~{workflow.estimatedDays} days
          </Badge>
        )}
        {workflow.offlineAvailable && (
          <Badge variant="outline" className="text-xs text-blue-600 border-blue-200">
            <Wifi className="w-3 h-3 mr-1" />
            Offline available
          </Badge>
        )}
        {workflow.verificationStatus === "verified" && (
          <Badge variant="outline" className="text-xs text-green-600 border-green-200">
            <ShieldCheck className="w-3 h-3 mr-1" />
            Verified
          </Badge>
        )}
        {workflow.verificationStatus === "stale" && (
          <Badge variant="outline" className="text-xs text-orange-600 border-orange-200">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Needs review
          </Badge>
        )}
        {(completedCount > 0 || alwaysShowProgress) && (
          <span className="text-xs text-gray-500 ml-auto">{completedCount}/{totalSteps} done · {progressPct}%</span>
        )}
      </div>
      {(completedCount > 0 || alwaysShowProgress) && (
        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </div>
  );
}

// ─── Secondary Details (Do/Don't, Warnings, Rights, FAQs, Sources) ───────────
// Real and useful but secondary to the steps themselves; collapsed by
// default keeps the page from dumping all of it at once while leaving it
// one tap away. Returns null when the workflow carries none of this.
export function WorkflowSecondaryDetails({ workflow }: { workflow: CKMWorkflow }) {
  const hasMoreDetails = Boolean(
    (workflow.dos && workflow.dos.length > 0) ||
    (workflow.donts && workflow.donts.length > 0) ||
    (workflow.warnings && workflow.warnings.length > 0) ||
    workflow.citizenRights ||
    (workflow.faqs && workflow.faqs.length > 0) ||
    (workflow.sourceReferences && workflow.sourceReferences.length > 0)
  );
  if (!hasMoreDetails) return null;

  return (
    <Accordion type="multiple" className="space-y-1.5">
      {((workflow.dos && workflow.dos.length > 0) || (workflow.donts && workflow.donts.length > 0)) && (
        <AccordionItem value="do-dont" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium text-left py-2.5">Do &amp; Don't</AccordionTrigger>
          <AccordionContent className="pb-3">
            <div className="grid sm:grid-cols-2 gap-2">
              {workflow.dos && workflow.dos.length > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-2.5">
                  <p className="text-xs font-semibold text-green-700 mb-1 flex items-center gap-1 uppercase tracking-wide">
                    <ThumbsUp className="w-3 h-3" /> Do
                  </p>
                  <ul className="space-y-0.5">
                    {workflow.dos.map((d, i) => <li key={i} className="text-xs text-green-800">✓ {d}</li>)}
                  </ul>
                </div>
              )}
              {workflow.donts && workflow.donts.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-2.5">
                  <p className="text-xs font-semibold text-red-700 mb-1 flex items-center gap-1 uppercase tracking-wide">
                    <ThumbsDown className="w-3 h-3" /> Don't
                  </p>
                  <ul className="space-y-0.5">
                    {workflow.donts.map((d, i) => <li key={i} className="text-xs text-red-800">✗ {d}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      {workflow.warnings && workflow.warnings.length > 0 && (
        <AccordionItem value="warnings" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium text-left py-2.5 text-amber-700">
            <span className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Important Warnings</span>
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            <ul className="space-y-1">
              {workflow.warnings.map((w, i) => <li key={i} className="text-xs text-amber-800">⚠ {w}</li>)}
            </ul>
          </AccordionContent>
        </AccordionItem>
      )}

      {workflow.citizenRights && (
        <AccordionItem value="rights" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium text-left py-2.5 text-indigo-700">
            <span className="flex items-center gap-1.5"><Scale className="w-3.5 h-3.5" /> Your Rights</span>
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            <p className="text-sm text-indigo-900">{workflow.citizenRights}</p>
          </AccordionContent>
        </AccordionItem>
      )}

      {workflow.faqs && workflow.faqs.length > 0 && (
        <AccordionItem value="faqs" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium text-left py-2.5">
            <span className="flex items-center gap-1.5"><HelpCircle className="w-3.5 h-3.5" /> Frequently Asked Questions</span>
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            <div className="space-y-2.5">
              {workflow.faqs.map((faq, i) => (
                <div key={i}>
                  <p className="text-sm font-medium text-gray-900">{faq.question}</p>
                  <p className="text-sm text-gray-600">{faq.answer}</p>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      {workflow.sourceReferences && workflow.sourceReferences.length > 0 && (
        <AccordionItem value="sources" className="border rounded-lg px-3">
          <AccordionTrigger className="text-sm font-medium text-left py-2.5 text-gray-500">Sources</AccordionTrigger>
          <AccordionContent className="pb-3">
            <ul className="space-y-1">
              {workflow.sourceReferences.map((ref, i) => (
                <li key={i} className="text-xs text-gray-500">
                  {ref.startsWith("http") ? (
                    <a href={ref} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" /> {ref}
                    </a>
                  ) : ref}
                </li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      )}
    </Accordion>
  );
}

// ─── WorkflowRenderer Props ───────────────────────────────────────────────────
export interface WorkflowRendererProps {
  workflow: CKMWorkflow & { steps: CKMWorkflowStep[] };
  completedStepIds?: (string | number)[];
  currentStepId?: string | number;
  onMarkStepComplete?: (stepId: string | number) => void;
  showFull?: boolean;
  /** Suppresses the title/situation header and the Purpose/Eligibility
   * cards -- for callers (e.g. ServiceDetail.tsx) that already render an
   * equivalent hero + overview themselves and would otherwise show the
   * same information twice, sometimes under a subtly different title
   * (the workflow's own title vs. the service's real name). */
  hideHeader?: boolean;
}

// ─── Main Component ───────────────────────────────────────────────────────────
// Composed entirely from StepList, WorkflowProgressSummary and
// WorkflowSecondaryDetails above -- this function's own behavior/props are
// unchanged from before that extraction, so existing callers (WorkflowDetail,
// OrchestratorPage) render identically.
export function WorkflowRenderer({
  workflow,
  completedStepIds = [],
  currentStepId,
  onMarkStepComplete,
  showFull = true,
  hideHeader = false,
}: WorkflowRendererProps) {
  function handleShare() {
    const totalSteps = workflow.steps.length;
    const text = `${workflow.title}\n${workflow.situation}\n\nEstimated: ${workflow.estimatedDays ? `${workflow.estimatedDays} days` : "varies"}\nSteps: ${totalSteps}`;
    navigator.clipboard.writeText(text).then(() => toast.success("Workflow details copied"));
  }

  const allRequiredDocuments = getAllRequiredDocuments(workflow.steps);

  return (
    <div className="space-y-4">
      {/* Header */}
      {!hideHeader && (
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{workflow.title}</h2>
            <p className="text-sm text-gray-500 mt-1">{workflow.situation}</p>
          </div>
          <button onClick={handleShare} className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0">
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      )}

      <WorkflowProgressSummary workflow={workflow} completedStepIds={completedStepIds} />

      {/* Purpose & Eligibility -- compact inline rows, not full cards */}
      {showFull && !hideHeader && (workflow.purpose || workflow.eligibility) && (
        <div className="rounded-lg border border-gray-200 divide-y text-sm overflow-hidden">
          {workflow.purpose && (
            <div className="flex gap-2 px-3 py-2 bg-blue-50/50">
              <span className="text-xs font-semibold text-blue-700 uppercase tracking-wide shrink-0 w-20">Purpose</span>
              <span className="text-blue-900">{workflow.purpose}</span>
            </div>
          )}
          {workflow.eligibility && (
            <div className="flex gap-2 px-3 py-2 bg-purple-50/50">
              <span className="text-xs font-semibold text-purple-700 uppercase tracking-wide shrink-0 w-20">For</span>
              <span className="text-purple-900">{workflow.eligibility}</span>
            </div>
          )}
        </div>
      )}

      {/* Prepare -- what to gather before starting, aggregated across all steps */}
      {showFull && allRequiredDocuments.length > 0 && (
        <ReadinessChecklist title="Before you start" items={allRequiredDocuments} />
      )}

      <StepList
        steps={workflow.steps}
        completedStepIds={completedStepIds}
        currentStepId={currentStepId}
        onMarkStepComplete={onMarkStepComplete}
      />

      {showFull && <WorkflowSecondaryDetails workflow={workflow} />}
    </div>
  );
}
