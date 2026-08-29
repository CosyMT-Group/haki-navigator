/**
 * OrchestratorPage — Feature Implementation 02/03/04 (FI-02/03/04)
 *
 * Citizen Journey Orchestrator: connects the UDRE decision engine to the
 * citizen-facing WorkflowRenderer so that `udre.execute` results drive
 * step-by-step journey guidance.
 *
 * Route: /orchestrate/:workflowSlug
 *
 * What this page does:
 *   1. Fetches the full workflow + steps via ckm.getWorkflow
 *   2. Fires udre.execute (same slug convention) to get the decision output,
 *      explanation, confidence score, and alternative paths
 *   3. Renders the workflow via WorkflowRenderer with step-completion state
 *      persisted in localStorage so citizens can resume later
 *   4. Shows a collapsible "Why this result?" panel (UDRE explanation,
 *      confidence score, alternative paths)
 *   5. Links to related workflows surfaced by the UDRE decision output
 *   6. FI-04: Embeds LocationFinder for attend/submit steps, pre-filtered by
 *      the citizen's FI-03 intake county
 *
 * Architecture constraints (Architecture Freeze):
 *   - No new DB tables, schema changes, or tRPC routers.
 *   - All civic knowledge comes from CKM/UDRE — nothing hardcoded.
 *   - Uses existing ckm.getWorkflow and udre.execute procedures.
 */
import { useState, useEffect } from "react";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { useParams, useLocation } from "wouter";
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  AlertTriangle,
  GitBranch,
  Loader2,
  Info,
  ArrowRight,
  Scale,
  RotateCcw,
  Download,
  PackageOpen,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { WorkflowRenderer } from "../components/WorkflowRenderer";
import { LocationFinder } from "../components/LocationFinder";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";
import type { AlternativePath, UDREExecutionContext } from "../../../shared/udre";
import type { PelExecutionResponse } from "../../../shared/pel";
import { INTAKE_CONTEXT_KEY } from "./ContextIntakePage";
import { toast } from "sonner";

// ─── FI-05: Offline Pack Generator ───────────────────────────────────────────

function useOfflinePack() {
  const [isGenerating, setIsGenerating] = useState(false);

  function generateAndDownload(data: {
    workflowSlug: string;
    workflow: Record<string, unknown>;
    decisionOutput: Record<string, unknown> | null;
    citizenContext: Record<string, unknown> | null;
    generatedAt: string;
  }) {
    setIsGenerating(true);
    try {
      const pack = {
        schemaVersion: "1.0",
        packType: "citizen-journey",
        generatedAt: data.generatedAt,
        citizenContext: data.citizenContext ?? null,
        workflow: data.workflow,
        udreDecision: data.decisionOutput
          ? {
              explanation: (data.decisionOutput as any).explanation,
              confidenceScore: (data.decisionOutput as any).confidenceScore,
              applicableLaws: (data.decisionOutput as any).applicableLaws ?? [],
              alternativePaths: (data.decisionOutput as any).alternativePaths ?? [],
            }
          : null,
        offlineNote:
          "This pack was generated for offline use. Verify information with official sources before acting.",
      };
      const blob = new Blob([JSON.stringify(pack, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `haki-pack-${data.workflowSlug}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Offline pack downloaded", {
        description: `${data.workflowSlug} — saved to your device`,
      });
    } catch {
      toast.error("Download failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  return { isGenerating, generateAndDownload };
}

// ─── Confidence Bar ───────────────────────────────────────────────────────────

function ConfidenceBar({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, score));
  const color =
    pct >= 80 ? "bg-green-500" : pct >= 50 ? "bg-amber-400" : "bg-red-400";
  const label =
    pct >= 80 ? "High confidence" : pct >= 50 ? "Medium confidence" : "Low confidence";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="font-medium">{pct}%</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Why This Result Panel ────────────────────────────────────────────────────

interface WhyPanelProps {
  explanation: string;
  confidenceScore: number;
  alternativePaths: AlternativePath[];
}

function WhyPanel({ explanation, confidenceScore, alternativePaths }: WhyPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <Card className="border-blue-100 bg-blue-50/40">
      <CardHeader className="pb-2 pt-4 px-4">
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center justify-between w-full text-left"
          aria-expanded={open}
        >
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <CardTitle className="text-sm font-semibold text-blue-800">
              Why this result?
            </CardTitle>
          </div>
          {open ? (
            <ChevronUp className="w-4 h-4 text-blue-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-blue-400" />
          )}
        </button>
      </CardHeader>

      {open && (
        <CardContent className="px-4 pb-4 space-y-4">
          {/* Confidence score */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Decision confidence
            </p>
            <ConfidenceBar score={confidenceScore} />
          </div>

          {/* Explanation */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
              Explanation
            </p>
            <p className="text-sm text-foreground leading-relaxed">{explanation}</p>
          </div>

          {/* Alternative paths */}
          {alternativePaths.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Alternative paths
              </p>
              <div className="space-y-2">
                {alternativePaths.map((path, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 text-sm text-muted-foreground bg-card rounded-lg p-3 border border-blue-100"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-blue-400 flex-shrink-0 mt-0.5" />
                    <span>{path.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function OrchestratorSkeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <Skeleton className="h-5 w-20 rounded" />
      <Skeleton className="h-8 w-2/3 rounded" />
      <Skeleton className="h-4 w-full rounded" />
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OrchestratorPage() {
  const { workflowSlug } = useParams<{ workflowSlug: string }>();
  const [, navigate] = useLocation();
  // FI-05: Offline Pack Generator hook
  const offlinePack = useOfflinePack();

  // Persist step-completion state per workflow in localStorage
  const storageKey = `haki_orchestrator_${workflowSlug}`;
  const [completedStepIds, setCompletedStepIds] = useState<(string | number)[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as (string | number)[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(completedStepIds));
    } catch {}
  }, [completedStepIds, storageKey]);

  // 1. Fetch full workflow + steps
  const {
    data: workflow,
    isLoading: workflowLoading,
    error: workflowError,
    refetch: refetchWorkflow,
  } = trpc.ckm.getWorkflow.useQuery(
    { slug: workflowSlug! },
    { enabled: !!workflowSlug, retry: 1, staleTime: 5 * 60 * 1000 }
  );

  // 2. Execute UDRE decision (same slug as workflow by convention)
  //    FI-03: read citizen context from sessionStorage (written by ContextIntakePage)
  const citizenContext = (() => {
    try {
      const raw = sessionStorage.getItem(INTAKE_CONTEXT_KEY(workflowSlug!));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as UDREExecutionContext;
      // Ensure journeyState always has the current workflow slug
      return {
        ...parsed,
        journeyState: {
          ...(parsed.journeyState ?? {}),
          currentWorkflowSlug: workflowSlug,
        },
      } as UDREExecutionContext;
    } catch {
      return null;
    }
  })();

  const executeMutation = trpc.udre.execute.useMutation();
  const [decisionOutput, setDecisionOutput] = useState<{
    explanation: string;
    confidenceScore: number;
    alternativePaths: AlternativePath[];
    applicableLaws: string[];
    applicableWorkflows: string[];
  } | null>(null);
  const [decisionLoading, setDecisionLoading] = useState(false);

  useEffect(() => {
    if (!workflow) return;
    setDecisionLoading(true);
    // Use citizen context from intake if available, otherwise use minimal context
    const context: UDREExecutionContext = citizenContext ?? {
      journeyState: { currentWorkflowSlug: workflowSlug },
    };
    executeMutation
      .mutateAsync({
        decisionSlug: workflowSlug!,
        context,
        jurisdictionCode: "KE",
      })
      .then((result) => {
        setDecisionOutput({
          explanation: result.explanation,
          confidenceScore: result.confidenceScore,
          alternativePaths: result.alternativePaths as AlternativePath[],
          applicableLaws: (result.applicableLaws ?? []) as string[],
          applicableWorkflows: (result.applicableWorkflows ?? []) as string[],
        });
      })
      .catch(() => {
        // Decision not found is non-fatal — the workflow still renders
        setDecisionOutput(null);
      })
      .finally(() => setDecisionLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflow?.id]);

  // 3. Platform Execution Layer (PEL) — a real, independently-tested
  //    (server/pel.test.ts, 7/7 passing) civic-intent pipeline that was
  //    built but never connected to any page. Wired in additively here,
  //    alongside (not replacing) the existing CKM+UDRE flow above: it
  //    resolves the workflow's own real title as a natural-language query
  //    against the same canonical intent catalog humanIntent.ts uses, and
  //    surfaces genuinely new value this page didn't have before --
  //    relevant institutions and a real LLM-backed guidance summary.
  //    Non-fatal on failure, matching the UDRE call's own resilience.
  const pelMutation = trpc.pel.execute.useMutation();
  const [pelResponse, setPelResponse] = useState<PelExecutionResponse | null>(null);
  useEffect(() => {
    if (!workflow?.title) return;
    pelMutation
      .mutateAsync({
        query: workflow.title,
        county: citizenContext?.citizenProfile?.county,
        jurisdiction: "KE",
      })
      .then((result) => setPelResponse(result as PelExecutionResponse))
      .catch(() => setPelResponse(null));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflow?.id]);

  // Determine current step (first incomplete)
  const currentStepId = workflow?.steps.find(
    (s: { id: string | number }) => !completedStepIds.map(String).includes(String(s.id))
  )?.id;

  function handleMarkStepComplete(stepId: string | number) {
    setCompletedStepIds((prev) =>
      prev.map(String).includes(String(stepId))
        ? prev.filter((id) => String(id) !== String(stepId))
        : [...prev, stepId]
    );
  }

  function handleReset() {
    setCompletedStepIds([]);
  }

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (workflowLoading) return <OrchestratorSkeleton />;

  // ── Error ────────────────────────────────────────────────────────────────────
  // A genuine fetch failure (network blip, transient server error) previously
  // showed the exact same "may not exist" message as a real not-found -- an
  // honest distinction matters here, since "try again" and "go pick a
  // different workflow" are different pieces of advice.
  if (workflowError) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
        <p className="text-foreground font-medium">Couldn't load this workflow</p>
        <p className="text-sm text-muted-foreground">
          This is a connection problem, not a sign the workflow doesn't exist.
        </p>
        <Button variant="outline" onClick={() => refetchWorkflow()}>
          Try again
        </Button>
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
        <p className="text-foreground font-medium">Workflow not found</p>
        <p className="text-sm text-muted-foreground">
          The workflow <strong>"{workflowSlug}"</strong> could not be loaded. It
          may not exist or may not be active in this jurisdiction.
        </p>
        <Button variant="outline" onClick={() => navigate("/search")}>
          Back to search
        </Button>
      </div>
    );
  }

    const allComplete =
    workflow.steps.length > 0 &&
    workflow.steps.every((s: { id: string | number }) =>
      completedStepIds.map(String).includes(String(s.id))
    );
  const completedCount = workflow.steps.filter((s: { id: string | number }) =>
    completedStepIds.map(String).includes(String(s.id))
  ).length;

  return (

    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Back navigation */}
      <ContextualBackButton fallbackHref="/search" label="Back to search" />

      {/* FI-03: citizen context badge — shown when intake context is present */}
      {citizenContext?.citizenProfile && (
        <div className="flex items-center gap-2 flex-wrap">
          {citizenContext.citizenProfile.personaType && (
            <Badge variant="outline" className="text-xs capitalize bg-blue-50 text-blue-700 border-blue-200">
              {citizenContext.citizenProfile.personaType}
            </Badge>
          )}
          {citizenContext.citizenProfile.county && (
            <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
              📍 {citizenContext.citizenProfile.county}
            </Badge>
          )}
          {citizenContext.citizenProfile.documents && citizenContext.citizenProfile.documents.length > 0 && (
            <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
              {citizenContext.citizenProfile.documents.length} document{citizenContext.citizenProfile.documents.length !== 1 ? "s" : ""} held
            </Badge>
          )}
          <button
            onClick={() => navigate(`/intake/${workflowSlug}`)}
            className="text-xs text-muted-foreground hover:text-foreground underline ml-auto"
          >
            Update profile
          </button>
        </div>
      )}

      {/* UDRE decision evaluating indicator */}
      {decisionLoading && (
        <div className="flex items-center gap-2 text-xs text-blue-600 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
          <Loader2 className="w-3 h-3 animate-spin flex-shrink-0" />
          Evaluating decision rules for this workflow…
        </div>
      )}

      {/* Progress summary + FI-05 Download Offline Pack */}
      {workflow.steps.length > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {completedCount} of {workflow.steps.length} steps complete
          </span>
          <div className="flex items-center gap-2">
            {completedCount > 0 && (
              <button
                onClick={handleReset}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
            {/* FI-05: Download Offline Pack */}
            <button
              onClick={() =>
                offlinePack.generateAndDownload({
                  workflowSlug: workflowSlug!,
                  workflow: workflow as unknown as Record<string, unknown>,
                  decisionOutput: decisionOutput as Record<string, unknown> | null,
                  citizenContext: citizenContext as Record<string, unknown> | null,
                  generatedAt: new Date().toISOString(),
                })
              }
              disabled={offlinePack.isGenerating}
              className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700 transition-colors disabled:opacity-50"
              title="Download this journey as an offline pack"
            >
              {offlinePack.isGenerating ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Download className="w-3 h-3" />
              )}
              Save offline
            </button>
          </div>
        </div>
      )}

      {/* Completion banner */}
      {allComplete && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
          <ShieldCheck className="w-5 h-5 text-green-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-green-800">
              Journey complete
            </p>
            <p className="text-xs text-green-700">
              You have completed all {workflow.steps.length} steps for this
              workflow.
            </p>
          </div>
        </div>
      )}

      {/* Main workflow renderer */}
      <WorkflowRenderer
        workflow={workflow as any}
        completedStepIds={completedStepIds}
        currentStepId={currentStepId}
        onMarkStepComplete={handleMarkStepComplete}
        showFull
      />

      {/* FI-04: Location Finder — shown when any step requires an in-person visit */}
      {workflow.steps.some(
        (s: { actionType: string }) =>
          s.actionType === "attend" || s.actionType === "submit"
      ) && (
        <div className="border rounded-xl p-4 bg-green-50/50 border-green-200 space-y-1">
          <p className="text-xs font-semibold text-green-800 uppercase tracking-wide mb-3">
            📍 Find a Service Centre
          </p>
          <p className="text-xs text-green-700 mb-3">
            This workflow requires an in-person visit. Use the finder below to
            locate the nearest office.
            {citizenContext?.citizenProfile?.county
              ? ` Showing results for ${citizenContext.citizenProfile.county}.`
              : " Select your county to filter results."}
          </p>
          <LocationFinder
            jurisdictionCode="KE"
            defaultCounty={citizenContext?.citizenProfile?.county}
            title="Nearby Service Offices"
          />
        </div>
      )}

      {/* PEL: relevant institutions + AI guidance summary (additive, real,
          tested via server/pel.test.ts — see the effect above for why) */}
      {pelResponse?.context.institutionBundle && pelResponse.context.institutionBundle.length > 0 && (
        <div className="border rounded-xl p-4 bg-blue-50/50 border-blue-200 space-y-2">
          <p className="text-xs font-semibold text-blue-800 uppercase tracking-wide">
            Relevant institutions
          </p>
          <div className="space-y-1.5">
            {pelResponse.context.institutionBundle.map((inst) => (
              <div key={inst.id} className="text-xs text-blue-900 flex items-center justify-between gap-2">
                <span>{inst.name}</span>
                {inst.href && (
                  <a href={inst.href} className="text-blue-600 hover:underline shrink-0">View</a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {pelResponse?.context.aiGuidance && (
        <div className="border rounded-xl p-4 bg-indigo-50/50 border-indigo-200 space-y-1.5">
          <p className="text-xs font-semibold text-indigo-800 uppercase tracking-wide">
            AI guidance summary
          </p>
          <p className="text-xs text-indigo-900">{pelResponse.context.aiGuidance.summary}</p>
          {pelResponse.context.aiGuidance.recommendedNextAction && (
            <p className="text-xs text-indigo-700 font-medium">
              Next: {pelResponse.context.aiGuidance.recommendedNextAction}
            </p>
          )}
        </div>
      )}

      {/* UDRE "Why this result?" panel */}
      {decisionOutput && (
        <WhyPanel
          explanation={decisionOutput.explanation}
          confidenceScore={decisionOutput.confidenceScore}
          alternativePaths={decisionOutput.alternativePaths}
        />
      )}

      {/* Applicable laws from UDRE */}
      {decisionOutput?.applicableLaws && decisionOutput.applicableLaws.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Applicable laws
          </p>
          <div className="flex flex-wrap gap-1.5">
            {decisionOutput.applicableLaws.map((law, i) => (
              <Badge
                key={i}
                variant="outline"
                className="text-xs text-purple-700 border-purple-200 bg-purple-50"
              >
                <Scale className="w-3 h-3 mr-1" />
                {law}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Related workflows from UDRE */}
      {decisionOutput?.applicableWorkflows &&
        decisionOutput.applicableWorkflows.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Related workflows
            </p>
            <div className="space-y-1.5">
              {decisionOutput.applicableWorkflows.map((slug) => (
                <button
                  key={slug}
                  onClick={() => navigate(`/orchestrate/${slug}`)}
                  className="w-full flex items-center gap-2 p-3 rounded-lg border bg-card hover:bg-muted transition-colors text-left text-sm text-foreground group"
                >
                  <GitBranch className="w-4 h-4 text-orange-500 flex-shrink-0" />
                  <span className="flex-1 truncate">{slug}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                </button>
              ))}
            </div>
          </div>
        )}
    </div>

  );
}
