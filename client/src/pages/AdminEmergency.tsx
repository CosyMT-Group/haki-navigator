import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { DimensionPathwaysPanel } from "@/components/DimensionPathwaysPanel";
import { HandoverPanel } from "@/components/HandoverPanel";
import {
  ShieldCheck, ArrowLeft, Loader2, AlertTriangle, Megaphone, UserSearch,
  ChevronDown, ChevronUp, CheckCircle2, XCircle, Clock3, MessageSquare, RotateCcw,
  FlaskConical, Send, Repeat, ArrowRightLeft,
} from "lucide-react";

type Tab = "incidents" | "escalations" | "alerts" | "matches" | "cases";

const INCIDENT_STATUS_STYLE: Record<string, string> = {
  reported: "bg-amber-100 text-amber-700 border-amber-200",
  acknowledged: "bg-blue-100 text-blue-700 border-blue-200",
  in_progress: "bg-blue-100 text-blue-700 border-blue-200",
  resolved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
  false_report: "bg-slate-100 text-slate-500 border-slate-200",
};

const DIMENSION_STATUS_STYLE: Record<string, string> = {
  open: "bg-amber-100 text-amber-700 border-amber-200",
  in_progress: "bg-blue-100 text-blue-700 border-blue-200",
  resolved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
};

const ESCALATION_STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700 border-amber-200",
  acknowledged: "bg-blue-100 text-blue-700 border-blue-200",
  actioned: "bg-emerald-100 text-emerald-700 border-emerald-200",
  declined: "bg-red-100 text-red-700 border-red-200",
  expired: "bg-slate-100 text-slate-500 border-slate-200",
};

const ALERT_STATUS_STYLE: Record<string, string> = {
  draft: "bg-amber-100 text-amber-700 border-amber-200",
  published: "bg-emerald-100 text-emerald-700 border-emerald-200",
  revoked: "bg-slate-100 text-slate-500 border-slate-200",
};

const INSTITUTIONAL_REPORT_STATUS_STYLE: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  offline_pending: "bg-amber-100 text-amber-700 border-amber-200",
  submitted: "bg-blue-100 text-blue-700 border-blue-200",
  acknowledged: "bg-blue-100 text-blue-700 border-blue-200",
  registered: "bg-emerald-100 text-emerald-700 border-emerald-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  transferred: "bg-purple-100 text-purple-700 border-purple-200",
  closed: "bg-slate-100 text-slate-500 border-slate-200",
};

const MATCH_STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700 border-amber-200",
  confirmed: "bg-emerald-100 text-emerald-700 border-emerald-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
};

const CASE_STATUS_STYLE: Record<string, string> = {
  open: "bg-amber-100 text-amber-700 border-amber-200",
  candidate_matched: "bg-purple-100 text-purple-700 border-purple-200",
  reunified: "bg-emerald-100 text-emerald-700 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
  merged: "bg-slate-100 text-slate-500 border-slate-200",
};

const COMMUNICATION_STATUS_STYLE: Record<string, string> = {
  created: "bg-muted text-muted-foreground border-border",
  queued: "bg-amber-100 text-amber-700 border-amber-200",
  sent: "bg-blue-100 text-blue-700 border-blue-200",
  delivered: "bg-emerald-100 text-emerald-700 border-emerald-200",
  acknowledged: "bg-emerald-100 text-emerald-700 border-emerald-200",
  failed: "bg-red-100 text-red-700 border-red-200",
  expired: "bg-slate-100 text-slate-500 border-slate-200",
};

function StatusBadge({ status, styles }: { status: string; styles: Record<string, string> }) {
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${styles[status] || "bg-muted text-muted-foreground border-border"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

// A load failure on any of this page's tab lists previously fell straight
// through to that tab's own "No X yet" empty state -- for live emergency
// / missing-persons data, an operator seeing a false all-clear on a failed
// fetch is a real operational risk, not just a UX nicety.
function TabLoadError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-red-200 bg-red-50 py-8 text-center px-4">
      <AlertTriangle className="h-5 w-5 text-red-600" />
      <div>
        <p className="text-sm font-medium text-foreground">Couldn't load {label} right now.</p>
        <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's nothing here.</p>
      </div>
      <Button size="sm" variant="outline" className="text-xs h-7 gap-1.5" onClick={onRetry}>
        <RotateCcw className="h-3 w-3" />
        Try again
      </Button>
    </div>
  );
}

// Trust Intelligence (getOrganizationTrustProfile, server/routers/
// emergency.ts): reads only real response_actions/communications history
// for this one organization. Deliberately terse here -- a dispatcher
// scanning candidates needs the band at a glance, not the full breakdown.
// "insufficient data" is a real, honest, expected answer today (0 rows in
// production), not a loading/error state -- shown plainly, not hidden.
const TRUST_BAND_STYLE: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-700 border-emerald-200",
  amber: "bg-amber-100 text-amber-700 border-amber-200",
  red: "bg-red-100 text-red-700 border-red-200",
  insufficient_data: "bg-slate-100 text-slate-500 border-slate-200",
};

function TrustBadge({ organizationId }: { organizationId: number }) {
  const { data, isLoading } = trpc.emergency.getOrganizationTrustProfile.useQuery({ organizationId });
  if (isLoading || !data) return null;
  const { reliability, dispatch, communicationDelivery } = data.dimensions;
  return (
    <span className="flex items-center gap-1 flex-wrap">
      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold ${TRUST_BAND_STYLE[reliability.band]}`} title={`Reliability (completion rate): ${reliability.completionRatePct ?? "insufficient data"}${reliability.completionRatePct != null ? "%" : ""}, ${reliability.sampleSize} responses`}>
        Reliability: {reliability.band === "insufficient_data" ? "insufficient data" : reliability.band}
      </span>
      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold ${TRUST_BAND_STYLE[dispatch.band]}`} title={`Dispatch rate: ${dispatch.dispatchRatePct ?? "insufficient data"}${dispatch.dispatchRatePct != null ? "%" : ""}, avg ${dispatch.avgDispatchLatencyMinutes ?? "?"} min`}>
        Dispatch: {dispatch.band === "insufficient_data" ? "insufficient data" : dispatch.band}
      </span>
      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold ${TRUST_BAND_STYLE[communicationDelivery.band]}`} title={`Comms delivery rate: ${communicationDelivery.deliveryRatePct ?? "insufficient data"}${communicationDelivery.deliveryRatePct != null ? "%" : ""}`}>
        Comms: {communicationDelivery.band === "insufficient_data" ? "insufficient data" : communicationDelivery.band}
      </span>
    </span>
  );
}

function AssignResponderPanel({ dimensionId }: { dimensionId: number }) {
  const utils = trpc.useUtils();
  const { data, isLoading, error } = trpc.emergency.rankRespondersForDimension.useQuery({ dimensionId });
  const assignMutation = trpc.emergency.assignResponse.useMutation({
    onSuccess: () => { toast.success("Responder assigned."); utils.emergency.rankRespondersForDimension.invalidate({ dimensionId }); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <div className="text-[11px] text-muted-foreground py-2 flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" /> Ranking candidates…</div>;
  if (error || !data) return <div className="text-[11px] text-destructive py-2">Couldn't rank responders for this dimension.</div>;
  if (data.candidates.length === 0) return <div className="text-[11px] text-muted-foreground py-2">No organization holds the capability this dimension needs.</div>;

  return (
    <div className="space-y-1.5 pt-1">
      {data.expanded && <p className="text-[10px] text-muted-foreground">Radius expanded — nothing capable had a known distance within the initial search.</p>}
      {data.candidates.map((c: any) => (
        <div key={c.organizationId} className={`flex items-center justify-between gap-2 rounded-md border p-2 text-[11px] ${c.excluded ? "border-border bg-muted/30 opacity-60" : "border-border bg-background"}`}>
          <div className="min-w-0">
            <p className="font-semibold text-foreground truncate">{c.canonicalName || `Org #${c.organizationId}`}</p>
            <p className="text-muted-foreground flex items-center gap-1.5 flex-wrap">
              <span>{c.capabilityKey}</span>
              <span>· {c.distanceKm != null ? `${c.distanceKm.toFixed(1)}km` : "distance unknown"}</span>
              <span>· capacity: {c.capacityStatus}</span>
              {c.jurisdictionEligible && <Badge variant="outline" className="text-[9px]">In jurisdiction</Badge>}
              {c.excluded && <span className="text-red-600">{c.exclusionReason}</span>}
            </p>
            <div className="mt-1"><TrustBadge organizationId={c.organizationId} /></div>
          </div>
          {c.alreadyAssigned ? (
            <Badge className="text-[9px] shrink-0 bg-emerald-100 text-emerald-700 border-emerald-200">Assigned</Badge>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="text-[10px] h-6 px-2 shrink-0"
              disabled={c.excluded || assignMutation.isPending}
              onClick={() => assignMutation.mutate({ dimensionId, organizationId: c.organizationId, capabilityKey: c.capabilityKey })}
            >
              Assign
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

const RESPONSE_STATUS_STYLE: Record<string, string> = {
  assigned: "bg-amber-100 text-amber-700 border-amber-200",
  dispatched: "bg-blue-100 text-blue-700 border-blue-200",
  on_scene: "bg-blue-100 text-blue-700 border-blue-200",
  completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-500 border-slate-200",
  declined: "bg-red-100 text-red-700 border-red-200",
};
const RESPONSE_TERMINAL = new Set(["completed", "cancelled", "declined"]);

function ResponseActionsPanel({ dimensionId }: { dimensionId: number }) {
  const utils = trpc.useUtils();
  const { data: actions, isLoading } = trpc.emergency.listResponseActionsForDimension.useQuery({ dimensionId });
  const updateMutation = trpc.emergency.updateResponseStatus.useMutation({
    onSuccess: () => { toast.success("Response status updated."); utils.emergency.listResponseActionsForDimension.invalidate({ dimensionId }); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return null;
  if (!actions || actions.length === 0) return null;

  return (
    <div className="space-y-1 pt-1">
      {actions.map((a: any) => (
        <div key={a.id} className="flex items-center justify-between gap-2 rounded-md border border-border bg-background p-2 text-[11px]">
          <span className="font-semibold text-foreground truncate">{a.canonicalName || `Org #${a.organizationId}`}</span>
          <span className="flex items-center gap-1.5">
            <StatusBadge status={a.status} styles={RESPONSE_STATUS_STYLE} />
            {!RESPONSE_TERMINAL.has(a.status) && (
              <select
                value=""
                onChange={(e) => { if (e.target.value) updateMutation.mutate({ responseActionId: a.id, status: e.target.value as any }); }}
                disabled={updateMutation.isPending}
                className="text-[10px] border rounded bg-background px-1 py-0.5"
              >
                <option value="">Update…</option>
                {a.status !== "dispatched" && a.status !== "on_scene" && <option value="dispatched">Dispatched</option>}
                {a.status !== "on_scene" && <option value="on_scene">On scene</option>}
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="declined">Declined</option>
              </select>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

function EscalateForm({ dimensionId, onDone }: { dimensionId: number; onDone: () => void }) {
  const [trigger, setTrigger] = useState("capability_insufficient");
  const [reason, setReason] = useState("");
  const [requiresAuthorization, setRequiresAuthorization] = useState(false);
  const escalateMutation = trpc.emergency.escalateDimension.useMutation({
    onSuccess: () => { toast.success("Escalation created — see the Escalations tab."); onDone(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
      <select value={trigger} onChange={(e) => setTrigger(e.target.value)} className="w-full text-[11px] p-2 rounded-md border bg-background">
        <option value="severity_increase">Severity increase</option>
        <option value="responder_unavailable">Responder unavailable</option>
        <option value="capability_insufficient">No capable responder found</option>
        <option value="response_timeout">Response timeout</option>
        <option value="jurisdiction_change">Jurisdiction change</option>
        <option value="manual">Other</option>
      </select>
      <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" rows={2} className="w-full text-[11px] p-2 rounded-md border bg-background resize-none" />
      <label className="flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer">
        <input type="checkbox" checked={requiresAuthorization} onChange={(e) => setRequiresAuthorization(e.target.checked)} className="rounded border-border" />
        Requires human authorization before it can be resolved
      </label>
      <Button
        size="sm"
        className="text-[10px] h-7 gap-1"
        disabled={escalateMutation.isPending}
        onClick={() => escalateMutation.mutate({ dimensionId, trigger: trigger as any, reason: reason.trim() || undefined, requiresAuthorization })}
      >
        <AlertTriangle className="h-3 w-3" /> Escalate
      </Button>
    </div>
  );
}

function DraftAlertForm({ incidentId, dimensionId, dimensionTypeId, onDone }: { incidentId: number; dimensionId: number; dimensionTypeId: number; onDone: () => void }) {
  const utils = trpc.useUtils();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [generalArea, setGeneralArea] = useState("");
  const draftMutation = trpc.emergency.draftPublicAlert.useMutation({
    onSuccess: () => { toast.success("Alert drafted — approve it from the Public Alerts tab to publish."); utils.emergency.adminListAlerts.invalidate(); onDone(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
      <Input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Alert title" className="w-full text-[11px] p-2 rounded-md border bg-background outline-none" />
      <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Alert message" rows={2} className="w-full text-[11px] p-2 rounded-md border bg-background outline-none resize-none" />
      <Input type="text" value={generalArea} onChange={(e) => setGeneralArea(e.target.value)} placeholder="General area (e.g. Kibera, Nairobi)" className="w-full text-[11px] p-2 rounded-md border bg-background outline-none" />
      <Button
        size="sm"
        className="text-[10px] h-7 gap-1"
        disabled={draftMutation.isPending || !title.trim() || !message.trim()}
        onClick={() => draftMutation.mutate({ incidentId, dimensionId, dimensionTypeId, title: title.trim(), message: message.trim(), generalArea: generalArea.trim() || undefined })}
      >
        <Megaphone className="h-3 w-3" /> Draft Alert
      </Button>
    </div>
  );
}

function DimensionRow({ incidentId, dimension, label }: { incidentId: number; dimension: any; label: string }) {
  const utils = trpc.useUtils();
  const [showResponders, setShowResponders] = useState(false);
  const [showAlertForm, setShowAlertForm] = useState(false);
  const [alertDrafted, setAlertDrafted] = useState(false);
  const [showEscalateForm, setShowEscalateForm] = useState(false);
  const [escalated, setEscalated] = useState(false);
  const [showInstitutionalReports, setShowInstitutionalReports] = useState(false);
  const updateStatusMutation = trpc.emergency.updateDimensionStatus.useMutation({
    onSuccess: () => { toast.success("Dimension status updated."); utils.emergency.getIncident.invalidate({ id: incidentId }); },
    onError: (e) => toast.error(e.message),
  });
  const isClosed = dimension.status === "resolved" || dimension.status === "closed";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[11px] flex-wrap">
        <span className="text-foreground">{label}</span>
        <span className="flex items-center gap-1.5 flex-wrap">
          {dimension.severity && <Badge variant="outline" className="text-[9px] uppercase">{dimension.severity}</Badge>}
          <StatusBadge status={dimension.status} styles={DIMENSION_STATUS_STYLE} />
          {!isClosed && (
            <select
              value=""
              onChange={(e) => { if (e.target.value) updateStatusMutation.mutate({ dimensionId: dimension.id, status: e.target.value as any }); }}
              disabled={updateStatusMutation.isPending}
              className="text-[10px] border rounded bg-background px-1 py-0.5"
            >
              <option value="">Set status…</option>
              {dimension.status !== "in_progress" && <option value="in_progress">In progress</option>}
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          )}
          <button onClick={() => setShowResponders((v) => !v)} className="text-[10px] font-semibold text-primary hover:underline">
            {showResponders ? "Hide responders" : "Find responders"}
          </button>
          {!alertDrafted && (
            <button onClick={() => setShowAlertForm((v) => !v)} className="text-[10px] font-semibold text-primary hover:underline">
              {showAlertForm ? "Cancel alert" : "Draft alert"}
            </button>
          )}
          {alertDrafted && <Badge variant="outline" className="text-[9px]">Alert drafted</Badge>}
          {!escalated && (
            <button onClick={() => setShowEscalateForm((v) => !v)} className="text-[10px] font-semibold text-primary hover:underline">
              {showEscalateForm ? "Cancel escalate" : "Escalate"}
            </button>
          )}
          {escalated && <Badge variant="outline" className="text-[9px]">Escalated</Badge>}
          <button onClick={() => setShowInstitutionalReports((v) => !v)} className="text-[10px] font-semibold text-primary hover:underline flex items-center gap-1">
            <FlaskConical className="h-3 w-3" /> {showInstitutionalReports ? "Hide institutional reports" : "Institutional reports"}
          </button>
        </span>
      </div>
      <ResponseActionsPanel dimensionId={dimension.id} />
      <DimensionPathwaysPanel dimensionId={dimension.id} canAdvance />
      <HandoverPanel dimensionId={dimension.id} canInitiate />
      {showResponders && <AssignResponderPanel dimensionId={dimension.id} />}
      {showEscalateForm && <EscalateForm dimensionId={dimension.id} onDone={() => { setEscalated(true); setShowEscalateForm(false); }} />}
      {showAlertForm && (
        <DraftAlertForm
          incidentId={incidentId}
          dimensionId={dimension.id}
          dimensionTypeId={dimension.dimensionTypeId}
          onDone={() => { setAlertDrafted(true); setShowAlertForm(false); }}
        />
      )}
      {showInstitutionalReports && <InstitutionalReportingPanel dimensionId={dimension.id} />}
    </div>
  );
}

// Institutional Reporting & Reference Layer (migration 0052), admin-console
// surface. Every reference rendered here is real, persisted, and carries
// explicit non-official metadata -- labeled "Simulated Police Reference"
// throughout, never phrased in a way that could be mistaken for an
// official NPS Occurrence Book number.
function InstitutionalReportingPanel({ dimensionId }: { dimensionId: number }) {
  const utils = trpc.useUtils();
  const { data: reports, isLoading } = trpc.emergency.listInstitutionalReportsForDimension.useQuery({ dimensionId });
  const [institutionType, setInstitutionType] = useState("police");
  const [transferTargetFor, setTransferTargetFor] = useState<number | null>(null);
  const [transferTarget, setTransferTarget] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const refresh = () => utils.emergency.listInstitutionalReportsForDimension.invalidate({ dimensionId });

  const createMutation = trpc.emergency.createInstitutionalReport.useMutation({
    onSuccess: () => { toast.success("Institutional report drafted."); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const submitMutation = trpc.emergency.submitInstitutionalReport.useMutation({
    onSuccess: () => { toast.success("Submitted to the simulator."); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const retryMutation = trpc.emergency.retryInstitutionalReport.useMutation({
    onSuccess: () => { toast.success("Reset for retry."); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const transferMutation = trpc.emergency.transferInstitutionalReport.useMutation({
    onSuccess: () => { toast.success("Transferred."); setTransferTargetFor(null); refresh(); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <div className="text-[11px] text-muted-foreground py-1">Loading institutional reports…</div>;

  return (
    <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/50 p-2.5 mt-1 space-y-2">
      <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wide flex items-center gap-1">
        <FlaskConical className="h-3 w-3" /> Institutional Reporting (Simulated)
      </p>
      {(reports || []).length === 0 && <p className="text-[11px] text-muted-foreground">No institutional reports on this dimension yet.</p>}
      {(reports || []).map((r: any) => (
        <div key={r.id} className="rounded-md border border-border bg-card p-2 space-y-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-semibold text-foreground capitalize">{r.institutionType.replace(/_/g, " ")}</span>
            <span className="flex items-center gap-1.5">
              <Badge variant="outline" className="text-[9px] uppercase">{r.eligibilityStatus.replace(/_/g, " ")}</Badge>
              <StatusBadge status={r.status} styles={INSTITUTIONAL_REPORT_STATUS_STYLE} />
            </span>
          </div>
          {r.targetInstitutionName && <p className="text-[10px] text-muted-foreground">Target: {r.targetInstitutionName} ({r.routingConfidence})</p>}
          {r.references?.map((ref: any) => (
            <p key={ref.id} className="text-[11px] font-mono text-amber-900">
              {ref.referenceValue}
              <span className="ml-1.5 font-sans text-[10px] text-amber-700">(simulated — not an official NPS OB number)</span>
            </p>
          ))}
          {r.status === "rejected" && r.rejectionReason && <p className="text-[10px] text-destructive">Rejected: {r.rejectionReason}</p>}
          <div className="flex gap-2 flex-wrap pt-0.5">
            {(r.status === "draft" || r.status === "offline_pending" || r.status === "transferred") && (
              <Button size="sm" variant="outline" className="h-6 text-[10px] gap-1" disabled={submitMutation.isPending}
                onClick={() => submitMutation.mutate({ institutionalReportId: r.id, idempotencyKey: `admin-${r.id}-${Date.now()}` })}>
                <Send className="h-3 w-3" /> Submit
              </Button>
            )}
            {r.status === "rejected" && (
              <Button size="sm" variant="outline" className="h-6 text-[10px] gap-1" disabled={retryMutation.isPending}
                onClick={() => retryMutation.mutate({ institutionalReportId: r.id })}>
                <Repeat className="h-3 w-3" /> Retry
              </Button>
            )}
            {transferTargetFor === r.id ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <input value={transferTarget} onChange={(e) => setTransferTarget(e.target.value)} placeholder="Correct station name"
                  className="text-[10px] border rounded bg-background px-1.5 py-0.5 w-40" />
                <input value={transferReason} onChange={(e) => setTransferReason(e.target.value)} placeholder="Reason"
                  className="text-[10px] border rounded bg-background px-1.5 py-0.5 w-32" />
                <Button size="sm" className="h-6 text-[10px]" disabled={!transferTarget.trim() || !transferReason.trim() || transferMutation.isPending}
                  onClick={() => transferMutation.mutate({ institutionalReportId: r.id, newTargetInstitutionName: transferTarget, transferReason })}>
                  Confirm
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="outline" className="h-6 text-[10px] gap-1" onClick={() => setTransferTargetFor(r.id)}>
                <ArrowRightLeft className="h-3 w-3" /> Transfer
              </Button>
            )}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-1.5 pt-1">
        <select value={institutionType} onChange={(e) => setInstitutionType(e.target.value)} className="text-[10px] border rounded bg-background px-1.5 py-0.5">
          <option value="police">Police (simulated)</option>
          <option value="hospital">Hospital</option>
          <option value="child_protection">Child protection</option>
          <option value="gbv_referral">GBV referral</option>
          <option value="fire_rescue">Fire / rescue</option>
          <option value="disaster_authority">Disaster authority</option>
          <option value="ambulance">Ambulance</option>
          <option value="county_government">County government</option>
        </select>
        <Button size="sm" variant="outline" className="h-6 text-[10px] gap-1" disabled={createMutation.isPending}
          onClick={() => createMutation.mutate({ dimensionId, institutionType: institutionType as any, requestedExplicitly: true })}>
          + Draft report
        </Button>
      </div>
    </div>
  );
}

function AddDimensionForm({ subjectId, dimensionTypes, onDone }: { subjectId: number; dimensionTypes: any[]; onDone: () => void }) {
  const [dimensionTypeKey, setDimensionTypeKey] = useState("");
  const [severity, setSeverity] = useState("");
  const [privacyClassification, setPrivacyClassification] = useState("standard");
  const addDimensionMutation = trpc.emergency.addDimension.useMutation({
    onSuccess: () => { toast.success("Dimension added."); onDone(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="rounded-md border border-border bg-background p-2 space-y-1.5">
      <select value={dimensionTypeKey} onChange={(e) => setDimensionTypeKey(e.target.value)} className="w-full text-[10px] p-1.5 rounded border bg-background">
        <option value="">Dimension type…</option>
        {dimensionTypes.map((dt: any) => <option key={dt.id} value={dt.key}>{dt.label}</option>)}
      </select>
      <div className="flex gap-1.5">
        <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="flex-1 text-[10px] p-1.5 rounded border bg-background">
          <option value="">Severity (unknown)</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="moderate">Moderate</option>
          <option value="low">Low</option>
        </select>
        <select value={privacyClassification} onChange={(e) => setPrivacyClassification(e.target.value)} className="flex-1 text-[10px] p-1.5 rounded border bg-background">
          <option value="standard">Standard privacy</option>
          <option value="sensitive">Sensitive</option>
          <option value="restricted">Restricted</option>
        </select>
      </div>
      <Button
        size="sm"
        className="text-[10px] h-6 gap-1"
        disabled={addDimensionMutation.isPending || !dimensionTypeKey}
        onClick={() => addDimensionMutation.mutate({ subjectId, dimensionTypeKey, severity: (severity || undefined) as any, privacyClassification: privacyClassification as any })}
      >
        Add
      </Button>
    </div>
  );
}

function AddSubjectForm({ incidentId, onDone }: { incidentId: number; onDone: () => void }) {
  const [subjectType, setSubjectType] = useState("individual");
  const [displayLabel, setDisplayLabel] = useState("");
  const [estimatedCount, setEstimatedCount] = useState("");
  const addSubjectMutation = trpc.emergency.addSubject.useMutation({
    onSuccess: () => { toast.success("Subject added."); onDone(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="rounded-lg border border-dashed border-border bg-background p-3 space-y-1.5">
      <div className="flex gap-1.5">
        <select value={subjectType} onChange={(e) => setSubjectType(e.target.value)} className="text-[11px] p-1.5 rounded border bg-background">
          <option value="individual">Individual</option>
          <option value="population">Population</option>
          <option value="infrastructure">Infrastructure</option>
        </select>
        <Input type="text" value={displayLabel} onChange={(e) => setDisplayLabel(e.target.value)} placeholder="Label (e.g. 'Unknown adult male')" className="flex-1 text-[11px] p-1.5 rounded border bg-background" />
      </div>
      {subjectType === "population" && (
        <Input type="number" min="1" value={estimatedCount} onChange={(e) => setEstimatedCount(e.target.value)} placeholder="Estimated count" className="w-full text-[11px] p-1.5 rounded border bg-background" />
      )}
      <Button
        size="sm"
        className="text-[10px] h-6 gap-1"
        disabled={addSubjectMutation.isPending}
        onClick={() => addSubjectMutation.mutate({
          incidentId, subjectType: subjectType as any, displayLabel: displayLabel.trim() || undefined,
          estimatedCount: estimatedCount ? Number(estimatedCount) : undefined,
        })}
      >
        Add Subject
      </Button>
    </div>
  );
}

// Real record-keeping, deliberately bounded: no real SMS/WhatsApp
// provider is wired anywhere in this system (server/routers/emergency.ts,
// migration 0047's own comments), so recordDeliveryUpdate's "sent" and
// "delivered" transitions -- which require a real providerReference --
// stay API-only here rather than inviting an admin to type a fabricated
// one. "Failed" is different: it only requires a real failureReason, which
// an admin genuinely has after a real manual attempt (a phone call with
// no answer, an SMS that bounced) -- so that transition, plus retry and
// fallback-channel logging, are real, honest actions to expose.
function CommunicationsPanel({ incidentId }: { incidentId: number }) {
  const utils = trpc.useUtils();
  const { data: comms, isLoading } = trpc.emergency.listCommunications.useQuery({ incidentId });
  const [logging, setLogging] = useState(false);
  const [channel, setChannel] = useState("sms");
  const [recipientType, setRecipientType] = useState("citizen");
  const [messageContent, setMessageContent] = useState("");
  const refresh = () => utils.emergency.listCommunications.invalidate({ incidentId });

  const queueMutation = trpc.emergency.queueCommunication.useMutation({
    onSuccess: () => { toast.success("Communication logged."); setLogging(false); setMessageContent(""); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const failMutation = trpc.emergency.recordDeliveryUpdate.useMutation({
    onSuccess: () => { toast.success("Recorded as failed."); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const retryMutation = trpc.emergency.retryCommunication.useMutation({
    onSuccess: () => { toast.success("Re-queued."); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const fallbackMutation = trpc.emergency.createFallbackCommunication.useMutation({
    onSuccess: () => { toast.success("Fallback communication logged."); refresh(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
      <p className="text-xs font-semibold text-foreground flex items-center gap-1.5"><MessageSquare className="h-3.5 w-3.5" /> Communications</p>
      {isLoading ? (
        <div className="text-[11px] text-muted-foreground flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" /> Loading…</div>
      ) : comms && comms.length > 0 ? (
        <div className="space-y-1.5">
          {comms.map((c: any) => (
            <div key={c.id} className="rounded-md border border-border bg-background p-2 text-[11px] space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold uppercase">{c.channel}</span>
                <span className="text-muted-foreground">→ {c.recipientType}</span>
                <StatusBadge status={c.status} styles={COMMUNICATION_STATUS_STYLE} />
                {c.retryCount > 0 && <span className="text-muted-foreground">retry {c.retryCount}/3</span>}
              </div>
              <p className="text-foreground">{c.messageContent}</p>
              {c.failureReason && <p className="text-red-600">Failed: {c.failureReason}</p>}
              {c.status === "queued" && (
                <Button
                  size="sm" variant="outline" className="text-[10px] h-6 gap-1 text-red-600"
                  disabled={failMutation.isPending}
                  onClick={() => {
                    const reason = window.prompt("What actually happened? (required, real outcome only)");
                    if (reason) failMutation.mutate({ communicationId: c.id, status: "failed", failureReason: reason });
                  }}
                >
                  Mark Failed
                </Button>
              )}
              {c.status === "failed" && (
                <div className="flex gap-1.5 flex-wrap">
                  {c.retryCount < 3 && (
                    <Button size="sm" variant="outline" className="text-[10px] h-6 gap-1" disabled={retryMutation.isPending} onClick={() => retryMutation.mutate({ communicationId: c.id })}>
                      <RotateCcw className="h-3 w-3" /> Retry
                    </Button>
                  )}
                  <Button
                    size="sm" variant="outline" className="text-[10px] h-6 gap-1"
                    disabled={fallbackMutation.isPending}
                    onClick={() => {
                      const newChannel = window.prompt("Fallback channel (sms, whatsapp, voice, push, email):", "voice");
                      if (!newChannel) return;
                      const newMessage = window.prompt("Fallback message:", c.messageContent);
                      if (!newMessage) return;
                      fallbackMutation.mutate({ originalCommunicationId: c.id, channel: newChannel as any, messageContent: newMessage });
                    }}
                  >
                    Log Fallback Attempt
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground">No communications logged yet.</p>
      )}
      {logging ? (
        <div className="rounded-md border border-border bg-background p-2 space-y-1.5">
          <div className="flex gap-1.5">
            <select value={channel} onChange={(e) => setChannel(e.target.value)} className="text-[10px] p-1.5 rounded border bg-background">
              <option value="sms">SMS</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="voice">Voice call</option>
              <option value="push">Push</option>
              <option value="email">Email</option>
            </select>
            <select value={recipientType} onChange={(e) => setRecipientType(e.target.value)} className="text-[10px] p-1.5 rounded border bg-background">
              <option value="citizen">Citizen</option>
              <option value="organization">Organization</option>
            </select>
          </div>
          <textarea value={messageContent} onChange={(e) => setMessageContent(e.target.value)} placeholder="Message content" rows={2} className="w-full text-[11px] p-2 rounded border bg-background resize-none" />
          <Button
            size="sm" className="text-[10px] h-6"
            disabled={queueMutation.isPending || !messageContent.trim()}
            onClick={() => queueMutation.mutate({ incidentId, channel: channel as any, recipientType: recipientType as any, messageContent: messageContent.trim() })}
          >
            Log
          </Button>
        </div>
      ) : (
        <button onClick={() => setLogging(true)} className="text-[10px] font-semibold text-primary hover:underline">+ Log a communication attempt</button>
      )}
    </div>
  );
}

function IncidentDetail({ incidentId }: { incidentId: number }) {
  const utils = trpc.useUtils();
  const { data, isLoading, error } = trpc.emergency.getIncident.useQuery({ id: incidentId });
  const { data: dimensionTypes } = trpc.emergency.listDimensionTypes.useQuery();
  const dimensionLabel = (id: number) => dimensionTypes?.find((d) => d.id === id)?.label || `Dimension #${id}`;
  const [addingDimensionFor, setAddingDimensionFor] = useState<number | null>(null);
  const [addingSubject, setAddingSubject] = useState(false);
  const refresh = () => utils.emergency.getIncident.invalidate({ id: incidentId });

  if (isLoading) return <div className="text-xs text-muted-foreground py-3 flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…</div>;
  if (error || !data) return <div className="text-xs text-destructive py-3">Couldn't load details.</div>;

  return (
    <div className="space-y-2 pt-2">
      {data.subjects.map((s: any) => (
        <div key={s.id} className="rounded-lg border border-border bg-muted/20 p-3 space-y-1.5">
          <p className="text-xs font-semibold text-foreground">
            {s.displayLabel || `${s.subjectType} subject`}
            {s.isMinor && <span className="ml-1.5 text-[10px] font-bold text-teal-700 bg-teal-100 px-1.5 py-0.5 rounded">MINOR</span>}
            {s.subjectType === "population" && s.estimatedCount != null && <span className="ml-1.5 text-[10px] text-muted-foreground">(~{s.estimatedCount})</span>}
          </p>
          {s.dimensions.map((d: any) => (
            <DimensionRow key={d.id} incidentId={incidentId} dimension={d} label={dimensionLabel(d.dimensionTypeId)} />
          ))}
          {addingDimensionFor === s.id ? (
            <AddDimensionForm subjectId={s.id} dimensionTypes={dimensionTypes || []} onDone={() => { setAddingDimensionFor(null); refresh(); }} />
          ) : (
            <button onClick={() => setAddingDimensionFor(s.id)} className="text-[10px] font-semibold text-primary hover:underline">+ Add dimension to this subject</button>
          )}
        </div>
      ))}
      {addingSubject ? (
        <AddSubjectForm incidentId={incidentId} onDone={() => { setAddingSubject(false); refresh(); }} />
      ) : (
        <button onClick={() => setAddingSubject(true)} className="text-[11px] font-semibold text-primary hover:underline">+ Add another subject (e.g. another injured person)</button>
      )}
      <CommunicationsPanel incidentId={incidentId} />
    </div>
  );
}

// Incident-level lifecycle control (updateIncidentStatus, this pass) --
// previously nothing anywhere could move an incident past "reported":
// dimension status and this incident's own status/acknowledgedAt/
// resolvedAt/closedAt were two entirely separate things, and only the
// dimension one had a UI control. This is information/process tracking
// only -- marking that a human here has acknowledged or progressed the
// report -- never a claim that a hospital admitted anyone or that
// dispatch happened automatically.
function IncidentStatusControl({ incident }: { incident: any }) {
  const utils = trpc.useUtils();
  const mutation = trpc.emergency.updateIncidentStatus.useMutation({
    onSuccess: () => { toast.success("Incident status updated."); utils.emergency.adminListIncidents.invalidate(); utils.emergency.getIncident.invalidate({ id: incident.id }); utils.emergency.getIncidentTimeline.invalidate({ incidentId: incident.id }); },
    onError: (e) => toast.error(e.message),
  });
  const isClosed = incident.status === "resolved" || incident.status === "closed" || incident.status === "false_report";
  if (isClosed) return null;
  return (
    <select
      value=""
      onChange={(e) => { if (e.target.value) mutation.mutate({ incidentId: incident.id, status: e.target.value as any }); }}
      disabled={mutation.isPending}
      onClick={(e) => e.stopPropagation()}
      className="text-[10px] border rounded bg-background px-1 py-0.5"
    >
      <option value="">Set status…</option>
      {incident.status !== "acknowledged" && <option value="acknowledged">Acknowledged</option>}
      <option value="in_progress">In progress</option>
      <option value="resolved">Resolved</option>
      <option value="closed">Closed</option>
      <option value="false_report">False report</option>
    </select>
  );
}

function IncidentsTab() {
  const { data: incidents, isLoading, isError, refetch } = trpc.emergency.adminListIncidents.useQuery();
  const { data: scenarios } = trpc.emergency.listScenarios.useQuery();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const scenarioLabel = (id: number) => scenarios?.find((s) => s.id === id)?.label || "Emergency report";

  if (isLoading) return <div className="text-sm text-muted-foreground py-6 text-center">Loading incidents…</div>;
  // A load failure here must never look like "no incidents" -- this is
  // live emergency data, and an operator seeing a false all-clear is a
  // real operational risk.
  if (isError) return <TabLoadError label="incidents" onRetry={refetch} />;
  if (!incidents || incidents.length === 0) return <div className="text-sm text-muted-foreground py-6 text-center">No incidents reported yet.</div>;

  return (
    <div className="space-y-2.5">
      {incidents.map((incident) => (
        <div key={incident.id} className="rounded-xl border border-border bg-card p-3.5">
          <button onClick={() => setExpandedId((v) => (v === incident.id ? null : incident.id))} className="w-full flex items-start justify-between gap-3 text-left cursor-pointer">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-foreground">{scenarioLabel(incident.scenarioId)}</span>
                <StatusBadge status={incident.status} styles={INCIDENT_STATUS_STYLE} />
                <IncidentStatusControl incident={incident} />
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5 flex-wrap">
                <span className="font-mono">#{incident.id}</span>
                <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> {new Date(incident.createdAt).toLocaleString()}</span>
                <span>{incident.reportedByUserId ? `Reporter #${incident.reportedByUserId}` : "Anonymous"}</span>
                {incident.locationDescription && <span>{incident.locationDescription}</span>}
              </p>
              {incident.description && <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{incident.description}</p>}
            </div>
            {expandedId === incident.id ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
          </button>
          {expandedId === incident.id && <IncidentDetail incidentId={incident.id} />}
        </div>
      ))}
    </div>
  );
}

function EscalationsTab() {
  const utils = trpc.useUtils();
  const { data: escalations, isLoading, isError, refetch } = trpc.emergency.adminListEscalations.useQuery();
  const authorizeMutation = trpc.emergency.authorizeEscalation.useMutation({
    onSuccess: () => { toast.success("Escalation authorized."); utils.emergency.adminListEscalations.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const resolveMutation = trpc.emergency.resolveEscalation.useMutation({
    onSuccess: () => { toast.success("Escalation updated."); utils.emergency.adminListEscalations.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const acknowledgeMutation = trpc.emergency.acknowledgeEscalation.useMutation({
    onSuccess: () => { toast.success("Escalation acknowledged."); utils.emergency.adminListEscalations.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <div className="text-sm text-muted-foreground py-6 text-center">Loading escalations…</div>;
  if (isError) return <TabLoadError label="escalations" onRetry={refetch} />;
  if (!escalations || escalations.length === 0) return <div className="text-sm text-muted-foreground py-6 text-center">No escalations yet.</div>;

  return (
    <div className="space-y-2.5">
      {escalations.map((e) => (
        <div key={e.id} className="rounded-xl border border-border bg-card p-3.5 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-foreground capitalize">{e.trigger.replace(/_/g, " ")}</span>
            <StatusBadge status={e.status} styles={ESCALATION_STATUS_STYLE} />
            {e.requiresAuthorization && !e.authorizedAt && <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">Needs Authorization</Badge>}
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
            <span className="font-mono">#{e.id}</span>
            <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> {new Date(e.createdAt).toLocaleString()}</span>
            {e.targetDescription && <span>Target: {e.targetDescription}</span>}
          </p>
          {e.reason && <p className="text-xs text-foreground">{e.reason}</p>}
          <div className="flex gap-2 flex-wrap">
            {e.status === "pending" && (
              <Button size="sm" variant="outline" className="text-xs h-7" disabled={acknowledgeMutation.isPending} onClick={() => acknowledgeMutation.mutate({ escalationId: e.id })}>
                Acknowledge
              </Button>
            )}
            {e.requiresAuthorization && !e.authorizedAt && (
              <Button size="sm" variant="outline" className="text-xs h-7" disabled={authorizeMutation.isPending} onClick={() => authorizeMutation.mutate({ escalationId: e.id })}>
                Authorize
              </Button>
            )}
            {e.status !== "actioned" && e.status !== "declined" && e.status !== "expired" && (
              <>
                <Button size="sm" variant="outline" className="text-xs h-7 gap-1" disabled={resolveMutation.isPending} onClick={() => resolveMutation.mutate({ escalationId: e.id, status: "actioned" })}>
                  <CheckCircle2 className="h-3 w-3" /> Mark Actioned
                </Button>
                <Button size="sm" variant="outline" className="text-xs h-7 gap-1 text-red-600" disabled={resolveMutation.isPending} onClick={() => resolveMutation.mutate({ escalationId: e.id, status: "declined" })}>
                  <XCircle className="h-3 w-3" /> Decline
                </Button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function AlertsTab() {
  const utils = trpc.useUtils();
  const { data: alerts, isLoading, isError, refetch } = trpc.emergency.adminListAlerts.useQuery();
  const [expiryDrafts, setExpiryDrafts] = useState<Record<number, string>>({});
  const approveMutation = trpc.emergency.approvePublicAlert.useMutation({
    onSuccess: () => { toast.success("Alert published."); utils.emergency.adminListAlerts.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const revokeMutation = trpc.emergency.revokePublicAlert.useMutation({
    onSuccess: () => { toast.success("Alert revoked."); utils.emergency.adminListAlerts.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <div className="text-sm text-muted-foreground py-6 text-center">Loading alerts…</div>;
  if (isError) return <TabLoadError label="alerts" onRetry={refetch} />;
  if (!alerts || alerts.length === 0) return <div className="text-sm text-muted-foreground py-6 text-center">No public alerts drafted yet.</div>;

  return (
    <div className="space-y-2.5">
      {alerts.map((a) => (
        <div key={a.id} className="rounded-xl border border-border bg-card p-3.5 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-foreground">{a.title}</span>
            <StatusBadge status={a.status} styles={ALERT_STATUS_STYLE} />
          </div>
          <p className="text-xs text-foreground">{a.message}</p>
          {a.generalArea && <p className="text-[11px] text-muted-foreground">Area: {a.generalArea}</p>}
          {a.status === "draft" && (
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="datetime-local"
                value={expiryDrafts[a.id] || ""}
                onChange={(ev) => setExpiryDrafts((prev) => ({ ...prev, [a.id]: ev.target.value }))}
                className="text-xs p-1.5 rounded border bg-background"
              />
              <Button
                size="sm"
                className="text-xs h-7 gap-1"
                disabled={approveMutation.isPending || !expiryDrafts[a.id]}
                onClick={() => approveMutation.mutate({ alertId: a.id, expiresAt: new Date(expiryDrafts[a.id]!) })}
              >
                <CheckCircle2 className="h-3 w-3" /> Approve & Publish
              </Button>
            </div>
          )}
          {a.status === "published" && (
            <Button size="sm" variant="outline" className="text-xs h-7 gap-1 text-red-600" disabled={revokeMutation.isPending} onClick={() => revokeMutation.mutate({ alertId: a.id, revocationReason: "Revoked from admin console" })}>
              <XCircle className="h-3 w-3" /> Revoke
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

function ReunificationPanel({ match, onDone }: { match: any; onDone: () => void }) {
  const { data: missingCase, isLoading } = trpc.emergency.getMissingPersonCase.useQuery({ id: match.missingPersonCaseId });
  const [guardianUserId, setGuardianUserId] = useState("");
  const [notes, setNotes] = useState("");
  const reunifyMutation = trpc.emergency.recordReunification.useMutation({
    onSuccess: () => { toast.success("Reunification recorded."); onDone(); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <div className="text-[11px] text-muted-foreground py-2 flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" /> Checking case…</div>;
  if (!missingCase) return <div className="text-[11px] text-destructive py-2">Couldn't load the missing-person case.</div>;

  const needsGuardian = missingCase.isMinor;

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
      {needsGuardian && (
        <div className="text-[11px] text-amber-700 flex items-start gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          This case is marked as a minor — guardian verification is required before reunification can be recorded.
        </div>
      )}
      {needsGuardian && (
        <Input
          type="number"
          value={guardianUserId}
          onChange={(e) => setGuardianUserId(e.target.value)}
          placeholder="Guardian's user ID (must be the real, verified guardian)"
          className="w-full text-[11px] p-2 rounded-md border bg-background outline-none"
        />
      )}
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Verification notes (e.g. how identity was confirmed)"
        rows={2}
        className="w-full text-[11px] p-2 rounded-md border bg-background outline-none resize-none"
      />
      <Button
        size="sm"
        className="text-[10px] h-7 gap-1"
        disabled={reunifyMutation.isPending || (needsGuardian && !guardianUserId)}
        onClick={() => reunifyMutation.mutate({
          missingPersonCaseId: match.missingPersonCaseId,
          foundPersonCaseId: match.foundPersonCaseId,
          candidateMatchId: match.id,
          guardianVerifiedByUserId: needsGuardian ? Number(guardianUserId) : undefined,
          notes: notes || undefined,
        })}
      >
        <CheckCircle2 className="h-3 w-3" /> Record Reunification
      </Button>
    </div>
  );
}

// Without this, proposeCandidateMatch (real, tested since migration
// 0048) had no reachable UI path at all -- an admin could review matches
// already in the database but had no way to create one, so the matching
// half of the missing/found workflow only ever worked via direct API call.
function UpdateIdentificationForm({ subjectId, onDone }: { subjectId: number; onDone: () => void }) {
  const [identificationStatus, setIdentificationStatus] = useState("");
  const [displayLabel, setDisplayLabel] = useState("");
  const updateMutation = trpc.emergency.updateSubject.useMutation({
    onSuccess: () => { toast.success("Subject updated."); onDone(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="rounded-md border border-border bg-background p-2 space-y-1.5">
      <select value={identificationStatus} onChange={(e) => setIdentificationStatus(e.target.value)} className="w-full text-[10px] p-1.5 rounded border bg-background">
        <option value="">Identification status…</option>
        <option value="unidentified">Unidentified</option>
        <option value="partial">Partially identified</option>
        <option value="identified">Identified</option>
      </select>
      <Input type="text" value={displayLabel} onChange={(e) => setDisplayLabel(e.target.value)} placeholder="Display label (e.g. real name once known)" className="w-full text-[10px] p-1.5 rounded border bg-background" />
      <Button
        size="sm" className="text-[10px] h-6"
        disabled={updateMutation.isPending || (!identificationStatus && !displayLabel.trim())}
        onClick={() => updateMutation.mutate({ subjectId, identificationStatus: (identificationStatus || undefined) as any, displayLabel: displayLabel.trim() || undefined })}
      >
        Save
      </Button>
    </div>
  );
}

function CaseCard({ kind, caseRow, allCases, onDone }: { kind: "missing" | "found"; caseRow: any; allCases: any[]; onDone: () => void }) {
  const [showIdentify, setShowIdentify] = useState(false);
  const [mergeTargetId, setMergeTargetId] = useState("");
  const mergeMissingMutation = trpc.emergency.mergeMissingPersonCase.useMutation({
    onSuccess: () => { toast.success("Cases merged."); onDone(); },
    onError: (e) => toast.error(e.message),
  });
  const mergeFoundMutation = trpc.emergency.mergeFoundPersonCase.useMutation({
    onSuccess: () => { toast.success("Cases merged."); onDone(); },
    onError: (e) => toast.error(e.message),
  });
  const mergeMutation = kind === "missing" ? mergeMissingMutation : mergeFoundMutation;
  const otherOpenCases = allCases.filter((c) => c.id !== caseRow.id && c.status === "open");

  return (
    <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-semibold text-sm text-foreground">{caseRow.fullName || caseRow.description || "Unnamed case"}</span>
        <StatusBadge status={caseRow.status} styles={CASE_STATUS_STYLE} />
        {caseRow.isMinor && <Badge className="text-[9px] bg-teal-100 text-teal-700 border-teal-200">MINOR</Badge>}
      </div>
      <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
        <span className="font-mono">#{caseRow.id}</span>
        <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> {new Date(caseRow.createdAt).toLocaleString()}</span>
        {caseRow.lastSeenDescription && <span>Last seen: {caseRow.lastSeenDescription}</span>}
        {caseRow.foundLocationDescription && <span>Found at: {caseRow.foundLocationDescription}</span>}
      </p>
      {caseRow.status === "open" && (
        <div className="flex gap-2 flex-wrap items-center">
          <button onClick={() => setShowIdentify((v) => !v)} className="text-[10px] font-semibold text-primary hover:underline">
            {showIdentify ? "Cancel" : "Update identification"}
          </button>
          {otherOpenCases.length > 0 && (
            <>
              <select value={mergeTargetId} onChange={(e) => setMergeTargetId(e.target.value)} className="text-[10px] border rounded bg-background px-1 py-0.5">
                <option value="">Merge into…</option>
                {otherOpenCases.map((c) => <option key={c.id} value={c.id}>#{c.id} — {c.fullName || c.description || "Unnamed"}</option>)}
              </select>
              {mergeTargetId && (
                <Button
                  size="sm" variant="outline" className="text-[10px] h-6"
                  disabled={mergeMutation.isPending}
                  onClick={() => mergeMutation.mutate({ caseId: caseRow.id, mergeIntoId: Number(mergeTargetId) })}
                >
                  Confirm Merge
                </Button>
              )}
            </>
          )}
        </div>
      )}
      {showIdentify && <UpdateIdentificationForm subjectId={caseRow.incidentSubjectId} onDone={() => setShowIdentify(false)} />}
    </div>
  );
}

function CasesTab() {
  const utils = trpc.useUtils();
  const { data: missingCases, isLoading: missingLoading, isError: missingError, refetch: refetchMissing } = trpc.emergency.adminListMissingPersonCases.useQuery();
  const { data: foundCases, isLoading: foundLoading, isError: foundError, refetch: refetchFound } = trpc.emergency.adminListFoundPersonCases.useQuery();
  const refresh = () => { utils.emergency.adminListMissingPersonCases.invalidate(); utils.emergency.adminListFoundPersonCases.invalidate(); };

  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Missing Person Cases</h2>
        {missingLoading ? (
          <div className="text-sm text-muted-foreground py-4 text-center">Loading…</div>
        ) : missingError ? (
          <TabLoadError label="missing-person cases" onRetry={refetchMissing} />
        ) : !missingCases || missingCases.length === 0 ? (
          <div className="text-sm text-muted-foreground py-4 text-center">No missing-person cases yet.</div>
        ) : (
          <div className="space-y-2.5">
            {missingCases.map((c: any) => <CaseCard key={c.id} kind="missing" caseRow={c} allCases={missingCases} onDone={refresh} />)}
          </div>
        )}
      </section>
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Found Person Cases</h2>
        {foundLoading ? (
          <div className="text-sm text-muted-foreground py-4 text-center">Loading…</div>
        ) : foundError ? (
          <TabLoadError label="found-person cases" onRetry={refetchFound} />
        ) : !foundCases || foundCases.length === 0 ? (
          <div className="text-sm text-muted-foreground py-4 text-center">No found-person cases yet.</div>
        ) : (
          <div className="space-y-2.5">
            {foundCases.map((c: any) => <CaseCard key={c.id} kind="found" caseRow={c} allCases={foundCases} onDone={refresh} />)}
          </div>
        )}
      </section>
    </div>
  );
}

function ProposeMatchForm({ onDone }: { onDone: () => void }) {
  const { data: missingCases } = trpc.emergency.adminListMissingPersonCases.useQuery();
  const { data: foundCases } = trpc.emergency.adminListFoundPersonCases.useQuery();
  const [missingPersonCaseId, setMissingPersonCaseId] = useState("");
  const [foundPersonCaseId, setFoundPersonCaseId] = useState("");
  const [matchNotes, setMatchNotes] = useState("");
  const proposeMutation = trpc.emergency.proposeCandidateMatch.useMutation({
    onSuccess: () => { toast.success("Match proposed."); onDone(); },
    onError: (e) => toast.error(e.message),
  });

  const openMissing = (missingCases || []).filter((c: any) => c.status === "open");
  const openFound = (foundCases || []).filter((c: any) => c.status === "open");

  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/20 p-3.5 space-y-2">
      <p className="text-xs font-semibold text-foreground">Propose a New Match</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select value={missingPersonCaseId} onChange={(e) => setMissingPersonCaseId(e.target.value)} className="text-[11px] p-2 rounded-md border bg-background">
          <option value="">Missing case…</option>
          {openMissing.map((c: any) => <option key={c.id} value={c.id}>#{c.id} — {c.fullName || "Unnamed"}</option>)}
        </select>
        <select value={foundPersonCaseId} onChange={(e) => setFoundPersonCaseId(e.target.value)} className="text-[11px] p-2 rounded-md border bg-background">
          <option value="">Found case…</option>
          {openFound.map((c: any) => <option key={c.id} value={c.id}>#{c.id} — {c.description ? c.description.slice(0, 40) : "No description"}</option>)}
        </select>
      </div>
      <textarea value={matchNotes} onChange={(e) => setMatchNotes(e.target.value)} placeholder="Why do these look like a match?" rows={2} className="w-full text-[11px] p-2 rounded-md border bg-background resize-none" />
      <Button
        size="sm"
        className="text-[10px] h-7 gap-1"
        disabled={proposeMutation.isPending || !missingPersonCaseId || !foundPersonCaseId}
        onClick={() => proposeMutation.mutate({ missingPersonCaseId: Number(missingPersonCaseId), foundPersonCaseId: Number(foundPersonCaseId), matchNotes: matchNotes.trim() || undefined })}
      >
        Propose Match
      </Button>
    </div>
  );
}

function MatchesTab() {
  const utils = trpc.useUtils();
  const { data: matches, isLoading, isError, refetch } = trpc.emergency.adminListCandidateMatches.useQuery();
  const [reunifying, setReunifying] = useState<number | null>(null);
  const [reunified, setReunified] = useState<Set<number>>(new Set());
  const reviewMutation = trpc.emergency.reviewCandidateMatch.useMutation({
    onSuccess: () => { toast.success("Match reviewed."); utils.emergency.adminListCandidateMatches.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-muted-foreground">
        Every match here was proposed by a human, never algorithmically. Confirming a match does not by itself reunite anyone — recording a reunification is a separate, more involved verification step.
      </p>
      <ProposeMatchForm onDone={() => utils.emergency.adminListCandidateMatches.invalidate()} />
      {isLoading ? (
        <div className="text-sm text-muted-foreground py-6 text-center">Loading candidate matches…</div>
      ) : isError ? (
        <TabLoadError label="candidate matches" onRetry={refetch} />
      ) : !matches || matches.length === 0 ? (
        <div className="text-sm text-muted-foreground py-6 text-center">No proposed matches yet.</div>
      ) : matches.map((m) => (
        <div key={m.id} className="rounded-xl border border-border bg-card p-3.5 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-foreground">Missing case #{m.missingPersonCaseId} ↔ Found case #{m.foundPersonCaseId}</span>
            <StatusBadge status={m.status} styles={MATCH_STATUS_STYLE} />
          </div>
          {m.matchNotes && <p className="text-xs text-foreground">{m.matchNotes}</p>}
          {m.status === "pending" && (
            <div className="flex gap-2">
              <Button size="sm" className="text-xs h-7 gap-1" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate({ matchId: m.id, status: "confirmed" })}>
                <CheckCircle2 className="h-3 w-3" /> Confirm
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-xs h-7 gap-1 text-red-600"
                disabled={reviewMutation.isPending}
                onClick={() => {
                  const reason = window.prompt("Rejection reason (required):");
                  if (reason) reviewMutation.mutate({ matchId: m.id, status: "rejected", rejectionReason: reason });
                }}
              >
                <XCircle className="h-3 w-3" /> Reject
              </Button>
            </div>
          )}
          {m.status === "confirmed" && !reunified.has(m.id) && (
            reunifying === m.id ? (
              <ReunificationPanel match={m} onDone={() => { setReunified((prev) => new Set(prev).add(m.id)); setReunifying(null); }} />
            ) : (
              <Button size="sm" variant="outline" className="text-xs h-7 gap-1" onClick={() => setReunifying(m.id)}>
                <CheckCircle2 className="h-3 w-3" /> Record Reunification
              </Button>
            )
          )}
          {reunified.has(m.id) && <Badge className="text-[10px] bg-emerald-100 text-emerald-700 border-emerald-200">Reunified</Badge>}
        </div>
      ))}
    </div>
  );
}

export default function AdminEmergency() {
  const { user, loading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>("incidents");

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-4">
        <ShieldCheck className="h-12 w-12 text-muted-foreground" />
        <h1 className="font-display text-2xl font-semibold">Admin Access Required</h1>
        <p className="text-muted-foreground max-w-sm">This console is restricted to administrators. Please sign in with an admin account.</p>
        <Button onClick={() => navigate("/")} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Haki Navigator
        </Button>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "incidents", label: "Incidents", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
    { id: "escalations", label: "Escalations", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
    { id: "alerts", label: "Public Alerts", icon: <Megaphone className="h-3.5 w-3.5" /> },
    { id: "matches", label: "Missing/Found Matches", icon: <UserSearch className="h-3.5 w-3.5" /> },
    { id: "cases", label: "Cases", icon: <UserSearch className="h-3.5 w-3.5" /> },
  ];

  return (
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" /> Emergency Oversight Console
          </h1>
          <p className="text-sm text-muted-foreground">Real, live data pulled directly from the Emergency Architecture — nothing simulated.</p>
        </div>

        <div className="flex gap-1 p-1 bg-muted rounded-xl overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 min-w-[120px] py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${tab === t.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {tab === "incidents" && <IncidentsTab />}
        {tab === "escalations" && <EscalationsTab />}
        {tab === "alerts" && <AlertsTab />}
        {tab === "matches" && <MatchesTab />}
        {tab === "cases" && <CasesTab />}
      </div>
  );
}
