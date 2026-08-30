/**
 * FounderRoadmap — /roadmap/building-haki-navigator
 *
 * The 8-stage journey from idea to national project, published as a public
 * template. Unauthenticated visitors see a real, read-only preview (no sign-in
 * wall) via founder.getPublicRoadmapPreview. Signing in gets you your own
 * personal, trackable copy (task status, evidence, collaborators) via
 * founder.getOrCreateMyWorkspace.
 */
import { useState } from "react";
import ContextualBackButton from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import EvidencePanel from "@/components/EvidencePanel";
import InviteCollaborator from "@/components/InviteCollaborator";
import WorkspaceAuditTrail from "@/components/WorkspaceAuditTrail";
import ExportRoadmap from "@/components/ExportRoadmap";
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  PlayCircle,
  AlertCircle,
  Rocket,
  Flag,
  BarChart3,
  FileText,
  Plus,
  ArrowRight,
  Info,
  Paperclip,
} from "lucide-react";

// ─── Status helpers ────────────────────────────────────────────────────────────

type StageStatus = "not_started" | "in_progress" | "awaiting_evidence" | "review_needed" | "completed";
type TaskStatus = "not_started" | "in_progress" | "awaiting_evidence" | "completed" | "skipped";

function stageStatusLabel(status: StageStatus, isLocked: boolean): string {
  if (isLocked) return "Locked";
  switch (status) {
    case "completed": return "Completed";
    case "in_progress": return "In progress";
    case "awaiting_evidence": return "Awaiting evidence";
    case "review_needed": return "Review needed";
    default: return "Not started";
  }
}

function stageStatusColor(status: StageStatus, isLocked: boolean): string {
  if (isLocked) return "bg-muted text-muted-foreground border-border";
  switch (status) {
    case "completed": return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800";
    case "in_progress": return "bg-primary/10 text-primary border-primary/20";
    case "awaiting_evidence": return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800";
    case "review_needed": return "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-800";
    default: return "bg-muted/50 text-muted-foreground border-border/60";
  }
}

function taskStatusIcon(status: TaskStatus) {
  switch (status) {
    case "completed": return <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />;
    case "in_progress": return <PlayCircle className="h-4 w-4 text-primary flex-shrink-0" />;
    case "awaiting_evidence": return <Paperclip className="h-4 w-4 text-amber-500 flex-shrink-0" />;
    case "skipped": return <Circle className="h-4 w-4 text-muted-foreground flex-shrink-0" />;
    default: return <Circle className="h-4 w-4 text-muted-foreground/50 flex-shrink-0" />;
  }
}

// ─── Stage Card ────────────────────────────────────────────────────────────────

interface StageWithTasks {
  id: number;
  stageNumber: number;
  title: string;
  description: string;
  objective: string | null;
  estimatedTimelineLabel: string | null;
  costStatusLabel: string | null;
  status: StageStatus;
  unlockedAt: Date | null;
  completedAt: Date | null;
  tasks: Array<{
    id: number;
    title: string;
    description: string | null;
    evidencePrompt: string | null;
    isRequired: boolean;
    status: TaskStatus;
    completedAt: Date | null;
    notes: string | null;
    taskOrder: number;
  }>;
  gate: {
    id: number;
    gateType: string;
    isSatisfied: boolean;
  } | null;
}

interface StageCardProps {
  stage: StageWithTasks;
  workspaceId: number;
  isNextAction: boolean;
  onTaskStatusChange: (taskId: number, status: TaskStatus) => void;
  isMutating: boolean;
}

// Track which task has evidence panel open
type EvidencePanelState = Record<number, boolean>;

function StageCard({ stage, workspaceId, isNextAction, onTaskStatusChange, isMutating }: StageCardProps) {
  const isLocked = !stage.unlockedAt;
  const [expanded, setExpanded] = useState(isNextAction || stage.status === "in_progress");
  const [evidencePanels, setEvidencePanels] = useState<EvidencePanelState>({});

  const toggleEvidencePanel = (taskId: number) => {
    setEvidencePanels((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const completedCount = stage.tasks.filter((t) => t.status === "completed" || t.status === "skipped").length;
  const totalRequired = stage.tasks.filter((t) => t.isRequired).length;
  const stagePercent = totalRequired === 0 ? 0 : Math.round((completedCount / totalRequired) * 100);

  return (
    <div
      className={cn(
        "rounded-2xl border transition-all",
        isLocked
          ? "border-border/40 bg-muted/20 opacity-70"
          : stage.status === "completed"
          ? "border-emerald-200/60 bg-emerald-50/30 dark:border-emerald-800/40 dark:bg-emerald-950/10"
          : isNextAction
          ? "border-primary/30 bg-primary/3 shadow-sm"
          : "border-border bg-card"
      )}
    >
      {/* Stage header */}
      <button
        className="w-full text-left p-4 sm:p-5"
        onClick={() => !isLocked && setExpanded((v) => !v)}
        disabled={isLocked}
        aria-expanded={expanded}
        aria-label={`Stage ${stage.stageNumber}: ${stage.title}`}
      >
        <div className="flex items-start gap-3">
          {/* Stage number badge */}
          <div className={cn(
            "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold",
            isLocked
              ? "bg-muted text-muted-foreground"
              : stage.status === "completed"
              ? "bg-emerald-500 text-white"
              : isNextAction
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-foreground"
          )}>
            {stage.status === "completed" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : isLocked ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              stage.stageNumber
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                  Stage {stage.stageNumber}
                </p>
                <h3 className={cn(
                  "font-semibold text-sm sm:text-base leading-tight",
                  isLocked ? "text-muted-foreground" : "text-foreground"
                )}>
                  {stage.title}
                </h3>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Status chip */}
                <span className={cn(
                  "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                  stageStatusColor(stage.status, isLocked)
                )}>
                  {stageStatusLabel(stage.status, isLocked)}
                </span>
                {!isLocked && (
                  expanded
                    ? <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    : <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </div>

            {/* Description (always visible) */}
            <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{stage.description}</p>

            {/* Progress mini-bar */}
            {!isLocked && totalRequired > 0 && (
              <div className="mt-2.5 flex items-center gap-2">
                <div className="flex-1 h-1 rounded-full bg-border/60 overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all", stage.status === "completed" ? "bg-emerald-500" : "bg-primary")}
                    style={{ width: `${stagePercent}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground flex-shrink-0">
                  {completedCount}/{totalRequired}
                </span>
              </div>
            )}

            {/* Meta row */}
            {!isLocked && (
              <div className="mt-2 flex items-center gap-3 text-[10px] text-muted-foreground flex-wrap">
                {stage.estimatedTimelineLabel && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {stage.estimatedTimelineLabel}
                  </span>
                )}
                {stage.costStatusLabel && (
                  <span className="flex items-center gap-1">
                    <Info className="h-3 w-3" />
                    {stage.costStatusLabel}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </button>

      {/* Expanded task list */}
      {expanded && !isLocked && (
        <div className="border-t border-border/40 px-4 sm:px-5 pb-4 sm:pb-5">
          {/* Objective */}
          {stage.objective && (
            <div className="mt-4 mb-3 p-3 rounded-xl bg-muted/40 border border-border/40">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Objective</p>
              <p className="text-xs text-foreground leading-relaxed">{stage.objective}</p>
            </div>
          )}

          {/* Tasks */}
          <div className="space-y-2 mt-3">
            {stage.tasks.map((task) => (
              <div
                key={task.id}
                className={cn(
                  "rounded-xl border p-3 transition-all",
                  task.status === "completed"
                    ? "border-emerald-200/60 bg-emerald-50/30 dark:border-emerald-800/40 dark:bg-emerald-950/10"
                    : task.status === "in_progress"
                    ? "border-primary/20 bg-primary/3"
                    : task.status === "awaiting_evidence"
                    ? "border-amber-200/60 bg-amber-50/20 dark:border-amber-800/40 dark:bg-amber-950/10"
                    : "border-border/60 bg-background"
                )}
              >
                <div className="flex items-start gap-2.5">
                  {/* Task status icon / toggle */}
                  <button
                    className="mt-0.5 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 rounded-full"
                    onClick={() => {
                      const next: TaskStatus =
                        task.status === "not_started" ? "in_progress"
                        : task.status === "in_progress" ? "awaiting_evidence"
                        : task.status === "awaiting_evidence" ? "completed"
                        : "not_started";
                      onTaskStatusChange(task.id, next);
                    }}
                    disabled={isMutating}
                    aria-label={`Cycle status for task "${task.title}"`}
                    title={
                      task.status === "not_started" ? "Click to start"
                      : task.status === "in_progress" ? "Click to mark as awaiting evidence"
                      : task.status === "awaiting_evidence" ? "Click to mark as completed"
                      : "Click to reset to not started"
                    }
                  >
                    {taskStatusIcon(task.status)}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      "text-sm font-medium leading-snug",
                      task.status === "completed" ? "line-through text-muted-foreground" : "text-foreground"
                    )}>
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{task.description}</p>
                    )}
                    {task.evidencePrompt && task.status !== "not_started" && (
                      <div className="mt-2 flex items-start gap-1.5 p-2 rounded-lg bg-amber-50/60 border border-amber-200/60 dark:bg-amber-950/20 dark:border-amber-800/40">
                        <FileText className="h-3 w-3 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-[10px] text-amber-700 dark:text-amber-400 leading-relaxed">{task.evidencePrompt}</p>
                      </div>
                    )}
                    {task.completedAt && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Completed {new Date(task.completedAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    )}
                  </div>

                  {/* Quick status label */}
                  {task.status === "not_started" && (
                    <button
                      className="flex-shrink-0 text-[10px] text-primary hover:underline font-medium"
                      onClick={() => onTaskStatusChange(task.id, "in_progress")}
                      disabled={isMutating}
                    >
                      Start
                    </button>
                  )}
                  {task.status === "awaiting_evidence" && (
                    <span className="flex-shrink-0 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800">
                      <Paperclip className="h-2.5 w-2.5" />
                      Awaiting evidence
                    </span>
                  )}
                </div>

                {/* Evidence toggle — shown for in_progress, awaiting_evidence, completed */}
                {(task.status === "in_progress" || task.status === "awaiting_evidence" || task.status === "completed") && (
                  <div className="mt-2 pt-2 border-t border-border/30">
                    <button
                      onClick={() => toggleEvidencePanel(task.id)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-primary transition-colors"
                      aria-expanded={!!evidencePanels[task.id]}
                    >
                      <Paperclip className="h-3 w-3" />
                      {evidencePanels[task.id] ? "Hide evidence" : "Evidence & notes"}
                      {evidencePanels[task.id]
                        ? <ChevronDown className="h-3 w-3" />
                        : <ChevronRight className="h-3 w-3" />
                      }
                    </button>
                    {evidencePanels[task.id] && (
                      <EvidencePanel
                        taskId={task.id}
                        workspaceId={workspaceId}
                      />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Gate notice */}
          {stage.gate && !stage.gate.isSatisfied && stage.status !== "completed" && (
            <div className="mt-3 flex items-start gap-2 p-3 rounded-xl border border-amber-200/60 bg-amber-50/40 dark:border-amber-800/40 dark:bg-amber-950/20">
              <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Complete all required tasks in this stage to unlock Stage {stage.gate.id + 1}.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function FounderRoadmap() {
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const workspaceQuery = trpc.founder.getOrCreateMyWorkspace.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
  // Public, read-only preview for visitors who haven't signed in -- the
  // roadmap is a template for anyone with an idea to follow, not something
  // that should be hidden behind a wall before you even know what's in it.
  // Signing in still gates the personalized, trackable copy (task status,
  // evidence, collaborators) via getOrCreateMyWorkspace above.
  const publicPreviewQuery = trpc.founder.getPublicRoadmapPreview.useQuery(undefined, {
    enabled: !authLoading && !isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
  const nextActionQuery = trpc.founder.getNextAction.useQuery(
    { workspaceId: workspaceQuery.data?.workspace?.id ?? 0 },
    { enabled: !!workspaceQuery.data?.workspace?.id, staleTime: 10 * 1000 }
  );

  const utils = trpc.useUtils();
  const updateTaskMutation = trpc.founder.updateTaskStatus.useMutation({
    onSuccess: () => {
      utils.founder.getOrCreateMyWorkspace.invalidate();
      utils.founder.getNextAction.invalidate();
      utils.founder.getHomeSummary.invalidate();
    },
    onError: () => toast.error("Couldn't update that task. Please try again."),
  });

  const handleTaskStatusChange = (taskId: number, status: "not_started" | "in_progress" | "awaiting_evidence" | "completed" | "skipped") => {
    if (!workspaceQuery.data?.workspace?.id) return;
    updateTaskMutation.mutate({
      taskId,
      workspaceId: workspaceQuery.data.workspace.id,
      status,
    });
  };

  // ── Unauthenticated: public, read-only preview ──
  if (!authLoading && !isAuthenticated) {
    if (publicPreviewQuery.isLoading) {
      return (
        <div className="container py-8 space-y-4 max-w-2xl mx-auto">
          <div className="h-8 w-48 rounded-xl skeleton" />
          <div className="h-32 rounded-2xl skeleton" />
          {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl skeleton" />)}
        </div>
      );
    }
    if (publicPreviewQuery.isError || !publicPreviewQuery.data) {
      return (
        <div className="container py-16 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
          <p className="text-sm text-muted-foreground">Could not load the roadmap. Please try again.</p>
          <Button variant="outline" size="sm" onClick={() => publicPreviewQuery.refetch()}>Retry</Button>
        </div>
      );
    }
    const preview = publicPreviewQuery.data;
    return (
      <div className="container py-6 max-w-2xl mx-auto">
        <div className="mb-4">
          <ContextualBackButton fallbackHref="/" />
        </div>

        <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-background to-primary/3 p-5 sm:p-6 mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-primary mb-3">
            Template — for anyone with an idea
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-foreground tracking-tight leading-tight">
            {preview.title.toUpperCase()}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 mb-4">{preview.subtitle}</p>
          <p className="text-sm text-foreground leading-relaxed mb-4">
            This is the real 8-stage process HAKI Navigator itself followed, published as a template. Read it freely —
            sign in only if you want your own trackable copy, with task status, evidence, and collaborators.
          </p>
          <Button
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => window.location.href = getLoginUrl(window.location.pathname)}
          >
            Sign in to start tracking your own progress
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-3">
          {preview.stages.map((stage) => (
            <div key={stage.stageNumber} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                  {stage.stageNumber}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-base font-bold text-foreground">{stage.title}</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">{stage.description}</p>
                  <p className="text-xs text-muted-foreground mt-2">{stage.estimatedTimelineLabel}</p>
                  <ul className="mt-3 space-y-1.5">
                    {stage.tasks.map((task) => (
                      <li key={task.title} className="flex items-start gap-2 text-sm text-foreground">
                        <Circle className="h-3 w-3 mt-1 shrink-0 text-muted-foreground" />
                        <span>{task.title}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Loading ──
  if (authLoading || workspaceQuery.isLoading) {
    return (

        <div className="container py-8 space-y-4 max-w-2xl mx-auto">
          <div className="h-8 w-48 rounded-xl skeleton" />
          <div className="h-32 rounded-2xl skeleton" />
          {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl skeleton" />)}
        </div>

    );
  }

  const data = workspaceQuery.data;
  if (!data) {
    return (

        <div className="container py-16 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
          <p className="text-sm text-muted-foreground">Could not load your roadmap. Please try again.</p>
          <Button variant="outline" size="sm" onClick={() => workspaceQuery.refetch()}>Retry</Button>
        </div>

    );
  }

  const { workspace, stages, progress } = data;
  const isOwner = !!user && workspace.ownerId === user.id;
  const nextAction = nextActionQuery.data;

  return (

      <div className="container py-6 max-w-2xl mx-auto">
        {/* Back */}
        <div className="mb-4">
          <ContextualBackButton fallbackHref="/" />
        </div>

        {/* ── Overview Panel ── */}
        <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-background to-primary/3 p-5 sm:p-6 mb-6">
          {/* Eyebrow */}
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              Flagship Journey
            </span>
          </div>

          {/* Heading + progress */}
          <div className="flex items-start justify-between gap-4 mb-1">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-black text-foreground tracking-tight leading-tight">
                BUILDING HAKI NAVIGATOR
              </h1>
              <ExportRoadmap workspaceId={workspace.id} title={workspace.title} />
            </div>
            <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
              <span className="text-3xl font-bold text-primary leading-none">{progress.percent}%</span>
              <span className="text-[10px] text-muted-foreground">complete</span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-4">From idea to national project</p>

          {/* Progress bar */}
          <div className="h-2 w-full rounded-full bg-border/60 mb-4 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-700"
              style={{ width: `${progress.percent}%` }}
            />
          </div>

          {/* Stats */}
          <div className="flex items-center gap-5 text-xs text-muted-foreground mb-5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5 text-primary" />
              <span><span className="font-semibold text-foreground">{progress.completedTasks}</span> completed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Flag className="h-3.5 w-3.5 text-amber-500" />
              <span><span className="font-semibold text-foreground">{progress.inProgressTasks}</span> in progress</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Circle className="h-3.5 w-3.5 text-muted-foreground" />
              <span><span className="font-semibold text-foreground">{progress.notStartedTasks}</span> not started</span>
            </div>
          </div>

          {/* Next action button. nextActionQuery failing previously looked
              identical to "no next action" below, which claims "All tasks
              complete" -- a false positive, not just a missing prompt. */}
          {nextActionQuery.isError ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <AlertCircle className="h-3.5 w-3.5 text-destructive" />
              Couldn't load your next action.
              <button onClick={() => nextActionQuery.refetch()} className="text-primary hover:underline font-medium">Retry</button>
            </div>
          ) : nextAction ? (
            <div className="flex items-center gap-3">
              <Button
                className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => {
                  // Scroll to the stage card
                  const el = document.getElementById(`stage-${nextAction.stage.stageNumber}`);
                  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                  // Mark task as in_progress if not_started
                  if (nextAction.task.status === "not_started") {
                    handleTaskStatusChange(nextAction.task.id, "in_progress");
                  }
                }}
                disabled={updateTaskMutation.isPending}
              >
                <Rocket className="h-4 w-4" />
                Next action
              </Button>
              <div className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Stage {nextAction.stage.stageNumber}:</span>{" "}
                {nextAction.task.title}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              All tasks complete — well done!
            </div>
          )}
        </div>

        {/* ── Disclaimer ── */}
        <div className="flex items-start gap-2 p-3 rounded-xl border border-border/60 bg-muted/30 mb-6">
          <Info className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            This roadmap is a private planning tool. It does not grant IP rights, legal protection, or official status.
            Costs and timelines are planning estimates only. Always consult a qualified Kenyan legal or IP professional for advice specific to your situation.
          </p>
        </div>

        {/* ── Stage Cards ── */}
        <div className="space-y-3">
          {stages.map((stage) => (
            <div key={stage.id} id={`stage-${stage.stageNumber}`}>
              <StageCard
                stage={stage as StageWithTasks}
                workspaceId={workspace.id}
                isNextAction={nextAction?.stage.id === stage.id}
                onTaskStatusChange={handleTaskStatusChange}
                isMutating={updateTaskMutation.isPending}
              />
            </div>
          ))}
        </div>

        {/* ── Team & Activity ── */}
        <div className="mt-10 space-y-8">
          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border/60" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Team & Activity</span>
            <div className="flex-1 h-px bg-border/60" />
          </div>

          {/* Team management */}
          <div className="rounded-2xl border border-border/60 bg-card p-5">
            <InviteCollaborator
              workspaceId={workspace.id}
              isOwner={isOwner}
              currentUserId={user?.id}
            />
          </div>

          {/* Audit trail — owner only */}
          {isOwner && (
            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <WorkspaceAuditTrail workspaceId={workspace.id} />
            </div>
          )}
        </div>

        {/* ── Footer note ── */}
        <div className="mt-8 text-center text-[11px] text-muted-foreground space-y-1">
          <p>Your roadmap is private. Only you and explicitly invited collaborators can view it.</p>
          <p>Evidence and task history are never deleted automatically.</p>
        </div>
      </div>

  );
}
