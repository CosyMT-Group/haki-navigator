/**
 * EvidencePanel — inline evidence viewer and attachment form for a roadmap task.
 *
 * Usage:
 *   <EvidencePanel taskId={task.id} workspaceId={workspaceId} />
 *
 * Features:
 * - Lists existing evidence items for the task (title, type badge, date, content preview)
 * - "Add evidence" form: title, content/URL, type selector, confidentiality toggle
 * - Calls trpc.founder.addEvidence.mutate on submit
 * - Calls trpc.founder.getTaskEvidence.useQuery to list items
 * - Confidential by default (matching the router default)
 * - Never throws — errors are shown inline
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  FileText,
  Link2,
  BookOpen,
  Clipboard,
  ExternalLink,
  Plus,
  ChevronDown,
  ChevronUp,
  Lock,
  Unlock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Trash2,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type EvidenceType = "note" | "link" | "document" | "decision_log" | "external_ref";

const EVIDENCE_TYPE_OPTIONS: Array<{ value: EvidenceType; label: string; icon: React.ReactNode }> = [
  { value: "note", label: "Note", icon: <FileText className="h-3.5 w-3.5" /> },
  { value: "link", label: "Link", icon: <Link2 className="h-3.5 w-3.5" /> },
  { value: "decision_log", label: "Decision log", icon: <Clipboard className="h-3.5 w-3.5" /> },
  { value: "document", label: "Document ref", icon: <BookOpen className="h-3.5 w-3.5" /> },
  { value: "external_ref", label: "External ref", icon: <ExternalLink className="h-3.5 w-3.5" /> },
];

function evidenceTypeIcon(type: EvidenceType) {
  switch (type) {
    case "note": return <FileText className="h-3 w-3" />;
    case "link": return <Link2 className="h-3 w-3" />;
    case "decision_log": return <Clipboard className="h-3 w-3" />;
    case "document": return <BookOpen className="h-3 w-3" />;
    case "external_ref": return <ExternalLink className="h-3 w-3" />;
  }
}

function evidenceTypeBadgeColor(type: EvidenceType): string {
  switch (type) {
    case "note": return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800";
    case "link": return "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/30 dark:text-violet-400 dark:border-violet-800";
    case "decision_log": return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800";
    case "document": return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800";
    case "external_ref": return "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-950/30 dark:text-slate-400 dark:border-slate-800";
  }
}

// ─── Add Evidence Form ────────────────────────────────────────────────────────

interface AddEvidenceFormProps {
  taskId: number;
  workspaceId: number;
  onSuccess: () => void;
  onCancel: () => void;
}

function AddEvidenceForm({ taskId, workspaceId, onSuccess, onCancel }: AddEvidenceFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [evidenceType, setEvidenceType] = useState<EvidenceType>("note");
  const [isConfidential, setIsConfidential] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const addMutation = trpc.founder.addEvidence.useMutation({
    onSuccess: () => {
      setTitle("");
      setContent("");
      setEvidenceType("note");
      setIsConfidential(true);
      setError(null);
      onSuccess();
    },
    onError: (err) => {
      setError(err.message ?? "Failed to save evidence. Please try again.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a title for this evidence item.");
      return;
    }
    if (evidenceType === "link" && content.trim() && !content.trim().startsWith("http")) {
      setError("Links must start with http:// or https://");
      return;
    }
    setError(null);
    addMutation.mutate({
      taskId,
      workspaceId,
      evidenceType,
      title: title.trim(),
      content: content.trim() || undefined,
      isConfidential,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-border/40 mt-3">
      {/* Type selector */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Type</p>
        <div className="flex flex-wrap gap-1.5">
          {EVIDENCE_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setEvidenceType(opt.value)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all",
                evidenceType === opt.value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
              )}
            >
              {opt.icon}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Title */}
      <div>
        <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
          Title <span className="text-destructive">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            evidenceType === "link" ? "e.g. KRA PIN certificate link"
            : evidenceType === "decision_log" ? "e.g. Decision: chose limited company structure"
            : evidenceType === "document" ? "e.g. Concept note v1.2"
            : "e.g. Notes from advisor meeting"
          }
          maxLength={255}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
          required
        />
      </div>

      {/* Content / URL */}
      <div>
        <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
          {evidenceType === "link" ? "URL" : "Content (optional)"}
        </label>
        {evidenceType === "link" ? (
          <input
            type="url"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
          />
        ) : (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              evidenceType === "decision_log"
                ? "Describe the decision, the options considered, and the rationale…"
                : evidenceType === "document"
                ? "Describe the document or paste a reference/location…"
                : "Add your notes here…"
            }
            rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 resize-none"
          />
        )}
      </div>

      {/* Confidentiality toggle */}
      <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 bg-muted/30">
        <div className="flex items-center gap-2">
          {isConfidential
            ? <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            : <Unlock className="h-3.5 w-3.5 text-muted-foreground" />
          }
          <div>
            <p className="text-xs font-medium text-foreground">
              {isConfidential ? "Confidential" : "Not confidential"}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {isConfidential
                ? "Only visible to you and invited collaborators"
                : "May be visible in shared views"}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isConfidential}
          onClick={() => setIsConfidential((v) => !v)}
          className={cn(
            "relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30",
            isConfidential ? "bg-amber-500" : "bg-muted-foreground/30"
          )}
        >
          <span
            className={cn(
              "inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform",
              isConfidential ? "translate-x-4.5" : "translate-x-0.5"
            )}
          />
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg border border-destructive/30 bg-destructive/5">
          <AlertCircle className="h-3.5 w-3.5 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        <Button
          type="submit"
          size="sm"
          className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
          disabled={addMutation.isPending || !title.trim()}
        >
          {addMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" />
          )}
          Save evidence
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={addMutation.isPending}
          className="text-muted-foreground"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

// ─── Evidence Item ────────────────────────────────────────────────────────────

interface EvidenceItemProps {
  item: {
    id: number;
    title: string;
    evidenceType: EvidenceType;
    content: string | null;
    isConfidential: boolean;
    createdAt: Date;
  };
}

function EvidenceItem({ item }: EvidenceItemProps) {
  const [expanded, setExpanded] = useState(false);
  const hasContent = !!item.content?.trim();
  const isLink = item.evidenceType === "link";

  return (
    <div className="rounded-lg border border-border/60 bg-background p-2.5 space-y-1.5">
      <div className="flex items-start gap-2">
        {/* Type badge */}
        <span className={cn(
          "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold flex-shrink-0 mt-0.5",
          evidenceTypeBadgeColor(item.evidenceType)
        )}>
          {evidenceTypeIcon(item.evidenceType)}
          {EVIDENCE_TYPE_OPTIONS.find((o) => o.value === item.evidenceType)?.label ?? item.evidenceType}
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-foreground leading-snug">{item.title}</p>
            <div className="flex items-center gap-1 flex-shrink-0">
              {item.isConfidential && (
                <Lock className="h-3 w-3 text-amber-500" aria-label="Confidential" />
              )}
              {hasContent && (
                <button
                  onClick={() => setExpanded((v) => !v)}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={expanded ? "Collapse content" : "Expand content"}
                >
                  {expanded
                    ? <ChevronUp className="h-3.5 w-3.5" />
                    : <ChevronDown className="h-3.5 w-3.5" />
                  }
                </button>
              )}
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {new Date(item.createdAt).toLocaleDateString("en-KE", {
              day: "numeric", month: "short", year: "numeric",
            })}
          </p>
        </div>
      </div>

      {/* Content (expanded) */}
      {expanded && hasContent && (
        <div className="mt-1 pl-1">
          {isLink ? (
            <a
              href={item.content!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline break-all"
            >
              <ExternalLink className="h-3 w-3 flex-shrink-0" />
              {item.content}
            </a>
          ) : (
            <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">{item.content}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── EvidencePanel ────────────────────────────────────────────────────────────

interface EvidencePanelProps {
  taskId: number;
  workspaceId: number;
  /** If true, the "Add evidence" form is shown immediately */
  defaultShowForm?: boolean;
}

export default function EvidencePanel({ taskId, workspaceId, defaultShowForm = false }: EvidencePanelProps) {
  const [showForm, setShowForm] = useState(defaultShowForm);

  const evidenceQuery = trpc.founder.getTaskEvidence.useQuery(
    { taskId, workspaceId },
    { staleTime: 15 * 1000 }
  );
  const utils = trpc.useUtils();

  const handleSuccess = () => {
    setShowForm(false);
    utils.founder.getTaskEvidence.invalidate({ taskId, workspaceId });
  };

  const items = evidenceQuery.data ?? [];

  return (
    <div className="mt-2 space-y-2">
      {/* Evidence list */}
      {evidenceQuery.isLoading ? (
        <div className="space-y-1.5">
          {[1, 2].map((i) => (
            <div key={i} className="h-10 rounded-lg skeleton" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="space-y-1.5">
          {items.map((item) => (
            <EvidenceItem
              key={item.id}
              item={{
                ...item,
                evidenceType: item.evidenceType as EvidenceType,
                createdAt: new Date(item.createdAt),
              }}
            />
          ))}
        </div>
      ) : !showForm ? (
        <p className="text-[11px] text-muted-foreground italic px-1">No evidence attached yet.</p>
      ) : null}

      {/* Add form or Add button */}
      {showForm ? (
        <AddEvidenceForm
          taskId={taskId}
          workspaceId={workspaceId}
          onSuccess={handleSuccess}
          onCancel={() => setShowForm(false)}
        />
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-primary/30 px-3 py-1.5 text-[11px] font-medium text-primary hover:bg-primary/5 hover:border-primary/50 transition-all"
        >
          <Plus className="h-3 w-3" />
          Add evidence
        </button>
      )}
    </div>
  );
}
