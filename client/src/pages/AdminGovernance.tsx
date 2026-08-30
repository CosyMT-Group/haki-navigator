/**
 * Admin Governance Dashboard — Phase 22
 * Knowledge Governance & Data Operations Framework
 *
 * Tabs:
 *  1. Overview       — KPIs, lifecycle funnel, quality distribution
 *  2. Sources        — Source registry (Stage 2)
 *  3. Verification   — Verification queue, stale entities (Stage 5)
 *  4. Editorial      — Task queue by role (Stage 6)
 *  5. Quality        — Low-quality entities needing review (Stage 7)
 *  6. Change Flags   — Open change detection alerts (Stage 8)
 *  7. Import Jobs    — Import pipeline status (Stage 9)
 *  8. Knowledge Graph — Edge browser (Stage 10)
 *  9. Audit Trail    — Immutable action log (Stage 6)
 */

import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Shield, BookOpen, CheckCircle, AlertTriangle, AlertCircle,
  Clock, Upload, GitBranch, Activity, Plus, Eye, RefreshCw,
  FileText, Users, Star, TrendingUp, Database, Link
} from "lucide-react";
import { LIFECYCLE_LABELS, LIFECYCLE_COLORS } from "@shared/governance";
import type { KnowledgeLifecycleStatus } from "@shared/governance";

// Shared error state -- every tab below previously let a query failure fall
// straight through to its "queue is empty / nothing to review" message,
// which is a real operational risk for a governance tool (an operator
// seeing "no open flags" when the query actually failed has no idea real
// work is invisible).
function GovernanceErrorState({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div className="text-center py-12">
      <AlertCircle className="h-8 w-8 mx-auto mb-2 text-destructive" />
      <p className="font-medium text-foreground">Couldn't load {label}</p>
      <p className="text-sm text-muted-foreground mt-1">This is a connection problem, not a sign the queue is empty.</p>
      <Button size="sm" variant="outline" onClick={onRetry} className="gap-1.5 mt-3">
        <RefreshCw className="h-3.5 w-3.5" /> Retry
      </Button>
    </div>
  );
}

// ─── Colour helpers ───────────────────────────────────────────────────────────

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-100 text-red-800 border-red-200",
  warning:  "bg-amber-100 text-amber-800 border-amber-200",
  info:     "bg-blue-100 text-blue-800 border-blue-200",
};

const STATUS_COLORS: Record<string, string> = {
  published:   "bg-green-100 text-green-800",
  draft:       "bg-yellow-100 text-yellow-800",
  in_review:   "bg-blue-100 text-blue-800",
  approved:    "bg-indigo-100 text-indigo-800",
  deprecated:  "bg-red-100 text-red-800",
  archived:    "bg-gray-100 text-gray-800",
  verified:    "bg-green-100 text-green-800",
  unverified:  "bg-gray-100 text-gray-800",
  stale:       "bg-orange-100 text-orange-800",
  critical:    "bg-red-100 text-red-800",
  pending_review: "bg-yellow-100 text-yellow-800",
};

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab() {
  const { data: stats, isLoading, isError, refetch } = trpc.governance.getDashboardStats.useQuery();

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading governance stats...</div>;
  if (isError) return <GovernanceErrorState label="governance stats" onRetry={() => refetch()} />;

  const quality = stats?.quality as any;
  const flags = (stats?.flags as any[]) ?? [];
  const tasks = (stats?.tasks as any[]) ?? [];
  const sources = (stats?.sources as any[]) ?? [];

  const criticalFlags = flags.find((f: any) => f.severity === "critical")?.count ?? 0;
  const openTasks = tasks.find((t: any) => t.status === "pending")?.count ?? 0;
  const authoritativeSources = sources.find((s: any) => s.reliability === "authoritative")?.count ?? 0;

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Star className="h-4 w-4 text-yellow-500" />
              <span className="text-xs text-muted-foreground uppercase tracking-wide">Avg Quality Score</span>
            </div>
            <div className="text-3xl font-bold text-foreground">
              {quality ? Math.round(quality.avgScore ?? 0) : "—"}
              <span className="text-sm font-normal text-muted-foreground">/100</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <span className="text-xs text-muted-foreground uppercase tracking-wide">Critical Flags</span>
            </div>
            <div className={`text-3xl font-bold ${criticalFlags > 0 ? "text-red-600" : "text-green-600"}`}>
              {criticalFlags}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-blue-500" />
              <span className="text-xs text-muted-foreground uppercase tracking-wide">Open Tasks</span>
            </div>
            <div className="text-3xl font-bold text-foreground">{openTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <BookOpen className="h-4 w-4 text-indigo-500" />
              <span className="text-xs text-muted-foreground uppercase tracking-wide">Auth. Sources</span>
            </div>
            <div className="text-3xl font-bold text-foreground">{authoritativeSources}</div>
          </CardContent>
        </Card>
      </div>

      {/* Quality Threshold */}
      {quality && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Quality Gate Status</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Entities passing minimum threshold (60/100)</span>
              <span className="font-semibold text-green-700">
                {quality.passing ?? 0} / {quality.total ?? 0}
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-3">
              <div
                className="bg-green-500 h-3 rounded-full transition-all"
                style={{ width: `${quality.total > 0 ? (quality.passing / quality.total) * 100 : 0}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Verification Status */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Verification Status Distribution</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {((stats?.verification as any[]) ?? []).map((v: any) => (
              <div key={v.verificationStatus} className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[v.verificationStatus] ?? "bg-gray-100 text-gray-700"}`}>
                  {v.verificationStatus}
                </span>
                <span className="font-semibold text-sm">{v.count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Sources Tab ──────────────────────────────────────────────────────────────

function SourcesTab() {
  const [search, setSearch] = useState("");
  const [sourceType, setSourceType] = useState("all");
  const { data, isLoading, isError, refetch } = trpc.governance.listSources.useQuery({
    search: search || undefined,
    sourceType: sourceType === "all" ? undefined : sourceType,
    limit: 30,
  }, { placeholderData: keepPreviousData });
  const utils = trpc.useUtils();
  const createSource = trpc.governance.createSource.useMutation({
    onSuccess: () => {
      toast.success("Source added");
      utils.governance.listSources.invalidate();
    },
    onError: (err) => toast.error(err.message || "Failed to add source."),
  });

  const [form, setForm] = useState({ slug: "", title: "", sourceType: "government_website", issuingAuthority: "", url: "", reliability: "unverified" });

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-center">
        <Input placeholder="Search sources..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs" />
        <Select value={sourceType} onValueChange={setSourceType}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="act_of_parliament">Act of Parliament</SelectItem>
            <SelectItem value="official_gazette">Official Gazette</SelectItem>
            <SelectItem value="government_website">Government Website</SelectItem>
            <SelectItem value="regulation">Regulation</SelectItem>
            <SelectItem value="legal_notice">Legal Notice</SelectItem>
            <SelectItem value="official_form">Official Form</SelectItem>
            <SelectItem value="official_fee_schedule">Fee Schedule</SelectItem>
          </SelectContent>
        </Select>
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Source</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Register New Source</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Slug</Label><Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="kenya-constitution-2010" /></div>
              <div><Label>Title</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div><Label>Issuing Authority</Label><Input value={form.issuingAuthority} onChange={e => setForm(f => ({ ...f, issuingAuthority: e.target.value }))} /></div>
              <div><Label>URL</Label><Input value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} /></div>
              <div>
                <Label>Reliability</Label>
                <Select value={form.reliability} onValueChange={v => setForm(f => ({ ...f, reliability: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="authoritative">Authoritative</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                    <SelectItem value="secondary">Secondary</SelectItem>
                    <SelectItem value="unverified">Unverified</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={() => createSource.mutate(form as any)}>Save Source</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading sources...</div>
      ) : isError ? (
        <GovernanceErrorState label="sources" onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {((data?.sources as any[]) ?? []).map((s: any) => (
            <Card key={s.id} className="flex-row items-center justify-between p-3 gap-0 rounded-lg shadow-none">
              <div>
                <div className="font-medium text-sm">{s.title}</div>
                <div className="text-xs text-muted-foreground">{s.issuingAuthority} · {s.sourceType?.replace(/_/g, " ")}</div>
                {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">{s.url.slice(0, 60)}...</a>}
              </div>
              <div className="flex items-center gap-2">
                <Badge className={STATUS_COLORS[s.reliability] ?? ""}>{s.reliability}</Badge>
                <Badge variant="outline">{s.status}</Badge>
              </div>
            </Card>
          ))}
          {((data?.sources as any[]) ?? []).length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p>No sources registered yet. Add the first authoritative source.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Verification Tab ─────────────────────────────────────────────────────────

function VerificationTab() {
  const { data: stale, isLoading, isError, refetch } = trpc.governance.listStaleEntities.useQuery({ limit: 30 });
  const utils = trpc.useUtils();
  const upsertVerification = trpc.governance.upsertVerification.useMutation({
    onSuccess: () => {
      toast.success("Verification updated");
      utils.governance.listStaleEntities.invalidate();
    },
    onError: (err) => toast.error(err.message || "Failed to update verification."),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg text-sm text-amber-800 dark:text-amber-200">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>Entities below show their verification status. Any entity with status <strong>stale</strong>, <strong>critical</strong>, or <strong>unverified</strong> must be reviewed before citizens can see it as verified.</span>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading verification queue...</div>
      ) : isError ? (
        <GovernanceErrorState label="the verification queue" onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {((stale as any[]) ?? []).map((v: any) => (
            <Card key={v.id} className="flex-row items-center justify-between p-3 gap-0 rounded-lg shadow-none">
              <div>
                <div className="font-medium text-sm">{v.entityType} #{v.entityId} {v.entitySlug ? `(${v.entitySlug})` : ""}</div>
                <div className="text-xs text-muted-foreground">
                  Method: {v.verificationMethod?.replace(/_/g," ")} ·
                  Next review: {v.nextReviewDate ?? "Not set"} ·
                  Confidence: {v.confidenceLevel}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={STATUS_COLORS[v.verificationStatus] ?? ""}>{v.verificationStatus}</Badge>
                <Button size="sm" variant="outline" onClick={() =>
                  upsertVerification.mutate({
                    entityType: v.entityType,
                    entityId: v.entityId,
                    entitySlug: v.entitySlug,
                    verificationStatus: "in_review",
                    verificationMethod: "manual_review",
                    reviewFrequency: "quarterly",
                    confidenceLevel: "medium",
                  })
                }>
                  <RefreshCw className="h-3 w-3 mr-1" /> Mark In Review
                </Button>
              </div>
            </Card>
          ))}
          {((stale as any[]) ?? []).length === 0 && (
            <div className="text-center py-12 text-green-600">
              <CheckCircle className="h-8 w-8 mx-auto mb-2" />
              <p className="font-medium">All entities are up to date. No stale records.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Editorial Tasks Tab ──────────────────────────────────────────────────────

function EditorialTab() {
  const { data: tasks, isLoading, isError, refetch } = trpc.governance.listEditorialTasks.useQuery({ limit: 50 });
  const utils = trpc.useUtils();
  const completeTask = trpc.governance.completeEditorialTask.useMutation({
    onSuccess: () => {
      toast.success("Task completed");
      utils.governance.listEditorialTasks.invalidate();
    },
    onError: (err) => toast.error(err.message || "Failed to complete task."),
  });

  const PRIORITY_COLORS: Record<string, string> = {
    critical: "bg-red-100 text-red-800",
    high:     "bg-orange-100 text-orange-800",
    medium:   "bg-blue-100 text-blue-800",
    low:      "bg-gray-100 text-gray-700",
  };

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading editorial tasks...</div>
      ) : isError ? (
        <GovernanceErrorState label="editorial tasks" onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {((tasks as any[]) ?? []).map((t: any) => (
            <Card key={t.id} className="flex-row items-center justify-between p-3 gap-0 rounded-lg shadow-none">
              <div>
                <div className="font-medium text-sm">{t.taskType?.replace(/_/g," ")} — {t.entityType} #{t.entityId}</div>
                <div className="text-xs text-muted-foreground">
                  Assigned to: {t.assignedToName ?? "Unassigned"} ·
                  Due: {t.dueDate ?? "No deadline"} ·
                  Status: {t.status}
                </div>
                {t.notes && <div className="text-xs text-muted-foreground mt-1 italic">{t.notes}</div>}
              </div>
              <div className="flex items-center gap-2">
                <Badge className={PRIORITY_COLORS[t.priority] ?? ""}>{t.priority}</Badge>
                {t.status === "pending" || t.status === "in_progress" ? (
                  <Button size="sm" variant="outline" onClick={() => completeTask.mutate({ taskId: t.id })}>
                    <CheckCircle className="h-3 w-3 mr-1" /> Complete
                  </Button>
                ) : (
                  <Badge variant="outline" className="text-green-700">{t.status}</Badge>
                )}
              </div>
            </Card>
          ))}
          {((tasks as any[]) ?? []).length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p>No editorial tasks. The workflow queue is empty.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Quality Tab ──────────────────────────────────────────────────────────────

function QualityTab() {
  const { data: lowQuality, isLoading, isError, refetch } = trpc.governance.listLowQualityEntities.useQuery({ threshold: 60, limit: 30 });

  const DIMENSION_LABELS: Record<string, string> = {
    completenessScore: "Completeness",
    accuracyScore: "Accuracy",
    consistencyScore: "Consistency",
    freshnessScore: "Freshness",
    evidenceCoverageScore: "Evidence",
    verificationScore: "Verification",
    relationshipScore: "Relationships",
    languageQualityScore: "Language",
    accessibilityScore: "Accessibility",
    aiReadinessScore: "AI Readiness",
    offlineReadinessScore: "Offline",
  };

  return (
    <div className="space-y-4">
      <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-lg text-sm text-blue-800 dark:text-blue-200">
        <strong>Quality Gate:</strong> Entities scoring below 60/100 are shown here. They must be improved before publication.
      </div>
      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading quality data...</div>
      ) : isError ? (
        <GovernanceErrorState label="quality data" onRetry={() => refetch()} />
      ) : (
        <div className="space-y-3">
          {((lowQuality as any[]) ?? []).map((q: any) => (
            <Card key={q.id}>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="font-medium text-sm">{q.entityType} #{q.entityId}</span>
                    {q.entitySlug && <span className="text-xs text-muted-foreground ml-2">({q.entitySlug})</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`text-2xl font-bold ${q.overallScore >= 60 ? "text-green-600" : q.overallScore >= 40 ? "text-amber-600" : "text-red-600"}`}>
                      {q.overallScore}
                    </div>
                    <span className="text-xs text-muted-foreground">/100</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                  {Object.entries(DIMENSION_LABELS).map(([key, label]) => (
                    <div key={key} className="text-center">
                      <div className={`text-sm font-semibold ${(q[key] ?? 0) >= 60 ? "text-green-600" : "text-red-500"}`}>
                        {q[key] ?? 0}
                      </div>
                      <div className="text-xs text-muted-foreground">{label}</div>
                    </div>
                  ))}
                </div>
                {q.scoringNotes && <div className="text-xs text-muted-foreground mt-2 italic">{q.scoringNotes}</div>}
              </CardContent>
            </Card>
          ))}
          {((lowQuality as any[]) ?? []).length === 0 && (
            <div className="text-center py-12 text-green-600">
              <Star className="h-8 w-8 mx-auto mb-2" />
              <p className="font-medium">All entities meet the quality threshold.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Change Flags Tab ─────────────────────────────────────────────────────────

function ChangeFlagsTab() {
  const { data: flags, isLoading, isError, refetch } = trpc.governance.listChangeFlags.useQuery({ status: "open", limit: 30 });
  const utils = trpc.useUtils();
  const resolveFlag = trpc.governance.resolveChangeFlag.useMutation({
    onSuccess: () => {
      toast.success("Flag updated");
      utils.governance.listChangeFlags.invalidate();
    },
    onError: (err) => toast.error(err.message || "Failed to update flag."),
  });

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading change flags...</div>
      ) : isError ? (
        <GovernanceErrorState label="change flags" onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {((flags as any[]) ?? []).map((f: any) => (
            <div key={f.id} className={`flex items-start justify-between p-3 border rounded-lg ${SEVERITY_COLORS[f.severity] ?? ""}`}>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span className="font-medium text-sm">{f.flagType?.replace(/_/g," ")}</span>
                  <span className="text-xs opacity-70">— {f.entityType} #{f.entityId}</span>
                </div>
                <div className="text-sm">{f.description}</div>
                {f.sourceUrl && <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs underline opacity-70">Source URL</a>}
                <div className="text-xs opacity-60 mt-1">Detected: {new Date(f.detectedAt).toLocaleDateString()}</div>
              </div>
              <div className="flex gap-2 ml-4 shrink-0">
                <Button size="sm" variant="outline" onClick={() => resolveFlag.mutate({ flagId: f.id, status: "under_review" })}>
                  Review
                </Button>
                <Button size="sm" variant="outline" onClick={() => resolveFlag.mutate({ flagId: f.id, status: "resolved" })}>
                  Resolve
                </Button>
              </div>
            </div>
          ))}
          {((flags as any[]) ?? []).length === 0 && (
            <div className="text-center py-12 text-green-600">
              <Shield className="h-8 w-8 mx-auto mb-2" />
              <p className="font-medium">No open change flags. All published knowledge is current.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Import Jobs Tab ──────────────────────────────────────────────────────────

function ImportJobsTab() {
  const { data: jobs, isLoading, isError, refetch } = trpc.governance.listImportJobs.useQuery({ limit: 30 });
  const utils = trpc.useUtils();
  const createJob = trpc.governance.createImportJob.useMutation({
    onSuccess: () => {
      toast.success("Import job created");
      utils.governance.listImportJobs.invalidate();
    },
    onError: (err) => toast.error(err.message || "Failed to create import job."),
  });
  const [form, setForm] = useState({ jobName: "", entityType: "ckm_organisations", importFormat: "json" });

  const JOB_STATUS_COLORS: Record<string, string> = {
    completed: "bg-green-100 text-green-800",
    failed:    "bg-red-100 text-red-800",
    importing: "bg-blue-100 text-blue-800",
    pending:   "bg-gray-100 text-gray-700",
    validating: "bg-yellow-100 text-yellow-800",
    validated: "bg-indigo-100 text-indigo-800",
    cancelled: "bg-gray-100 text-gray-500",
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input placeholder="Job name" value={form.jobName} onChange={e => setForm(f => ({ ...f, jobName: e.target.value }))} className="max-w-xs" />
        <Select value={form.entityType} onValueChange={v => setForm(f => ({ ...f, entityType: v }))}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ckm_organisations">Organisations</SelectItem>
            <SelectItem value="ckm_workflows">Workflows</SelectItem>
            <SelectItem value="ckm_laws">Laws</SelectItem>
            <SelectItem value="ckm_locations">Locations</SelectItem>
            <SelectItem value="ckm_services">Services</SelectItem>
            <SelectItem value="ckm_knowledge_articles">Articles</SelectItem>
          </SelectContent>
        </Select>
        <Select value={form.importFormat} onValueChange={v => setForm(f => ({ ...f, importFormat: v }))}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="json">JSON</SelectItem>
            <SelectItem value="csv">CSV</SelectItem>
            <SelectItem value="excel">Excel</SelectItem>
            <SelectItem value="xml">XML</SelectItem>
            <SelectItem value="pdf">PDF</SelectItem>
            <SelectItem value="manual">Manual</SelectItem>
            <SelectItem value="api">API</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => createJob.mutate(form as any)}>
          <Upload className="h-4 w-4 mr-1" /> Create Job
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading import jobs...</div>
      ) : isError ? (
        <GovernanceErrorState label="import jobs" onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {((jobs as any[]) ?? []).map((j: any) => (
            <Card key={j.id} className="flex-row items-center justify-between p-3 gap-0 rounded-lg shadow-none">
              <div>
                <div className="font-medium text-sm">{j.jobName}</div>
                <div className="text-xs text-muted-foreground">
                  {j.entityType} · {j.importFormat} ·
                  {j.totalRecords > 0 ? ` ${j.importedRecords}/${j.totalRecords} records` : " No records yet"}
                </div>
                {j.startedAt && <div className="text-xs text-muted-foreground">Started: {new Date(j.startedAt).toLocaleString()}</div>}
              </div>
              <Badge className={JOB_STATUS_COLORS[j.status] ?? ""}>{j.status}</Badge>
            </Card>
          ))}
          {((jobs as any[]) ?? []).length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Database className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p>No import jobs yet. Create the first import job to begin data operations.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Knowledge Graph Tab ──────────────────────────────────────────────────────

function KnowledgeGraphTab() {
  const [entityType, setEntityType] = useState("ckm_workflows");
  const [entityId, setEntityId] = useState(1);
  const { data: edges, isLoading, isError, refetch } = trpc.governance.getEdges.useQuery({
    entityType, entityId, direction: "both"
  }, { placeholderData: keepPreviousData });
  const utils = trpc.useUtils();
  const addEdge = trpc.governance.addEdge.useMutation({
    onSuccess: () => {
      toast.success("Relationship added to knowledge graph");
      utils.governance.getEdges.invalidate();
    },
    onError: (err) => toast.error(err.message || "Failed to add relationship."),
  });

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-center">
        <Select value={entityType} onValueChange={setEntityType}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ckm_workflows">Workflow</SelectItem>
            <SelectItem value="ckm_organisations">Organisation</SelectItem>
            <SelectItem value="ckm_laws">Law</SelectItem>
            <SelectItem value="ckm_locations">Location</SelectItem>
            <SelectItem value="ckm_services">Service</SelectItem>
          </SelectContent>
        </Select>
        <Input type="number" value={entityId} onChange={e => setEntityId(Number(e.target.value))} className="w-24" placeholder="ID" />
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading knowledge graph edges...</div>
      ) : isError ? (
        <GovernanceErrorState label="knowledge graph edges" onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {((edges as any[]) ?? []).map((e: any) => (
            <Card key={e.id} className="flex-row items-center gap-3 p-3 rounded-lg shadow-none text-sm">
              <span className="font-medium text-blue-700">{e.fromEntityType}#{e.fromEntityId}</span>
              <span className="text-muted-foreground">—[{e.relationshipType?.replace(/_/g," ")}]→</span>
              <span className="font-medium text-green-700">{e.toEntityType}#{e.toEntityId}</span>
              <Badge variant="outline" className="ml-auto">weight: {e.weight}</Badge>
            </Card>
          ))}
          {((edges as any[]) ?? []).length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Link className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p>No relationships found for this entity. Add the first edge to the knowledge graph.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Audit Trail Tab ──────────────────────────────────────────────────────────

function AuditTrailTab() {
  const [entityType, setEntityType] = useState("ckm_workflows");
  const [entityId, setEntityId] = useState(1);
  const { data: trail, isLoading, isError, refetch } = trpc.governance.listAuditTrail.useQuery({
    entityType, entityId, limit: 50
  }, { placeholderData: keepPreviousData });

  const ACTION_COLORS: Record<string, string> = {
    published:       "text-green-700",
    verified:        "text-green-700",
    approved:        "text-indigo-700",
    created:         "text-blue-700",
    updated:         "text-blue-700",
    rejected:        "text-red-700",
    archived:        "text-gray-500",
    flagged:         "text-amber-700",
    evidence_added:  "text-purple-700",
    source_linked:   "text-purple-700",
    version_created: "text-blue-700",
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-center">
        <Select value={entityType} onValueChange={setEntityType}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ckm_workflows">Workflow</SelectItem>
            <SelectItem value="ckm_organisations">Organisation</SelectItem>
            <SelectItem value="ckm_laws">Law</SelectItem>
          </SelectContent>
        </Select>
        <Input type="number" value={entityId} onChange={e => setEntityId(Number(e.target.value))} className="w-24" placeholder="ID" />
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading audit trail...</div>
      ) : isError ? (
        <GovernanceErrorState label="the audit trail" onRetry={() => refetch()} />
      ) : (
        <div className="space-y-1">
          {((trail as any[]) ?? []).map((entry: any) => (
            <div key={entry.id} className="flex items-start gap-3 p-2 border-b border-border text-sm">
              <span className="text-xs text-muted-foreground w-32 shrink-0">{new Date(entry.createdAt).toLocaleString()}</span>
              <span className={`font-medium w-28 shrink-0 ${ACTION_COLORS[entry.action] ?? "text-gray-700"}`}>{entry.action}</span>
              <span className="text-muted-foreground">{entry.actorName ?? "System"} ({entry.actorRole ?? "—"})</span>
            </div>
          ))}
          {((trail as any[]) ?? []).length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p>No audit entries yet for this entity.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminGovernance() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <Shield className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Knowledge Governance</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Phase 22 — Knowledge Governance & Data Operations Framework.
            Every record entering Haki Navigator is authoritative, traceable, versioned, and verified.
          </p>
        </div>

        <Tabs defaultValue="overview">
          <TabsList className="flex flex-wrap h-auto gap-1 mb-6">
            <TabsTrigger value="overview"><TrendingUp className="h-3 w-3 mr-1" />Overview</TabsTrigger>
            <TabsTrigger value="sources"><BookOpen className="h-3 w-3 mr-1" />Sources</TabsTrigger>
            <TabsTrigger value="verification"><CheckCircle className="h-3 w-3 mr-1" />Verification</TabsTrigger>
            <TabsTrigger value="editorial"><Users className="h-3 w-3 mr-1" />Editorial</TabsTrigger>
            <TabsTrigger value="quality"><Star className="h-3 w-3 mr-1" />Quality</TabsTrigger>
            <TabsTrigger value="flags"><AlertTriangle className="h-3 w-3 mr-1" />Change Flags</TabsTrigger>
            <TabsTrigger value="imports"><Upload className="h-3 w-3 mr-1" />Import Jobs</TabsTrigger>
            <TabsTrigger value="graph"><GitBranch className="h-3 w-3 mr-1" />Knowledge Graph</TabsTrigger>
            <TabsTrigger value="audit"><Activity className="h-3 w-3 mr-1" />Audit Trail</TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><OverviewTab /></TabsContent>
          <TabsContent value="sources"><SourcesTab /></TabsContent>
          <TabsContent value="verification"><VerificationTab /></TabsContent>
          <TabsContent value="editorial"><EditorialTab /></TabsContent>
          <TabsContent value="quality"><QualityTab /></TabsContent>
          <TabsContent value="flags"><ChangeFlagsTab /></TabsContent>
          <TabsContent value="imports"><ImportJobsTab /></TabsContent>
          <TabsContent value="graph"><KnowledgeGraphTab /></TabsContent>
          <TabsContent value="audit"><AuditTrailTab /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
