/**
 * ServiceDetail — the real A-Z government service journey page.
 *
 * Fixes the core Government Services problem: clicking a service used to
 * lead straight into open-ended chat, or (for humanIntent's "service"
 * target type) to a link that had no page behind it at all. This page
 * shows everything a citizen needs before, during, and after using a real
 * government service, sourced entirely from ckm.getService (never
 * hardcoded per-service copy): institution & office (with real multi-mode
 * directions and phone/WhatsApp/email contacts), fees & payment methods,
 * eligibility & expected outcome, the full step-by-step checklist/timeline
 * (via WorkflowRenderer, when a workflow is linked), dos/don'ts/warnings/
 * FAQs, and escalation/related services. Ask HAKI is a support dialog
 * reachable from this page, never the destination itself.
 */
import { useParams, useLocation, Link } from "wouter";
import { AlertTriangle, RefreshCw, Banknote, Building2, MapPin, CheckCircle2, ScrollText, ArrowRight, Globe, Clock } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { CKMBreadcrumb } from "@/components/CKMBreadcrumb";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { WorkflowRenderer } from "@/components/WorkflowRenderer";
import { LocationCard, ContactRow } from "@/components/OrganisationProfile";
import { ServiceAskHakiDialog } from "@/components/ServiceAskHakiDialog";

export default function ServiceDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();

  const { data: service, isLoading, error, refetch } = trpc.ckm.getService.useQuery(
    { slug: slug! },
    { enabled: !!slug }
  );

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
  const fees: Array<{ label: string; amountKes?: number; amountDescription?: string; paymentMethods?: string[] }> = workflow?.officialFeesJson ?? [];
  const hasBaseFee = Number(svc.baseFeeAmount) > 0;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <ContextualBackButton fallbackHref="/government-services" label="Back" />

      <CKMBreadcrumb items={[
        { label: "Government Services", href: "/government-services" },
        ...(organisation ? [{ label: organisation.name, href: `/knowledge/organisations/${organisation.slug}?tab=services` }] : []),
        { label: svc.name },
      ]} />

      {/* Hero */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          {organisation && <Badge variant="outline" className="text-xs gap-1"><Building2 className="w-3 h-3" />{organisation.acronym ?? organisation.name}</Badge>}
          {svc.verificationStatus === "verified" && <Badge variant="outline" className="text-xs text-green-600 border-green-200">Verified</Badge>}
          {svc.isFullyDigital && <Badge variant="outline" className="text-xs text-blue-600 border-blue-200 gap-1"><Globe className="w-3 h-3" />Fully online</Badge>}
        </div>
        <h1 className="text-xl font-bold text-foreground leading-snug">{svc.name}</h1>
        {workflow?.situation && <p className="text-sm text-muted-foreground">{workflow.situation}</p>}
        <div className="flex items-center gap-2">
          <ServiceAskHakiDialog serviceName={svc.name} organisationName={organisation?.name} />
        </div>
      </div>

      {/* Expected outcome -- the one overview field WorkflowRenderer doesn't
          cover itself (Purpose/Eligibility are shown there, once, not
          duplicated here). */}
      {workflow?.expectedOutputs?.length > 0 && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-4 pb-4">
            <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> What you'll come away with
            </p>
            <ul className="space-y-0.5">
              {workflow.expectedOutputs.map((o: string, i: number) => <li key={i} className="text-sm text-green-900">✓ {o}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Fees & Payment */}
      {(fees.length > 0 || hasBaseFee || svc.estProcessingDays != null) && (
        <Card>
          <CardContent className="pt-4 pb-4 space-y-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
              <Banknote className="w-3.5 h-3.5" /> Fees, Payment & Timeline
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              {hasBaseFee && (
                <span className="font-semibold text-foreground">KES {Number(svc.baseFeeAmount).toLocaleString()}</span>
              )}
              {svc.estProcessingDays != null && (
                <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3.5 h-3.5" />~{svc.estProcessingDays} day{svc.estProcessingDays === 1 ? "" : "s"} processing</span>
              )}
              {svc.digitalChannelUrl && (
                <a href={svc.digitalChannelUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" /> Apply online
                </a>
              )}
            </div>
            {fees.length > 0 && (
              <div className="space-y-1 border-t pt-3">
                {fees.map((fee, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{fee.label}</span>
                    <span className="text-right">
                      {fee.amountKes != null && <span className="font-semibold">KES {fee.amountKes.toLocaleString()}</span>}
                      {fee.amountDescription && <span className="text-muted-foreground ml-1">{fee.amountDescription}</span>}
                    </span>
                  </div>
                ))}
                {fees.some((f) => f.paymentMethods?.length) && (
                  <p className="text-xs text-muted-foreground pt-1">
                    Payment methods: {[...new Set(fees.flatMap((f) => f.paymentMethods ?? []))].join(", ")}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Institution & Location */}
      {organisation && (
        <Card>
          <CardContent className="pt-4 pb-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" /> Handled by
              </p>
              <Link href={`/knowledge/organisations/${organisation.slug}`} className="text-xs text-primary hover:underline flex items-center gap-1">
                Full profile <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <p className="text-sm font-medium text-foreground">{organisation.name}</p>
            {svc.contacts?.length > 0 && (
              <div className="space-y-1.5">
                {svc.contacts.slice(0, 3).map((c: any) => <ContactRow key={c.id} contact={c} />)}
              </div>
            )}
            {svc.locations?.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Where to go
                </p>
                {svc.locations.slice(0, 2).map((l: any) => <LocationCard key={l.id} loc={l} />)}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Steps / dos/don'ts / warnings / rights / FAQs / sources -- all via
          the existing, already-solid WorkflowRenderer, when a workflow is
          linked. Fields it doesn't cover (obligations, dependencies) are
          added right after it. */}
      {workflow ? (
        <WorkflowRenderer workflow={workflow} showFull={true} hideHeader={true} />
      ) : (
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <ScrollText className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">A detailed step-by-step guide for this service hasn't been added yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Use the contact or office above, or ask HAKI for what's currently known.</p>
          </CardContent>
        </Card>
      )}

      {/* Your Obligations (workflow has citizenRights already via
          WorkflowRenderer; obligations is the missing counterpart) */}
      {workflow?.citizenObligations && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wide">Your Obligations</p>
          <p className="text-sm text-slate-800">{workflow.citizenObligations}</p>
        </div>
      )}

      {/* Escalation / related services -- what to do next if this doesn't
          resolve things, or what commonly comes after it. */}
      {svc.alternativeServices?.length > 0 && (
        <div className="border-t pt-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Related & Escalation Options</p>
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
    </div>
  );
}
