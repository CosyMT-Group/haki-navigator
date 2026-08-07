import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, ExternalLink, FileText, HelpCircle, MapPin, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { cn } from "@/lib/utils";

type GuideLevel = "quick" | "standard" | "detailed" | "professional";

interface JourneyReadinessPanelProps {
  workflow: any;
  steps: any[];
  isPreview?: boolean;
}

const GUIDE_LEVELS: Array<{ id: GuideLevel; label: string; description: string }> = [
  { id: "quick", label: "Quick", description: "First action and essentials" },
  { id: "standard", label: "Standard", description: "The normal citizen path" },
  { id: "detailed", label: "Detailed", description: "Requirements, risks, and support" },
  { id: "professional", label: "Professional", description: "Sources and institutional context" },
];

function asArray(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

function documentLabel(document: any): string {
  if (typeof document === "string") return document;
  return document?.name || document?.title || document?.description || "Required document";
}

function uniqueLabels(values: unknown[]): string[] {
  return Array.from(
    new Set(
      values
        .filter((value) => value !== null && value !== undefined)
        .map(documentLabel)
        .map((value) => value.trim())
        .filter(Boolean)
    )
  );
}

export function JourneyReadinessPanel({ workflow, steps, isPreview = false }: JourneyReadinessPanelProps) {
  const [guideLevel, setGuideLevel] = useState<GuideLevel>("standard");
  const safeSteps = asArray(steps);
  const requiredDocuments = useMemo(() => uniqueLabels([
    ...asArray(workflow?.requiredDocuments),
    ...safeSteps.flatMap((step) => asArray(step?.requiredDocuments)),
  ]), [safeSteps, workflow?.requiredDocuments]);
  const offices = useMemo(() => uniqueLabels([
    ...asArray(workflow?.officeLocations).map((location) => location?.name || location?.address?.city || location),
    ...safeSteps.map((step) => step?.institution),
  ]), [safeSteps, workflow?.officeLocations]);
  const risks = useMemo(() => uniqueLabels([
    ...asArray(workflow?.warnings),
    ...asArray(workflow?.riskIndicators),
    ...safeSteps.flatMap((step) => asArray(step?.commonFailures || step?.commonFailureModes)),
  ]), [safeSteps, workflow?.riskIndicators, workflow?.warnings]);
  const contacts = asArray(workflow?.contacts);
  const sourceReferences = uniqueLabels([
    ...asArray(workflow?.sourceReferences),
    ...safeSteps.map((step) => step?.officialUrl || step?.provenanceSource),
  ]);
  const firstStep = safeSteps[0];
  const showDetail = guideLevel === "detailed" || guideLevel === "professional";
  const showProfessional = guideLevel === "professional";

  return (
    <Card className="border-primary/15 bg-card/95 shadow-sm" aria-labelledby="journey-readiness-heading">
      <CardHeader className="space-y-4 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle id="journey-readiness-heading" className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Journey readiness
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              A clear starting point, the essentials to prepare, and what to do if the normal path fails.
            </p>
          </div>
          <Badge variant="outline" className="w-fit text-[10px] uppercase tracking-wide">
            {isPreview ? "Preview guidance" : "Your saved path"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Journey readiness summary">
          <div className="rounded-lg bg-muted/50 px-3 py-2"><p className="text-lg font-bold text-foreground">{safeSteps.length}</p><p className="text-[11px] text-muted-foreground">Steps</p></div>
          <div className="rounded-lg bg-muted/50 px-3 py-2"><p className="text-lg font-bold text-foreground">{requiredDocuments.length}</p><p className="text-[11px] text-muted-foreground">Documents</p></div>
          <div className="rounded-lg bg-muted/50 px-3 py-2"><p className="text-lg font-bold text-foreground">{offices.length}</p><p className="text-[11px] text-muted-foreground">Service points</p></div>
          <div className="rounded-lg bg-muted/50 px-3 py-2"><p className="text-lg font-bold text-foreground">{risks.length}</p><p className="text-[11px] text-muted-foreground">Known risks</p></div>
        </div>

        <div className="space-y-2" aria-label="Choose guidance level">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">How much guidance do you want?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {GUIDE_LEVELS.map((level) => (
              <button
                key={level.id}
                type="button"
                aria-pressed={guideLevel === level.id}
                onClick={() => setGuideLevel(level.id)}
                className={cn(
                  "min-h-11 rounded-lg border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  guideLevel === level.id ? "border-primary bg-primary/10 text-primary" : "border-border bg-background hover:bg-muted/60"
                )}
              >
                <span className="block text-xs font-semibold">{level.label}</span>
                <span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground">{level.description}</span>
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {firstStep && (
          <section className="rounded-xl border border-primary/20 bg-primary/5 p-4" aria-labelledby="journey-start-heading">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">1</div>
              <div className="min-w-0">
                <p id="journey-start-heading" className="text-xs font-semibold uppercase tracking-wide text-primary">Start here</p>
                <h3 className="mt-1 text-sm font-semibold text-foreground">{firstStep.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{firstStep.description}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                  {firstStep.institution && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" aria-hidden="true" />{firstStep.institution}</span>}
                  {firstStep.timeEstimate && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden="true" />{firstStep.timeEstimate}</span>}
                </div>
              </div>
            </div>
          </section>
        )}

        {requiredDocuments.length > 0 && (
          <section aria-labelledby="journey-documents-heading">
            <h3 id="journey-documents-heading" className="flex items-center gap-2 text-sm font-semibold text-foreground"><FileText className="h-4 w-4 text-primary" aria-hidden="true" />Prepare before you start</h3>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {requiredDocuments.slice(0, showDetail ? undefined : 4).map((document) => (
                <li key={document} className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2 text-xs text-foreground">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {document}
                </li>
              ))}
            </ul>
          </section>
        )}

        {showDetail && (offices.length > 0 || contacts.length > 0) && (
          <section aria-labelledby="journey-support-heading" className="rounded-xl border border-border bg-muted/20 p-4">
            <h3 id="journey-support-heading" className="flex items-center gap-2 text-sm font-semibold text-foreground"><HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />Where to get help</h3>
            {offices.length > 0 && <p className="mt-2 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Service points:</span> {offices.slice(0, 5).join(", ")}</p>}
            {contacts.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{contacts.slice(0, 4).map((contact, index) => <a key={`${contact?.value || "contact"}-${index}`} href={contact?.contactType === "email" ? `mailto:${contact.value}` : contact?.contactType === "phone" ? `tel:${contact.value}` : contact?.value} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/5">{contact?.label || contact?.contactType || "Contact"}: {contact?.value}</a>)}</div>}
          </section>
        )}

        {showDetail && risks.length > 0 && (
          <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/40 dark:bg-amber-950/20" aria-labelledby="journey-risks-heading">
            <h3 id="journey-risks-heading" className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300"><AlertTriangle className="h-4 w-4" aria-hidden="true" />If something goes wrong</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-amber-900 dark:text-amber-200">{risks.slice(0, 6).map((risk) => <li key={risk}>• {risk}</li>)}</ul>
            <p className="mt-3 text-xs text-amber-800/80 dark:text-amber-300/80">If you are blocked, use the “Blocked?” action on the relevant step so HAKI can record the issue and let you retry.</p>
          </section>
        )}

        {workflow?.completionCriteria && (
          <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20" aria-labelledby="journey-completion-heading">
            <h3 id="journey-completion-heading" className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300"><ShieldCheck className="h-4 w-4" aria-hidden="true" />Know when you are done</h3>
            <p className="mt-1 text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">{workflow.completionCriteria}</p>
          </section>
        )}

        {showProfessional && (
          <section aria-labelledby="journey-sources-heading" className="rounded-xl border border-border bg-muted/20 p-4">
            <h3 id="journey-sources-heading" className="flex items-center gap-2 text-sm font-semibold text-foreground"><ExternalLink className="h-4 w-4 text-primary" aria-hidden="true" />Professional source trail</h3>
            {sourceReferences.length > 0 ? (
              <ul className="mt-2 space-y-1">{sourceReferences.slice(0, 8).map((source) => <li key={source} className="truncate text-xs text-muted-foreground"><a href={source.startsWith("http") ? source : undefined} target={source.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={source.startsWith("http") ? "text-primary hover:underline" : undefined}>{source}</a></li>)}</ul>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">No source URL is available for this journey yet. HAKI has not added one, so verify the current requirement with the responsible institution before acting.</p>
            )}
          </section>
        )}

        <div className="flex flex-col gap-2 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Need a different route or a fresh start?</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline" className="min-h-10 gap-1.5"><Link href="/navigate">Describe another situation <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link></Button>
            <Button asChild size="sm" variant="ghost" className="min-h-10 gap-1.5"><Link href="/knowledge">Browse verified knowledge</Link></Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
