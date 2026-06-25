import { useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Pencil,
  RotateCcw,
  Info,
  ShieldCheck,
  ShieldAlert,
  Loader2,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface AIDraft {
  title: string;
  description: string;
  institution: string;
  requiredDocuments: string[];
  fees: { label: string; amount: string; currency: string }[];
  estimatedDays: number | null;
  commonFailureModes: string[];
  tips: string[];
  officialUrl: string | null;
  sourceName: string;
  uncertainFields: string[];
  changesSummary: string;
}

interface OriginalNode {
  title: string;
  description: string;
  institution: string;
  requiredDocuments: string[];
  fees: { label: string; amount: string; currency: string }[] | null;
  estimatedDays: number | null;
  commonFailureModes: string[] | null;
  tips: string[] | null;
  sourceUrl: string | null;
  sourceName: string | null;
  lastVerifiedAt: Date | null;
  daysSince: number;
  staleness: string;
}

interface AIDraftModalProps {
  open: boolean;
  onClose: () => void;
  nodeId: number;
  nodeTitle: string;
  templateTitle: string;
  staleness: string;
  daysSince: number;
  onAccepted: () => void;
}

// ─── Field Diff Row ───────────────────────────────────────────────────────────
function DiffRow({
  label,
  original,
  draft,
  isUncertain,
  accepted,
  onToggleAccept,
  editValue,
  onEdit,
  isEditing,
  onStartEdit,
  onCancelEdit,
}: {
  label: string;
  original: string;
  draft: string;
  isUncertain: boolean;
  accepted: boolean;
  onToggleAccept: () => void;
  editValue: string;
  onEdit: (v: string) => void;
  isEditing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
}) {
  const hasChanged = original.trim() !== draft.trim();

  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-smooth",
        accepted
          ? "border-emerald-200 bg-emerald-50/50"
          : "border-border bg-card",
        isUncertain && "border-amber-200 bg-amber-50/30"
      )}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            {label}
          </span>
          {isUncertain && (
            <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 text-[10px] px-1.5 py-0.5 gap-1">
              <AlertTriangle className="h-2.5 w-2.5" />
              AI uncertain
            </Badge>
          )}
          {hasChanged && !isUncertain && (
            <Badge variant="outline" className="text-primary border-primary/30 bg-primary/5 text-[10px] px-1.5 py-0.5 gap-1">
              <Sparkles className="h-2.5 w-2.5" />
              Updated
            </Badge>
          )}
          {!hasChanged && (
            <Badge variant="outline" className="text-muted-foreground border-border text-[10px] px-1.5 py-0.5">
              Unchanged
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button size="sm" variant="ghost" className="h-6 text-xs px-2" onClick={onCancelEdit}>
                Cancel
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
              onClick={onStartEdit}
              title="Edit this field"
            >
              <Pencil className="h-3 w-3" />
            </Button>
          )}
          <button
            onClick={onToggleAccept}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-smooth border",
              accepted
                ? "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200"
                : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
            )}
          >
            {accepted ? (
              <><CheckCircle2 className="h-3 w-3" /> Accepted</>
            ) : (
              <><XCircle className="h-3 w-3" /> Accept</>
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        {/* Original */}
        <div>
          <p className="text-[10px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Original</p>
          <p className={cn("text-foreground/70 leading-relaxed", hasChanged && "line-through text-muted-foreground/60")}>
            {original || <span className="italic text-muted-foreground/50">—</span>}
          </p>
        </div>
        {/* AI Draft */}
        <div>
          <p className="text-[10px] font-medium text-primary mb-1.5 uppercase tracking-wide flex items-center gap-1">
            <Sparkles className="h-2.5 w-2.5" /> AI Draft
          </p>
          {isEditing ? (
            <Textarea
              value={editValue}
              onChange={e => onEdit(e.target.value)}
              className="text-sm min-h-[80px] resize-none"
              autoFocus
            />
          ) : (
            <p className={cn("leading-relaxed", hasChanged ? "text-foreground font-medium" : "text-foreground/70")}>
              {editValue || <span className="italic text-muted-foreground/50">—</span>}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── List Field Diff ──────────────────────────────────────────────────────────
function ListDiffRow({
  label,
  original,
  draft,
  isUncertain,
  accepted,
  onToggleAccept,
}: {
  label: string;
  original: string[];
  draft: string[];
  isUncertain: boolean;
  accepted: boolean;
  onToggleAccept: () => void;
}) {
  const hasChanged = JSON.stringify(original) !== JSON.stringify(draft);

  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-smooth",
        accepted ? "border-emerald-200 bg-emerald-50/50" : "border-border bg-card",
        isUncertain && "border-amber-200 bg-amber-50/30"
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</span>
          {isUncertain && (
            <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 text-[10px] px-1.5 py-0.5 gap-1">
              <AlertTriangle className="h-2.5 w-2.5" /> AI uncertain
            </Badge>
          )}
          {hasChanged && !isUncertain && (
            <Badge variant="outline" className="text-primary border-primary/30 bg-primary/5 text-[10px] px-1.5 py-0.5 gap-1">
              <Sparkles className="h-2.5 w-2.5" /> Updated
            </Badge>
          )}
        </div>
        <button
          onClick={onToggleAccept}
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-smooth border",
            accepted
              ? "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200"
              : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
          )}
        >
          {accepted ? <><CheckCircle2 className="h-3 w-3" /> Accepted</> : <><XCircle className="h-3 w-3" /> Accept</>}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-[10px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Original</p>
          <ul className="space-y-1">
            {original.length > 0 ? original.map((item, i) => (
              <li key={i} className={cn("text-foreground/70 text-xs", hasChanged && "line-through text-muted-foreground/50")}>
                • {item}
              </li>
            )) : <li className="text-muted-foreground/50 italic text-xs">—</li>}
          </ul>
        </div>
        <div>
          <p className="text-[10px] font-medium text-primary mb-1.5 uppercase tracking-wide flex items-center gap-1">
            <Sparkles className="h-2.5 w-2.5" /> AI Draft
          </p>
          <ul className="space-y-1">
            {draft.length > 0 ? draft.map((item, i) => (
              <li key={i} className={cn("text-xs", hasChanged ? "text-foreground font-medium" : "text-foreground/70")}>
                • {item}
              </li>
            )) : <li className="text-muted-foreground/50 italic text-xs">—</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────
export default function AIDraftModal({
  open,
  onClose,
  nodeId,
  nodeTitle,
  templateTitle,
  staleness,
  daysSince,
  onAccepted,
}: AIDraftModalProps) {
  const [draftData, setDraftData] = useState<{
    originalNode: OriginalNode;
    draft: AIDraft;
    generatedAt: Date;
  } | null>(null);

  // Per-field accept state
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  // Per-field edit state (only text fields)
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [editingField, setEditingField] = useState<string | null>(null);
  const [markVerified, setMarkVerified] = useState(false);

  const generateMutation = trpc.admin.generateAIDraft.useMutation({
    onSuccess: (data) => {
      setDraftData(data as unknown as { originalNode: OriginalNode; draft: AIDraft; generatedAt: Date });
      // Pre-accept all fields that are not uncertain
      const draft = (data.draft as unknown) as AIDraft;
      const uncertain = new Set(draft.uncertainFields ?? []);
      const initialAccepted: Record<string, boolean> = {};
      const textFields = ["title", "description", "institution", "officialUrl", "sourceName"];
      const listFields = ["requiredDocuments", "commonFailureModes", "tips"];
      [...textFields, ...listFields, "fees", "estimatedDays"].forEach(f => {
        initialAccepted[f] = !uncertain.has(f);
      });
      setAccepted(initialAccepted);
      // Initialise edit values
      const edits: Record<string, string> = {};
      textFields.forEach(f => {
        edits[f] = String((draft as any)[f] ?? "");
      });
      setEditValues(edits);
    },
    onError: (err) => {
      toast.error(err.message ?? "AI draft generation failed.");
    },
  });

  const acceptMutation = trpc.admin.acceptAIDraft.useMutation({
    onSuccess: () => {
      toast.success(
        markVerified
          ? "Draft accepted and marked as verified."
          : "Draft applied. Node is now marked 'AI Draft — Pending Verification'."
      );
      onAccepted();
      handleClose();
    },
    onError: (err) => {
      toast.error(err.message ?? "Failed to apply draft.");
    },
  });

  const utils = trpc.useUtils();

  const handleGenerate = useCallback(() => {
    setDraftData(null);
    setAccepted({});
    setEditValues({});
    setEditingField(null);
    generateMutation.mutate({ nodeId });
  }, [nodeId, generateMutation]);

  const handleClose = useCallback(() => {
    setDraftData(null);
    setAccepted({});
    setEditValues({});
    setEditingField(null);
    setMarkVerified(false);
    onClose();
  }, [onClose]);

  const toggleAccept = (field: string) => {
    setAccepted(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleAcceptDraft = useCallback(() => {
    if (!draftData) return;
    const { draft } = draftData;

    acceptMutation.mutate({
      nodeId,
      title: accepted.title ? editValues.title || draft.title : draftData.originalNode.title,
      description: accepted.description ? editValues.description || draft.description : draftData.originalNode.description,
      institution: accepted.institution ? editValues.institution || draft.institution : draftData.originalNode.institution,
      requiredDocuments: accepted.requiredDocuments ? draft.requiredDocuments : draftData.originalNode.requiredDocuments,
      fees: accepted.fees ? draft.fees : (draftData.originalNode.fees ?? []),
      estimatedDays: accepted.estimatedDays ? draft.estimatedDays : draftData.originalNode.estimatedDays,
      commonFailureModes: accepted.commonFailureModes ? draft.commonFailureModes : (draftData.originalNode.commonFailureModes ?? []),
      tips: accepted.tips ? draft.tips : (draftData.originalNode.tips ?? []),
      officialUrl: accepted.officialUrl ? (editValues.officialUrl || draft.officialUrl) : draftData.originalNode.sourceUrl,
      sourceName: accepted.sourceName ? (editValues.sourceName || draft.sourceName) : (draftData.originalNode.sourceName ?? ""),
      markVerified,
    });

    utils.admin.listNodes.invalidate();
  }, [draftData, accepted, editValues, nodeId, markVerified, acceptMutation, utils]);

  const acceptedCount = Object.values(accepted).filter(Boolean).length;
  const totalFields = Object.keys(accepted).length;

  const stalenessColor = staleness === "critical"
    ? "text-red-600 bg-red-50 border-red-200"
    : staleness === "stale"
    ? "text-orange-600 bg-orange-50 border-orange-200"
    : "text-amber-600 bg-amber-50 border-amber-200";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 gap-0 overflow-hidden flex flex-col">
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <DialogTitle className="text-lg font-semibold">AI Content Draft</DialogTitle>
              </div>
              <DialogDescription className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{nodeTitle}</span>
                <span className="mx-1.5 text-muted-foreground/50">·</span>
                {templateTitle}
              </DialogDescription>
            </div>
            <Badge
              variant="outline"
              className={cn("shrink-0 text-xs font-semibold capitalize px-2.5 py-1 border", stalenessColor)}
            >
              {staleness} · {daysSince}d ago
            </Badge>
          </div>
        </DialogHeader>

        {/* Body */}
        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6 py-5 space-y-5">

            {/* Generate CTA / Status */}
            {!draftData && !generateMutation.isPending && (
              <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/3 p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mx-auto mb-4">
                  <Sparkles className="h-7 w-7 text-primary" />
                </div>
                <h3 className="font-semibold text-base mb-2">Generate AI Draft</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-5">
                  The AI will review this step's current content and draft updated guidance grounded in current Kenyan law and official sources.
                </p>
                <div className="flex items-center justify-center gap-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-5 max-w-sm mx-auto">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Always review the draft before accepting. AI suggestions require human verification.
                </div>
                <Button
                  onClick={handleGenerate}
                  className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Sparkles className="h-4 w-4" />
                  Generate Draft
                </Button>
              </div>
            )}

            {/* Loading skeleton */}
            {generateMutation.isPending && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span>Analysing current content and drafting updates grounded in Kenyan sources…</span>
                </div>
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-28 rounded-xl" />
                ))}
              </div>
            )}

            {/* Draft content */}
            {draftData && (
              <div className="space-y-4">
                {/* Changes summary banner */}
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex gap-3">
                  <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-primary mb-0.5">AI Summary of Changes</p>
                    <p className="text-sm text-foreground/80">{draftData.draft.changesSummary}</p>
                  </div>
                </div>

                {/* Uncertain fields warning */}
                {draftData.draft.uncertainFields.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 flex gap-3">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-amber-700 mb-1">Fields requiring manual verification</p>
                      <p className="text-xs text-amber-600">
                        The AI was uncertain about: <strong>{draftData.draft.uncertainFields.join(", ")}</strong>.
                        These fields have been pre-deselected. Verify them manually before accepting.
                      </p>
                    </div>
                  </div>
                )}

                {/* Acceptance progress */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{acceptedCount} of {totalFields} fields accepted</span>
                  <div className="flex gap-2">
                    <button
                      className="text-primary hover:underline"
                      onClick={() => setAccepted(prev => Object.fromEntries(Object.keys(prev).map(k => [k, true])))}
                    >
                      Accept all
                    </button>
                    <span>·</span>
                    <button
                      className="text-muted-foreground hover:underline"
                      onClick={() => setAccepted(prev => Object.fromEntries(Object.keys(prev).map(k => [k, false])))}
                    >
                      Reject all
                    </button>
                    <span>·</span>
                    <button
                      className="text-muted-foreground hover:underline flex items-center gap-1"
                      onClick={handleGenerate}
                    >
                      <RotateCcw className="h-3 w-3" /> Regenerate
                    </button>
                  </div>
                </div>

                {/* Text fields */}
                {(["title", "description", "institution"] as const).map(field => (
                  <DiffRow
                    key={field}
                    label={field.replace(/([A-Z])/g, " $1").trim()}
                    original={String((draftData.originalNode as any)[field] ?? "")}
                    draft={String((draftData.draft as any)[field] ?? "")}
                    isUncertain={draftData.draft.uncertainFields.includes(field)}
                    accepted={!!accepted[field]}
                    onToggleAccept={() => toggleAccept(field)}
                    editValue={editValues[field] ?? String((draftData.draft as any)[field] ?? "")}
                    onEdit={v => setEditValues(prev => ({ ...prev, [field]: v }))}
                    isEditing={editingField === field}
                    onStartEdit={() => setEditingField(field)}
                    onCancelEdit={() => setEditingField(null)}
                  />
                ))}

                {/* List fields */}
                {(["requiredDocuments", "commonFailureModes", "tips"] as const).map(field => (
                  <ListDiffRow
                    key={field}
                    label={field.replace(/([A-Z])/g, " $1").trim()}
                    original={(draftData.originalNode as any)[field] ?? []}
                    draft={(draftData.draft as any)[field] ?? []}
                    isUncertain={draftData.draft.uncertainFields.includes(field)}
                    accepted={!!accepted[field]}
                    onToggleAccept={() => toggleAccept(field)}
                  />
                ))}

                {/* Fees */}
                <div className={cn(
                  "rounded-xl border p-4 transition-smooth",
                  accepted.fees ? "border-emerald-200 bg-emerald-50/50" : "border-border bg-card",
                  draftData.draft.uncertainFields.includes("fees") && "border-amber-200 bg-amber-50/30"
                )}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Fees</span>
                      {draftData.draft.uncertainFields.includes("fees") && (
                        <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 text-[10px] px-1.5 py-0.5 gap-1">
                          <AlertTriangle className="h-2.5 w-2.5" /> AI uncertain
                        </Badge>
                      )}
                    </div>
                    <button
                      onClick={() => toggleAccept("fees")}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-smooth border",
                        accepted.fees
                          ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                          : "bg-muted text-muted-foreground border-border"
                      )}
                    >
                      {accepted.fees ? <><CheckCircle2 className="h-3 w-3" /> Accepted</> : <><XCircle className="h-3 w-3" /> Accept</>}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-[10px] font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Original</p>
                      {(draftData.originalNode.fees ?? []).length > 0 ? (
                        (draftData.originalNode.fees ?? []).map((f, i) => (
                          <div key={i} className="text-xs text-foreground/70 line-through">{f.label}: {f.amount} {f.currency}</div>
                        ))
                      ) : <span className="text-xs text-muted-foreground/50 italic">—</span>}
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-primary mb-1.5 uppercase tracking-wide flex items-center gap-1">
                        <Sparkles className="h-2.5 w-2.5" /> AI Draft
                      </p>
                      {draftData.draft.fees.length > 0 ? (
                        draftData.draft.fees.map((f, i) => (
                          <div key={i} className="text-xs text-foreground font-medium">{f.label}: {f.amount} {f.currency}</div>
                        ))
                      ) : <span className="text-xs text-muted-foreground/50 italic">—</span>}
                    </div>
                  </div>
                </div>

                {/* Source / Official URL */}
                {(["officialUrl", "sourceName"] as const).map(field => (
                  <DiffRow
                    key={field}
                    label={field === "officialUrl" ? "Official URL" : "Source Name"}
                    original={String(field === "officialUrl" ? (draftData.originalNode.sourceUrl ?? "") : (draftData.originalNode.sourceName ?? ""))}
                    draft={String((draftData.draft as any)[field] ?? "")}
                    isUncertain={draftData.draft.uncertainFields.includes(field)}
                    accepted={!!accepted[field]}
                    onToggleAccept={() => toggleAccept(field)}
                    editValue={editValues[field] ?? String((draftData.draft as any)[field] ?? "")}
                    onEdit={v => setEditValues(prev => ({ ...prev, [field]: v }))}
                    isEditing={editingField === field}
                    onStartEdit={() => setEditingField(field)}
                    onCancelEdit={() => setEditingField(null)}
                  />
                ))}

                <Separator />

                {/* Provenance & verification toggle */}
                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="text-xs text-muted-foreground leading-relaxed">
                      By default, accepted fields are saved with provenance tier <strong>"Unverified — AI Draft"</strong>.
                      Enable the toggle below only if you have independently verified the AI's suggestions against an official source.
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      id="mark-verified"
                      checked={markVerified}
                      onCheckedChange={setMarkVerified}
                    />
                    <Label htmlFor="mark-verified" className="text-sm cursor-pointer">
                      <span className="font-medium">Mark as verified</span>
                      <span className="text-muted-foreground ml-1.5">
                        — sets provenance to "Verified" and updates <code>lastVerifiedAt</code>
                      </span>
                    </Label>
                    {markVerified ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-600 ml-auto" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-amber-500 ml-auto" />
                    )}
                  </div>
                  {/* Live provenance preview */}
                  <div className="pt-1">
                    <p className="text-xs text-muted-foreground mb-1.5">Provenance after applying:</p>
                    <ProvenanceChip
                      sourceName={markVerified ? (draftData?.draft?.sourceName ?? "Official Source") : "AI Draft — Pending Verification"}
                      tier={markVerified ? "official" : "unverified"}
                      lastVerifiedAt={markVerified ? new Date().toISOString() : undefined}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        {draftData && (
          <div className="px-6 py-4 border-t bg-muted/20 flex items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-muted-foreground">
              Generated {new Date(draftData.generatedAt).toLocaleTimeString()} · {acceptedCount}/{totalFields} fields accepted
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleClose}>
                Discard
              </Button>
              <Button
                size="sm"
                className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={handleAcceptDraft}
                disabled={acceptedCount === 0 || acceptMutation.isPending}
              >
                {acceptMutation.isPending ? (
                  <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Applying…</>
                ) : (
                  <><CheckCircle2 className="h-3.5 w-3.5" /> Apply {acceptedCount} field{acceptedCount !== 1 ? "s" : ""}</>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
