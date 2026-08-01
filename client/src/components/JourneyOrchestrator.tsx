/**
 * JourneyOrchestrator — Data-Driven Journey Plan Renderer
 * Executes UDRE decisions at each step. Zero hardcoded workflow logic.
 */
import React, { useState } from "react";
import { trpc } from "../lib/trpc";
import { CheckCircle, Circle, AlertTriangle, ChevronRight, Loader2, MapPin, FileText, Globe, Clock, ArrowRight } from "lucide-react";
import type { UDREExecutionContext, UDREJourneyStep } from "../../../shared/udre";

interface JourneyOrchestratorProps {
  journeyPlanSlug: string;
  context: UDREExecutionContext;
  onStepComplete?: (stepSlug: string, output: Record<string, unknown>) => void;
  onJourneyComplete?: (summary: Record<string, unknown>) => void;
}

const STEP_TYPE_ICONS: Record<string, React.ReactNode> = {
  decision:       <ChevronRight className="w-4 h-4" />,
  workflow:       <ArrowRight className="w-4 h-4" />,
  document:       <FileText className="w-4 h-4" />,
  office_visit:   <MapPin className="w-4 h-4" />,
  online_service: <Globe className="w-4 h-4" />,
  wait:           <Clock className="w-4 h-4" />,
  notification:   <CheckCircle className="w-4 h-4" />,
  checkpoint:     <Circle className="w-4 h-4" />,
};

export function JourneyOrchestrator({
  journeyPlanSlug,
  context,
  onStepComplete,
  onJourneyComplete,
}: JourneyOrchestratorProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [stepOutputs, setStepOutputs] = useState<Record<number, Record<string, unknown>>>({});
  const [activeDecisionSlug, setActiveDecisionSlug] = useState<string | null>(null);

  const { data: plan, isLoading } = trpc.udre.getJourneyPlan.useQuery({ slug: journeyPlanSlug });
  const executeMutation = trpc.udre.execute.useMutation();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-gray-500 py-8 justify-center">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Loading journey plan…</span>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 text-sm">
        Journey plan <strong>{journeyPlanSlug}</strong> could not be found. Please contact support.
      </div>
    );
  }

  const steps: UDREJourneyStep[] = plan.steps ?? [];
  const currentStep = steps[currentStepIndex];
  const isComplete = currentStepIndex >= steps.length;

  async function handleExecuteStep(step: UDREJourneyStep) {
    if (!step.decisionSlug) {
      // Non-decision step — mark complete immediately
      markStepComplete(currentStepIndex, {});
      return;
    }

    setActiveDecisionSlug(step.decisionSlug);
    try {
      const result = await executeMutation.mutateAsync({
        decisionSlug: step.decisionSlug,
        context: {
          ...context,
          journeyState: {
            ...context.journeyState,
            journeyPlanSlug,
            completedActions: Array.from(completedSteps).map(i => steps[i]?.name ?? ""),
          },
        },
        jurisdictionCode: "KE",
      });

      markStepComplete(currentStepIndex, result.outputSummary);
      onStepComplete?.(step.decisionSlug, result.outputSummary);
    } catch {
      // Step failed — allow retry
    } finally {
      setActiveDecisionSlug(null);
    }
  }

  function markStepComplete(index: number, output: Record<string, unknown>) {
    setCompletedSteps(prev => new Set([...prev, index]));
    setStepOutputs(prev => ({ ...prev, [index]: output }));

    const nextIndex = index + 1;
    if (nextIndex >= steps.length) {
      const summary = Object.values(stepOutputs).reduce((acc, o) => ({ ...acc, ...o }), {});
      onJourneyComplete?.(summary);
    } else {
      setCurrentStepIndex(nextIndex);
    }
  }

  return (
    <div className="space-y-6">
      {/* Journey Header */}
      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
        <h2 className="font-semibold text-green-900 text-lg">{plan.name}</h2>
        {plan.description && <p className="text-green-700 text-sm mt-1">{plan.description}</p>}
        <div className="flex items-center gap-4 mt-2 text-xs text-green-600">
          <span>{steps.length} steps</span>
          {plan.estimatedDurationDays && <span>Est. {plan.estimatedDurationDays} days</span>}
          <span>{completedSteps.size} of {steps.length} complete</span>
        </div>
        {/* Progress bar */}
        <div className="mt-3 h-2 bg-green-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{ width: `${steps.length > 0 ? (completedSteps.size / steps.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        {steps.map((step, index) => {
          const isDone = completedSteps.has(index);
          const isCurrent = index === currentStepIndex && !isComplete;
          const isFuture = index > currentStepIndex;
          const output = stepOutputs[index];

          return (
            <div
              key={index}
              className={`rounded-lg border p-4 transition-all ${
                isDone
                  ? "border-green-200 bg-green-50 opacity-80"
                  : isCurrent
                  ? "border-blue-300 bg-blue-50 shadow-sm"
                  : "border-gray-200 bg-white opacity-50"
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Step icon */}
                <div className={`mt-0.5 flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                  isDone ? "bg-green-500 text-white" : isCurrent ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-500"
                }`}>
                  {isDone ? <CheckCircle className="w-4 h-4" /> : STEP_TYPE_ICONS[step.stepType] ?? <Circle className="w-4 h-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-medium text-sm ${isCurrent ? "text-blue-900" : isDone ? "text-green-800" : "text-gray-500"}`}>
                      {step.name}
                    </span>
                    {step.isOptional && (
                      <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Optional</span>
                    )}
                    {step.estimatedDurationDays && (
                      <span className="text-xs text-gray-400">~{step.estimatedDurationDays}d</span>
                    )}
                  </div>

                  {step.description && (
                    <p className="text-xs text-gray-500 mt-1">{step.description}</p>
                  )}

                  {/* Output summary */}
                  {isDone && output && Object.keys(output).length > 0 && (
                    <div className="mt-2 text-xs text-green-700 bg-green-100 rounded p-2 space-y-0.5">
                      {Object.entries(output).slice(0, 4).map(([k, v]) => (
                        <div key={k}><span className="font-medium capitalize">{k.replace(/_/g, " ")}:</span> {String(v)}</div>
                      ))}
                    </div>
                  )}

                  {/* Action button for current step */}
                  {isCurrent && (
                    <div className="mt-3">
                      <button
                        onClick={() => handleExecuteStep(step)}
                        disabled={executeMutation.isPending && activeDecisionSlug === step.decisionSlug}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg font-medium transition-colors disabled:opacity-50"
                      >
                        {executeMutation.isPending && activeDecisionSlug === step.decisionSlug ? (
                          <><Loader2 className="w-4 h-4 animate-spin" /> Evaluating…</>
                        ) : (
                          <>{STEP_TYPE_ICONS[step.stepType]} {step.stepType === "decision" ? "Evaluate Step" : "Complete Step"}</>
                        )}
                      </button>
                      {step.isOptional && (
                        <button
                          onClick={() => markStepComplete(currentStepIndex, { skipped: true })}
                          className="ml-2 text-sm text-gray-400 hover:text-gray-600 underline"
                        >
                          Skip
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Journey Complete */}
      {isComplete && (
        <div className="rounded-xl border border-green-300 bg-green-50 p-6 text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
          <h3 className="text-xl font-bold text-green-900">Journey Complete</h3>
          <p className="text-green-700 mt-1 text-sm">
            You have completed all {steps.length} steps of <strong>{plan.name}</strong>.
          </p>
        </div>
      )}
    </div>
  );
}
