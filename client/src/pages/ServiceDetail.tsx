/**
 * ServiceDetail — the real A-Z government service journey page.
 *
 * Fixes the core Government Services problem: clicking a service used to
 * lead straight into open-ended chat, or (for humanIntent's "service"
 * target type) to a link that had no page behind it at all. This page
 * shows everything a citizen needs before, during, and after using a real
 * government service, sourced entirely from ckm.getService (never
 * hardcoded per-service copy).
 *
 * Compact by design: a single dense "at a glance" line (fee / timeline /
 * online-or-office / location) up top, then a row of panel pills --
 * Requirements | Steps | Office | Directions | Track -- that only appear
 * when this service actually has that kind of data, each opening exactly
 * one compact panel inline rather than dumping every section on screen at
 * once. Do/Don't, warnings, rights, FAQs and sources stay as their own
 * secondary, collapsed-by-default detail (WorkflowSecondaryDetails)
 * beneath the panels -- real and useful, but not what a first glance needs.
 */
import { useParams, useLocation, Link } from "wouter";
import { useState, useEffect } from "react";
import {
  AlertTriangle, RefreshCw, Banknote, Building2, MapPin, CheckCircle2, ScrollText,
  ArrowRight, Globe, Clock, ListChecks, Navigation, ChevronDown,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { CKMBreadcrumb } from "@/components/CKMBreadcrumb";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { ReadinessChecklist } from "@/components/ReadinessChecklist";
import {
  StepList, WorkflowProgressSummary, WorkflowSecondaryDetails, getAllRequiredDocuments,
} from "@/components/WorkflowRenderer";
import { StickyActionBar } from "@/components/StickyActionBar";
import { LocationCard } from "@/components/OrganisationProfile";
import { DirectionsPanel } from "@/components/DirectionsPanel";
import { ServiceAskHakiDialog } from "@/components/ServiceAskHakiDialog";
import { ReportServiceIssueDialog } from "@/components/ReportServiceIssueDialog";
import { cn } from "@/lib/utils";

type PanelKey = "requirements" | "steps" | "office" | "directions" | "track";

export default function ServiceDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();

  const { data: service, isLoading, error, refetch } = trpc.ckm.getService.useQuery(
    { slug: slug! },
    { enabled: !!slug }
  );

  // Step-completion tracking, local to this device -- mirrors the pattern
  // already proven in OrchestratorPage.tsx. No DB schema change: this is a
  // lightweight "did I do this" checklist, not authoritative journey state.
  const storageKey = `haki_service_progress_${slug}`;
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
  const workflowSteps: { id: string | number }[] = (service as any)?.workflow?.steps ?? [];
  const currentStepId = workflowSteps.find((s) => !completedStepIds.map(String).includes(String(s.id)))?.id;
  const handleMarkStepComplete = (stepId: string | number) =>
    setCompletedStepIds((prev) => (prev.map(String).includes(String(stepId)) ? prev : [...prev, stepId]));

  // Single-open panel launcher -- only one of Requirements/Steps/Office/
  // Directions/Track is expanded at a time, so the page never shows every
  // section simultaneously.
  const [openPanel, setOpenPanel] = useState<PanelKey | null>(null);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-6 w-32 rounded" />
        <Skeleton className="h-8 w-2/3 rounded" />
        <Skeleton className="h-4 w-full rounded" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
        <p className="text-foreground font-medium">Couldn't load this service</p>
        <p className="text-sm text-muted-foreground">This is a connection problem, not a sign it doesn't exist.</p>
        <Button variant="outline" onClick={() => refetch()} className="gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Try again
        </Button>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <EmptyStateCard
          icon={AlertTriangle}
          title="Service Not Found"
          description="This service may not exist yet or may not have been loaded into the knowledge base."
          action={{ label: "Back to Government Services", onClick: () => navigate("/government-services") }}
        />
      </div>
    );
  }

  const svc = service as any;
  const workflow = svc.workflow;
  const organisation = svc.organisation;
  const locations = svc.locations ?? [];
  const fees: Array<{ label: string; amountKes?: number; amountDescription?: string; paymentMethods?: string[] }> = workflow?.officialFeesJson ?? [];
  const hasBaseFee = Number(svc.baseFeeAmount) > 0;
  const allRequiredDocuments = workflow ? getAllRequiredDocuments(workflow.steps) : [];
  const primaryLocationLabel = locations[0]
    ? [locations[0].addressCity, locations[0].addressCounty].filter(Boolean).join(", ")
    : null;

  const panels: { key: PanelKey; label: string; icon: typeof ListChecks }[] = [
    ...(allRequiredDocuments.length > 0 ? [{ key: "requirements" as const, label: "Requirements", icon: ListChecks }] : []),
    ...(workflow?.steps?.length > 0 ? [{ key: "steps" as const, label: "Steps", icon: ScrollText }] : []),
    ...(locations.length > 0 ? [{ key: "office" as const, label: "Office", icon: Building2 }] : []),
    ...(locations.length > 0 ? [{ key: "directions" as const, label: "Directions", icon: Navigation }] : []),
    ...(workflow?.steps?.length > 0 ? [{ key: "track" as const, label: "Track", icon: CheckCircle2 }] : []),
  ];

  return (
    <>
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
      <ContextualBackButton fallbackHref="/government-services" label="Back" />

      <CKMBreadcrumb items={[
        { label: "Government Services", href: "/government-services" },
        ...(organisation ? [{ label: organisation.name, href: `/knowledge/organisations/${organisation.slug}?tab=services` }] : []),
        { label: svc.name },
      ]} />

      {/* Hero */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {organisation && <Badge variant="outline" className="text-xs gap-1"><Building2 className="w-3 h-3" />{organisation.acronym ?? organisation.name}</Badge>}
          {svc.verificationStatus === "verified" && <Badge variant="outline" className="text-xs text-green-600 border-green-200">Verified</Badge>}
          {svc.isFullyDigital && <Badge variant="outline" className="text-xs text-blue-600 border-blue-200 gap-1"><Globe className="w-3 h-3" />Fully online</Badge>}
        </div>
        <h1 className="text-xl font-bold text-foreground leading-snug">{svc.name}</h1>
        {workflow?.situation && <p className="text-sm text-muted-foreground">{workflow.situation}</p>}
      </div>

      {/* At a glance: outcome + fee + timeline + online channel, one dense
          panel instead of three separate cards each with their own border,
          header row and padding. */}
      {(workflow?.expectedOutputs?.length > 0 || fees.length > 0 || hasBaseFee || svc.estProcessingDays != null) && (
        <div className="rounded-xl border border-border overflow-hidden text-sm">
          {workflow?.expectedOutputs?.length > 0 && (
            <div className="bg-green-50 px-3 py-2 border-b border-green-100">
              <p className="text-[11px] font-semibold text-green-700 uppercase tracking-wide mb-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> What you'll come away with
              </p>
              <ul className="space-y-0.5">
                {workflow.expectedOutputs.map((o: string, i: number) => <li key={i} className="text-green-900 text-sm">✓ {o}</li>)}
              </ul>
            </div>
          )}
          {(fees.length > 0 || hasBaseFee || svc.estProcessingDays != null) && (
            <div className="px-3 py-2 space-y-2 bg-card">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {hasBaseFee && (
                  <span className="font-semibold text-foreground flex items-center gap-1"><Banknote className="w-3.5 h-3.5 text-muted-foreground" />KES {Number(svc.baseFeeAmount).toLocaleString()}</span>
                )}
                {svc.estProcessingDays != null && (
                  <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3.5 h-3.5" />~{svc.estProcessingDays} day{svc.estProcessingDays === 1 ? "" : "s"} processing</span>
                )}
                {svc.isFullyDigital ? (
                  <span className="text-muted-foreground flex items-center gap-1"><Globe className="w-3.5 h-3.5" />Online</span>
                ) : primaryLocationLabel ? (
                  <span className="text-muted-foreground flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{primaryLocationLabel}</span>
                ) : null}
                {svc.digitalChannelUrl && (
                  <a href={svc.digitalChannelUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1 ml-auto">
                    <Globe className="w-3.5 h-3.5" /> Apply online
                  </a>
                )}
              </div>
              {fees.length > 0 && (
                <div className="space-y-1 border-t pt-2">
                  {fees.map((fee, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <span className="text-foreground">{fee.label}</span>
                      <span className="text-right">
                        {fee.amountKes != null && <span className="font-semibold">KES {fee.amountKes.toLocaleString()}</span>}
                        {fee.amountDescription && <span className="text-muted-foreground ml-1">{fee.amountDescription}</span>}
                      </span>
                    </div>
                  ))}
                  {fees.some((f) => f.paymentMethods?.length) && (
                    <p className="text-xs text-muted-foreground pt-0.5">
                      Payment: {[...new Set(fees.flatMap((f) => f.paymentMethods ?? []))].join(", ")}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Organisation byline -- compact, one line, never the full contact/
          location dump (that lives behind Office/Directions below). */}
      {organisation && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" /> Handled by {organisation.name}
          </span>
          <Link href={`/knowledge/organisations/${organisation.slug}`} className="text-xs text-primary hover:underline flex items-center gap-1 shrink-0">
            Full profile <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      )}

      {/* Panel launcher -- Requirements | Steps | Office | Directions |
          Track. Only pills with real data render; tapping one opens exactly
          that panel inline, closing any other, so the page never shows
          every section at once. */}
      {panels.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            {panels.map(({ key, label, icon: Icon }) => {
              const active = openPanel === key;
              return (
                <button
                  key={key}
                  onClick={() => setOpenPanel((prev) => (prev === key ? null : key))}
                  aria-expanded={active}
                  className={cn(
                    "shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border hover:bg-muted"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                  <ChevronDown className={cn("w-3 h-3 transition-transform", active && "rotate-180")} />
                </button>
              );
            })}
          </div>

          {openPanel && (
            <div className="rounded-xl border border-border p-3">
              {openPanel === "requirements" && (
                <ReadinessChecklist items={allRequiredDocuments} title="Before you start" />
              )}
              {openPanel === "steps" && workflow && (
                <StepList
                  steps={workflow.steps}
                  completedStepIds={completedStepIds}
                  currentStepId={currentStepId}
                  onMarkStepComplete={handleMarkStepComplete}
                />
              )}
              {openPanel === "office" && (
                <div className="space-y-2.5">
                  {locations.map((l: any) => <LocationCard key={l.id} loc={l} showDirections={false} />)}
                </div>
              )}
              {openPanel === "directions" && (
                <DirectionsPanel locations={locations} contacts={svc.contacts} />
              )}
              {openPanel === "track" && workflow && (
                <div className="space-y-3">
                  <WorkflowProgressSummary workflow={workflow} completedStepIds={completedStepIds} alwaysShowProgress />
                  {currentStepId != null && (
                    <Button size="sm" className="w-full" onClick={() => handleMarkStepComplete(currentStepId)}>
                      <CheckCircle2 className="w-4 h-4 mr-1" /> Mark next step complete
                    </Button>
                  )}
                  {currentStepId == null && workflow.steps.length > 0 && (
                    <p className="text-xs text-muted-foreground text-center">All steps completed on this device.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : !workflow ? (
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <ScrollText className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">A detailed step-by-step guide for this service hasn't been added yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Use the contact above, or ask HAKI for what's currently known.</p>
          </CardContent>
        </Card>
      ) : null}

      {/* Do/Don't, warnings, your rights, FAQs, sources -- real and useful,
          but secondary to the panels above; collapsed by default. */}
      {workflow && <WorkflowSecondaryDetails workflow={workflow} />}

      {/* Your Obligations (workflow has citizenRights already via
          WorkflowRenderer; obligations is the missing counterpart) */}
      {workflow?.citizenObligations && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <p className="text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">Your Obligations</p>
          <p className="text-sm text-slate-800">{workflow.citizenObligations}</p>
        </div>
      )}

      {/* Escalation / related services -- what to do next if this doesn't
          resolve things, or what commonly comes after it. */}
      {svc.alternativeServices?.length > 0 && (
        <div className="border-t pt-3">
          <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2">Related &amp; Escalation Options</p>
          <div className="flex flex-wrap gap-2">
            {svc.alternativeServices.map((alt: any) => (
              <Link key={alt.id} href={`/knowledge/services/${alt.slug}`}>
                <Badge variant="outline" className="cursor-pointer hover:bg-muted gap-1">
                  {alt.name} <ArrowRight className="w-3 h-3" />
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Bottom padding so content never sits directly under the sticky bar */}
      <div className="h-1" />
    </div>

    {/* Sticky, always-reachable contextual action -- Ask HAKI stays a support
        option, never the destination (per this page's own design intent). */}
    <div className="max-w-3xl mx-auto px-4">
      <StickyActionBar className="justify-end gap-2">
        <ReportServiceIssueDialog serviceName={svc.name} serviceSlug={svc.slug} />
        <ServiceAskHakiDialog serviceName={svc.name} organisationName={organisation?.name} />
      </StickyActionBar>
    </div>
    </>
  );
}
