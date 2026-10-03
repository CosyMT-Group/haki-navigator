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
 * One continuous scroll, not a tab switcher: the hero, at-a-glance strip,
 * readiness checklist, full step-by-step guide and office locations are
 * all visible the moment the page loads -- no panel has to be opened to
 * find out what's in it. Only the genuinely secondary detail (Do/Don't,
 * warnings, rights, FAQs, sources -- WorkflowSecondaryDetails) stays
 * collapsed, and even that opens independently per section rather than as
 * mutually-exclusive tabs.
 */
import { useParams, useLocation, Link } from "wouter";
import { useState, useEffect } from "react";
import {
  AlertTriangle, RefreshCw, Banknote, Building2, MapPin, CheckCircle2, ScrollText,
  ArrowRight, Globe, Clock, ShieldCheck, ShieldAlert, FileText, ClipboardCheck, AlertOctagon,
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
  StepList, WorkflowSecondaryDetails, getAllRequiredDocuments,
} from "@/components/WorkflowRenderer";
import { StickyActionBar } from "@/components/StickyActionBar";
import { LocationCard, ContactRow } from "@/components/OrganisationProfile";
import { ServiceAskHakiDialog } from "@/components/ServiceAskHakiDialog";
import { ReportServiceIssueDialog } from "@/components/ReportServiceIssueDialog";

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
  const contacts = svc.contacts ?? [];
  const fees: Array<{ label: string; amountKes?: number; amountDescription?: string; paymentMethods?: string[] }> = workflow?.officialFeesJson ?? [];
  const hasBaseFee = Number(svc.baseFeeAmount) > 0;
  const allRequiredDocuments = workflow ? getAllRequiredDocuments(workflow.steps) : [];
  const primaryLocationLabel = locations[0]
    ? [locations[0].addressCity, locations[0].addressCounty].filter(Boolean).join(", ")
    : null;

  // Real data this page fetches but, without a dedicated office location on
  // record, previously showed nowhere: the organisation handling this
  // service (already fetched alongside it) often still has a real website
  // and/or real phone contacts on file.
  const hasLocations = locations.length > 0;
  const hasOrgFallbackContact = !hasLocations && (!!organisation?.website || contacts.length > 0);

  return (
    <>
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      <ContextualBackButton fallbackHref="/government-services" label="Back" />

      <CKMBreadcrumb items={[
        { label: "Government Services", href: "/government-services" },
        ...(organisation ? [{ label: organisation.name, href: `/knowledge/organisations/${organisation.slug}?tab=services` }] : []),
        { label: svc.name },
      ]} />

      {/* Hero */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {svc.serviceType && (
            <Badge className="text-xs capitalize bg-primary/10 text-primary border-primary/20 hover:bg-primary/10">{svc.serviceType}</Badge>
          )}
          {organisation && <Badge variant="outline" className="text-xs gap-1"><Building2 className="w-3 h-3" />{organisation.acronym ?? organisation.name}</Badge>}
          {svc.isFullyDigital && <Badge variant="outline" className="text-xs text-blue-600 border-blue-200 gap-1"><Globe className="w-3 h-3" />Fully online</Badge>}
        </div>
        <h1 className="text-xl font-bold text-foreground leading-snug">{svc.name}</h1>
        {workflow?.situation && <p className="text-sm text-muted-foreground">{workflow.situation}</p>}
      </div>

      {/* Verified Information -- an honest trust signal, not a decoration.
          Green only when the workflow has actually been checked against a
          source (verificationStatus === "verified"); every other service
          (most of them, today) gets the same prominence but told straight:
          drafted from real process knowledge, not yet independently
          confirmed. Never silently omitted -- trust is exactly the thing
          this banner should never be vague about. */}
      {workflow && (
        workflow.verificationStatus === "verified" ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm">
            <p className="flex items-center gap-1.5 font-semibold text-emerald-800">
              <ShieldCheck className="w-4 h-4 shrink-0" /> Verified information
            </p>
            <p className="mt-1 text-emerald-900">
              Source: {organisation?.name ?? svc.name}
              {workflow.sourceReferences?.[0] && workflow.sourceReferences[0].startsWith("http") && (
                <> — <a href={workflow.sourceReferences[0]} target="_blank" rel="noopener noreferrer" className="underline">{workflow.sourceReferences[0]}</a></>
              )}
            </p>
            {workflow.lastVerifiedAt && (
              <p className="mt-0.5 text-xs text-emerald-700">Last verified: {new Date(workflow.lastVerifiedAt).toLocaleDateString("en-KE", { month: "long", year: "numeric" })}</p>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm">
            <p className="flex items-center gap-1.5 font-semibold text-amber-800">
              <ShieldAlert className="w-4 h-4 shrink-0" /> Not yet independently verified
            </p>
            <p className="mt-1 text-amber-900">
              This process has been drafted from real, publicly known procedure, but hasn't been checked against an official source yet. Confirm details with {organisation?.name ?? "the responsible office"} before relying on it.
            </p>
          </div>
        )
      )}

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

      {/* Organisation byline -- compact, one line. Full contact/location
          detail lives in the Office Locations section further down, never
          hidden behind a click to get here. */}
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

      {/* Process Summary & Eligibility -- workflow.purpose and
          workflow.eligibility are real, curated fields this page fetched
          but never actually showed; the hero's one-line "situation" is not
          a substitute for either. Always visible, plain paragraphs, no
          click needed. */}
      {workflow?.purpose && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground mb-1.5">
            <FileText className="w-4 h-4 text-primary" /> Process summary
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">{workflow.purpose}</p>
        </div>
      )}
      {workflow?.eligibility && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground mb-1.5">
            <ClipboardCheck className="w-4 h-4 text-primary" /> Eligibility
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">{workflow.eligibility}</p>
        </div>
      )}

      {/* Before you start -- real required documents, aggregated across
          every step, with a live readiness percentage. Always visible. */}
      {allRequiredDocuments.length > 0 && (
        <ReadinessChecklist items={allRequiredDocuments} title="Before you start" />
      )}

      {/* Common mistakes -- a short, always-visible preview of the real
          warnings this workflow carries (the same data WorkflowSecondaryDetails
          shows in full further down under "Important Warnings"). Worth
          surfacing before someone starts, not just available if they think
          to go looking for it. */}
      {workflow?.warnings?.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-800 mb-2">
            <AlertOctagon className="w-4 h-4" /> Common mistakes to avoid
          </p>
          <ul className="space-y-1">
            {workflow.warnings.slice(0, 3).map((w: string, i: number) => (
              <li key={i} className="text-sm text-amber-900 flex items-start gap-1.5">
                <span className="shrink-0">⚠</span> {w}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* The step-by-step guide -- the core of the page. Always visible,
          every step open, nothing to click to find out what's inside. */}
      {workflow?.steps?.length > 0 ? (
        <div className="rounded-2xl border border-border bg-card p-4">
          <StepList
            steps={workflow.steps}
            completedStepIds={completedStepIds}
            currentStepId={currentStepId}
            onMarkStepComplete={handleMarkStepComplete}
          />
        </div>
      ) : !workflow ? (
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <ScrollText className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">A detailed step-by-step guide for this service hasn't been added yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Use the contact below, or ask HAKI for what's currently known.</p>
          </CardContent>
        </Card>
      ) : null}

      {/* Office Locations -- real address, hours, phone, and directions in
          one place per location, always visible. Falls back to the
          organisation's real website/contacts when no dedicated office is
          on record, rather than showing nothing. */}
      {(hasLocations || hasOrgFallbackContact) && (
        <div className="space-y-2.5">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <MapPin className="w-4 h-4 text-primary" /> {hasLocations ? "Office Locations" : "Contact"}
          </h2>
          {hasLocations ? (
            locations.map((l: any) => <LocationCard key={l.id} loc={l} />)
          ) : (
            <div className="space-y-2">
              {organisation?.website && (
                <Button variant="outline" asChild className="w-full justify-start gap-2">
                  <a href={organisation.website} target="_blank" rel="noopener noreferrer">
                    <Globe className="w-4 h-4 text-muted-foreground" />
                    Open {organisation.name}'s website
                  </a>
                </Button>
              )}
              {contacts.map((c: any) => <ContactRow key={c.id} contact={c} />)}
            </div>
          )}
        </div>
      )}

      {/* Do/Don't, warnings, your rights, FAQs, sources -- real and useful,
          but secondary to the guide above; each opens independently, never
          as a mutually-exclusive tab. */}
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
