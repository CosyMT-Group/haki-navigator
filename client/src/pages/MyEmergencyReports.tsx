import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { DimensionPathwaysPanel } from "@/components/DimensionPathwaysPanel";
import { HandoverPanel } from "@/components/HandoverPanel";
import {
  ArrowRight, ClipboardList, ChevronDown, ChevronUp, MapPin, Clock3,
  UserSearch, ShieldAlert, Loader2, FlaskConical, Send, AlertTriangle,
} from "lucide-react";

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

// Institutional Reporting & Reference Layer (migration 0052). Every
// reference shown here is server-issued, persisted, and carries explicit
// non-official metadata — this block must never be visually or textually
// close enough to imply an official NPS Occurrence Book number.
function DimensionInstitutionalReports({ dimensionId, scenarioKey }: { dimensionId: number; scenarioKey?: string }) {
  const utils = trpc.useUtils();
  const { data: reports, isLoading } = trpc.emergency.listInstitutionalReportsForDimension.useQuery({ dimensionId });
  const { data: guidance } = trpc.emergency.getPoliceReportGuidance.useQuery({ scenarioKey: scenarioKey || "" }, { enabled: !!scenarioKey });
  const createReport = trpc.emergency.createInstitutionalReport.useMutation();
  const submitReport = trpc.emergency.submitInstitutionalReport.useMutation();
  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  if (isLoading) return null;

  const hasPoliceReport = (reports || []).some((r) => r.institutionType === "police");

  async function handleRequestPoliceReport() {
    setRequesting(true);
    setRequestError(null);
    try {
      const report = await createReport.mutateAsync({ dimensionId, institutionType: "police", requestedExplicitly: true });
      await submitReport.mutateAsync({ institutionalReportId: report.id, idempotencyKey: `citizen-${dimensionId}-${Date.now()}` });
      await utils.emergency.listInstitutionalReportsForDimension.invalidate({ dimensionId });
    } catch (err: any) {
      setRequestError(err?.message || "Could not submit the police report. Please try again.");
    } finally {
      setRequesting(false);
    }
  }

  return (
    <div className="mt-2 space-y-1.5">
      {(reports || []).map((r) => (
        <div key={r.id} className="rounded-md border border-dashed border-amber-300 bg-amber-50 p-2 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wide flex items-center gap-1">
              <FlaskConical className="h-3 w-3" /> Simulated Police Reference
            </span>
            <StatusBadge status={r.status} styles={INSTITUTIONAL_REPORT_STATUS_STYLE} />
          </div>
          {r.references.length > 0 ? (
            r.references.map((ref) => (
              <p key={ref.id} className="text-[11px] font-mono text-amber-900">
                {ref.referenceValue}
                <span className="ml-1.5 font-sans text-[10px] text-amber-700">
                  (not an official NPS number — issued by HAKI's police-reporting simulator)
                </span>
              </p>
            ))
          ) : (
            <p className="text-[11px] text-amber-700">
              {r.status === "rejected" ? `Rejected: ${r.rejectionReason || "unknown reason"}` : "Awaiting registration…"}
            </p>
          )}
          {r.targetInstitutionName && (
            <p className="text-[10px] text-amber-700">Routed to: {r.targetInstitutionName}</p>
          )}
        </div>
      ))}

      {!hasPoliceReport && guidance?.recommendation === "recommended" && (
        <div className="rounded-md border border-border bg-muted/30 p-2 space-y-1.5">
          <p className="text-[11px] text-muted-foreground">
            This kind of report is normally worth a police reference. HAKI does not do this automatically — you decide.
          </p>
          <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1.5" disabled={requesting} onClick={handleRequestPoliceReport}>
            {requesting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
            Request a simulated police report
          </Button>
          {requestError && <p className="text-[10px] text-destructive">{requestError}</p>}
        </div>
      )}
    </div>
  );
}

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

const CASE_STATUS_STYLE: Record<string, string> = {
  open: "bg-amber-100 text-amber-700 border-amber-200",
  candidate_matched: "bg-purple-100 text-purple-700 border-purple-200",
  reunified: "bg-emerald-100 text-emerald-700 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
  merged: "bg-slate-100 text-slate-500 border-slate-200",
};

function StatusBadge({ status, styles }: { status: string; styles: Record<string, string> }) {
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide ${styles[status] || "bg-muted text-muted-foreground border-border"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

function IncidentDetail({ incidentId }: { incidentId: number }) {
  const { data, isLoading, error } = trpc.emergency.getIncident.useQuery({ id: incidentId });
  const { data: dimensionTypes } = trpc.emergency.listDimensionTypes.useQuery();
  const { data: scenarios } = trpc.emergency.listScenarios.useQuery();
  const dimensionLabel = (id: number) => dimensionTypes?.find((d) => d.id === id)?.label || `Dimension #${id}`;
  const scenarioKey = scenarios?.find((sc) => sc.id === (data as any)?.scenarioId)?.key;

  if (isLoading) return <div className="text-xs text-muted-foreground py-3 flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading details…</div>;
  if (error) return <div className="text-xs text-destructive py-3">Couldn't load details for this report.</div>;
  if (!data) return null;

  return (
    <div className="space-y-3 pt-2">
      {data.subjects.length === 0 ? (
        <p className="text-xs text-muted-foreground">No subjects recorded yet on this report.</p>
      ) : (
        data.subjects.map((s) => (
          <div key={s.id} className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
            <p className="text-xs font-semibold text-foreground">
              {s.displayLabel || `${s.subjectType.charAt(0).toUpperCase() + s.subjectType.slice(1)} subject`}
              {s.isMinor && <span className="ml-1.5 text-[10px] font-bold text-teal-700 bg-teal-100 px-1.5 py-0.5 rounded">MINOR</span>}
            </p>
            {s.dimensions.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">No response dimensions visible.</p>
            ) : (
              <div className="space-y-2.5">
                {s.dimensions.map((d: any) => (
                  <div key={d.id}>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-foreground">{dimensionLabel(d.dimensionTypeId)}</span>
                      <span className="flex items-center gap-1.5">
                        {d.severity && <Badge variant="outline" className="text-[9px] uppercase">{d.severity}</Badge>}
                        <StatusBadge status={d.status} styles={DIMENSION_STATUS_STYLE} />
                      </span>
                    </div>
                    <DimensionInstitutionalReports dimensionId={d.id} scenarioKey={scenarioKey} />
                    <DimensionPathwaysPanel dimensionId={d.id} />
                    <HandoverPanel dimensionId={d.id} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

function IncidentCard({ incident, scenarioLabel }: { incident: any; scenarioLabel: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-card p-3.5">
      <button onClick={() => setExpanded((v) => !v)} className="w-full flex items-start justify-between gap-3 text-left cursor-pointer">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-foreground">{scenarioLabel}</span>
            <StatusBadge status={incident.status} styles={INCIDENT_STATUS_STYLE} />
          </div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5 flex-wrap">
            <span className="font-mono">#{incident.id}</span>
            <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> {new Date(incident.createdAt).toLocaleString()}</span>
            {incident.locationDescription && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {incident.locationDescription}</span>}
          </p>
          {incident.description && <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{incident.description}</p>}
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {expanded && <IncidentDetail incidentId={incident.id} />}
    </div>
  );
}

export default function MyEmergencyReports() {
  const { isAuthenticated, loading } = useAuth();
  const incidentsQuery = trpc.emergency.listMyIncidents.useQuery(undefined, { enabled: isAuthenticated });
  const casesQuery = trpc.emergency.listMyMissingPersonCases.useQuery(undefined, { enabled: isAuthenticated });
  const { data: incidents, isLoading: incidentsLoading, isError: incidentsError } = incidentsQuery;
  const { data: missingPersonCases, isLoading: casesLoading, isError: casesError } = casesQuery;
  const { data: scenarios } = trpc.emergency.listScenarios.useQuery();

  const scenarioLabel = useMemo(() => {
    const map = new Map<number, string>();
    scenarios?.forEach((s) => map.set(s.id, s.label));
    return (id: number) => map.get(id) || "Emergency report";
  }, [scenarios]);

  if (loading) {
    return (

        <main className="max-w-3xl mx-auto px-4 py-10 space-y-5" aria-busy="true">
          <div className="skeleton h-10 w-64" />
          <div className="skeleton h-40" />
        </main>

    );
  }

  if (!isAuthenticated) {
    return (

        <main className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><ClipboardList className="h-8 w-8" /></div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-foreground">My Emergency Reports</h1>
            <p className="text-muted-foreground">Sign in to track incidents and missing-person cases you've reported to HAKI.</p>
          </div>
          <Button className="gap-2" onClick={() => { window.location.href = getLoginUrl("/emergency/reports"); }}>
            Sign in to continue <ArrowRight className="h-4 w-4" />
          </Button>
        </main>

    );
  }

  const isLoadingData = incidentsLoading || casesLoading;

  return (

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/emergency" className="p-2 rounded-xl hover:bg-muted transition-colors cursor-pointer" aria-label="Back to Emergency Services">
            <ArrowRight className="h-5 w-5 rotate-180" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <ClipboardList className="h-6 w-6 text-primary" /> My Emergency Reports
            </h1>
            <p className="text-sm text-muted-foreground">Real status for what you've reported to HAKI — pulled live, never simulated.</p>
          </div>
        </div>

        {isLoadingData ? (
          <div className="space-y-3">
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
          </div>
        ) : (
          <>
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="h-3.5 w-3.5" /> Incident Reports
              </h2>
              {incidentsError ? (
                <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-center space-y-2">
                  <p className="flex items-center justify-center gap-1.5 text-xs font-medium text-destructive"><AlertTriangle className="h-3.5 w-3.5" /> Couldn't load your incident reports.</p>
                  <p className="text-[11px] text-muted-foreground">This is a connection problem -- it does not mean your reports were lost.</p>
                  <Button variant="outline" size="sm" onClick={() => incidentsQuery.refetch()}>Try again</Button>
                </div>
              ) : !incidents || incidents.length === 0 ? (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground">
                  You haven't reported any incidents yet. Reports you file from the Emergency page will appear here.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {incidents.map((incident) => (
                    <IncidentCard key={incident.id} incident={incident} scenarioLabel={scenarioLabel(incident.scenarioId)} />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <UserSearch className="h-3.5 w-3.5" /> Missing Person Cases
              </h2>
              {casesError ? (
                <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-center space-y-2">
                  <p className="flex items-center justify-center gap-1.5 text-xs font-medium text-destructive"><AlertTriangle className="h-3.5 w-3.5" /> Couldn't load your missing-person cases.</p>
                  <p className="text-[11px] text-muted-foreground">This is a connection problem -- it does not mean your cases were lost.</p>
                  <Button variant="outline" size="sm" onClick={() => casesQuery.refetch()}>Try again</Button>
                </div>
              ) : !missingPersonCases || missingPersonCases.length === 0 ? (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground">
                  You haven't filed any missing-person cases yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {missingPersonCases.map((c) => (
                    <div key={c.id} className="rounded-xl border border-border bg-card p-3.5 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-foreground">{c.fullName || "Unnamed case"}</span>
                        {c.isMinor && <span className="text-[10px] font-bold text-teal-700 bg-teal-100 px-1.5 py-0.5 rounded">MINOR</span>}
                        <StatusBadge status={c.status} styles={CASE_STATUS_STYLE} />
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono">#{c.id}</span>
                        <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> {c.createdAt ? new Date(c.createdAt).toLocaleString() : "—"}</span>
                        {c.lastSeenDescription && <span>Last seen: {c.lastSeenDescription}</span>}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

  );
}
