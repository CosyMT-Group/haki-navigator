/**
 * WorkspaceAuditTrail — immutable timeline of workspace_audit_events.
 *
 * Usage:
 *   <WorkspaceAuditTrail workspaceId={id} />
 *
 * Features:
 * - Fetches audit events via trpc.founder.getAuditTrail (owner-only)
 * - Renders a vertical timeline with event type icon, actor, target, and timestamp
 * - "Load more" button for pagination (default limit: 20)
 * - Gracefully handles loading and empty states
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  History,
  CheckCircle2,
  PlayCircle,
  Paperclip,
  UserPlus,
  UserMinus,
  Lock,
  Unlock,
  FileText,
  Settings,
  ChevronDown,
  Loader2,
} from "lucide-react";

// ─── Event type config ────────────────────────────────────────────────────────

interface EventConfig {
  label: string;
  icon: React.ReactNode;
  color: string;
}

function getEventConfig(eventType: string): EventConfig {
  switch (eventType) {
    case "task_status_updated":
      return { label: "Task updated", icon: <CheckCircle2 className="h-3.5 w-3.5" />, color: "text-primary bg-primary/10 border-primary/20" };
    case "stage_completed":
      return { label: "Stage completed", icon: <CheckCircle2 className="h-3.5 w-3.5" />, color: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/30 dark:border-emerald-800" };
    case "stage_unlocked":
      return { label: "Stage unlocked", icon: <Unlock className="h-3.5 w-3.5" />, color: "text-violet-600 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-950/30 dark:border-violet-800" };
    case "evidence_added":
      return { label: "Evidence added", icon: <Paperclip className="h-3.5 w-3.5" />, color: "text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-950/30 dark:border-amber-800" };
    case "collaborator_invited":
      return { label: "Collaborator invited", icon: <UserPlus className="h-3.5 w-3.5" />, color: "text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-950/30 dark:border-blue-800" };
    case "collaborator_removed":
      return { label: "Collaborator removed", icon: <UserMinus className="h-3.5 w-3.5" />, color: "text-slate-600 bg-slate-50 border-slate-200 dark:text-slate-400 dark:bg-slate-950/30 dark:border-slate-800" };
    case "workspace_created":
      return { label: "Workspace created", icon: <Settings className="h-3.5 w-3.5" />, color: "text-primary bg-primary/10 border-primary/20" };
    case "gate_satisfied":
      return { label: "Gate satisfied", icon: <Lock className="h-3.5 w-3.5" />, color: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/30 dark:border-emerald-800" };
    default:
      return { label: eventType.replace(/_/g, " "), icon: <FileText className="h-3.5 w-3.5" />, color: "text-muted-foreground bg-muted/40 border-border" };
  }
}

function formatEventDescription(eventType: string, metadata: Record<string, unknown> | null): string {
  if (!metadata) return "";
  switch (eventType) {
    case "task_status_updated":
      return metadata.status ? `Status → ${String(metadata.status).replace(/_/g, " ")}` : "";
    case "evidence_added":
      return metadata.evidenceType ? `Type: ${String(metadata.evidenceType).replace(/_/g, " ")}` : "";
    case "collaborator_invited":
      return metadata.email ? `${String(metadata.email)} as ${String(metadata.role ?? "collaborator")}` : "";
    case "collaborator_removed":
      return metadata.role ? `Role was: ${String(metadata.role)}` : "";
    default:
      return "";
  }
}

function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

// ─── WorkspaceAuditTrail ──────────────────────────────────────────────────────

interface WorkspaceAuditTrailProps {
  workspaceId: number;
}

export default function WorkspaceAuditTrail({ workspaceId }: WorkspaceAuditTrailProps) {
  const [limit, setLimit] = useState(20);

  const auditQuery = trpc.founder.getAuditTrail.useQuery(
    { workspaceId, limit },
    { staleTime: 15 * 1000 }
  );

  const events = auditQuery.data ?? [];

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">Activity log</h3>
        <span className="inline-flex items-center rounded-full border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </div>

      {/* Loading */}
      {auditQuery.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="h-7 w-7 rounded-full skeleton flex-shrink-0" />
              <div className="flex-1 space-y-1.5 pt-1">
                <div className="h-3 w-32 rounded skeleton" />
                <div className="h-2.5 w-48 rounded skeleton" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="text-xs text-muted-foreground italic px-1">No activity recorded yet.</p>
      ) : (
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-3.5 top-0 bottom-0 w-px bg-border/60" aria-hidden="true" />

          <div className="space-y-0">
            {events.map((event, idx) => {
              const config = getEventConfig(event.eventType);
              const meta = event.metadata as Record<string, unknown> | null;
              const description = formatEventDescription(event.eventType, meta);
              const isLast = idx === events.length - 1;

              return (
                <div key={event.id} className={cn("relative flex gap-3 pl-0", !isLast && "pb-3")}>
                  {/* Icon bubble */}
                  <div className={cn(
                    "relative z-10 flex-shrink-0 h-7 w-7 rounded-full border flex items-center justify-center",
                    config.color
                  )}>
                    {config.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-foreground leading-snug">{config.label}</p>
                      <span className="text-[10px] text-muted-foreground flex-shrink-0 whitespace-nowrap">
                        {formatRelativeTime(new Date(event.createdAt))}
                      </span>
                    </div>
                    {description && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">{description}</p>
                    )}
                    <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                      {new Date(event.createdAt).toLocaleString("en-KE", {
                        day: "numeric", month: "short", year: "numeric",
                        hour: "2-digit", minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Load more */}
          {events.length >= limit && (
            <button
              onClick={() => setLimit((l) => l + 20)}
              disabled={auditQuery.isFetching}
              className="mt-3 ml-10 inline-flex items-center gap-1.5 text-[11px] font-medium text-primary hover:underline disabled:opacity-50"
            >
              {auditQuery.isFetching ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
