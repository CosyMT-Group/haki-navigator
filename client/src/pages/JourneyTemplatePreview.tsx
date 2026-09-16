import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { ProvenanceChip, type VerificationTier } from "@/components/ProvenanceChip";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { AtAGlanceStats } from "@/components/AtAGlanceStats";
import { ReadinessChecklist } from "@/components/ReadinessChecklist";
import { StickyActionBar } from "@/components/StickyActionBar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Globe,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  Banknote,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  Loader2,
  BookOpen,
  Building2,
  Calendar,
  ListChecks,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getLoginUrl } from "@/const";

export default function JourneyTemplatePreview() {
  const params = useParams<{ id?: string; slug?: string }>();
  const paramId = params.id;
  const paramSlug = params.slug;
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();
  const numId = paramId ? parseInt(paramId) : 0;
  const isSlug = !!paramSlug;

  const templateQuery = trpc.journey.getTemplate.useQuery({ id: numId }, { enabled: !!numId && !isSlug });
  const templateBySlugQuery = trpc.journey.getTemplateBySlug.useQuery({ slug: paramSlug ?? "" }, { enabled: isSlug });

  const activeQuery = isSlug ? templateBySlugQuery : templateQuery;
  const startJourneyMutation = trpc.journey.startJourney.useMutation({
    onSuccess: (data) => {
      toast.success(`Journey started! Resume code: ${data.resumeCode}`);
      navigate(`/journey/${data.id}`);
    },
    onError: () => toast.error("Failed to start journey. Please sign in first."),
  });

  const [expandedNode, setExpandedNode] = useState<number | null>(null);

  const template = activeQuery.data;
  const nodes = (activeQuery.data as any)?.nodes ?? [];
  const totalCount = nodes.length;

  const totalFee = nodes.reduce((sum: number, n: any) => {
    const nodeTotal = Array.isArray(n.fees)
      ? n.fees.reduce((s: number, f: any) => s + (Number(f.amount) || 0), 0)
      : 0;
    return sum + nodeTotal;
  }, 0);
  const feeCurrency = nodes.find((n: any) => Array.isArray(n.fees) && n.fees[0]?.currency)?.fees?.[0]?.currency ?? "KES";
  const requiredDocuments = Array.from(
    new Set(nodes.flatMap((n: any) => (Array.isArray(n.requiredDocuments) ? n.requiredDocuments : [])))
  ) as string[];

  const handleStart = () => {
    if (!isAuthenticated) {
      // Return here after sign-in so "Start this journey" doesn't have to be
      // clicked twice -- previously dropped the user at Home instead.
      window.location.href = getLoginUrl(window.location.pathname + window.location.search);
      return;
    }
    const targetTemplateId = (activeQuery.data as any)?.id ?? numId;
    startJourneyMutation.mutate({ templateId: targetTemplateId });
  };

  if (activeQuery.isLoading) {
    return (

        <div className="container py-12 max-w-3xl mx-auto space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl skeleton" />)}
        </div>

    );
  }

  if (activeQuery.isError) {
    return (
      <div className="container py-12 max-w-3xl mx-auto text-center space-y-4">
        <AlertTriangle className="h-8 w-8 text-destructive mx-auto" />
        <div>
          <p className="text-sm font-medium text-foreground">Couldn't load this journey preview right now.</p>
          <p className="text-xs text-muted-foreground mt-1">This is a connection problem, not a sign the journey is gone.</p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" className="gap-1.5" onClick={() => activeQuery.refetch()}>
            <Loader2 className={cn("h-3.5 w-3.5", activeQuery.isFetching && "animate-spin")} />
            Try again
          </Button>
          <Button variant="ghost" onClick={() => navigate("/navigate")}>
            Back to Navigate
          </Button>
        </div>
      </div>
    );
  }

  if (!template) {
    return (

        <div className="container py-12 max-w-3xl mx-auto text-center">
          <p className="text-muted-foreground">Journey template not found.</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/navigate")}>
            Back to Navigate
          </Button>
        </div>

    );
  }

  return (
    <>
      <div className="container py-8 max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <DomainBadge domain={template.domain as Domain} />
                <Badge variant="outline" className="text-xs">Preview</Badge>
              </div>
              <h1 className="font-display text-2xl font-semibold text-foreground leading-tight">
                {template.title}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {template.description}
              </p>
            </div>
          </div>

          {/* Meta row */}
          <div className="flex items-center gap-4 flex-wrap text-xs text-muted-foreground">
            {template.estimatedDays && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                ~{template.estimatedDays} days total
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              {totalCount} steps
            </span>
            <span className="capitalize flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5" />
              {template.complexity ?? "moderate"} complexity
            </span>
            <ProvenanceChip
              tier="verified"
              sourceName="Haki Navigator Kenya"
              lastVerifiedAt={template.lastVerifiedAt}
            />
          </div>

          <ProvenanceChip
            variant="banner"
            tier="verified"
            sourceName="Haki Navigator Kenya"
            lastVerifiedAt={template.lastVerifiedAt}
          />

          {(totalFee > 0 || template.estimatedDays || totalCount > 0) && (
            <AtAGlanceStats
              stats={[
                ...(totalFee > 0 ? [{ icon: Banknote, label: "Total fee", value: `${feeCurrency} ${totalFee.toLocaleString()}` }] : []),
                ...(template.estimatedDays ? [{ icon: Clock, label: "Timeline", value: `~${template.estimatedDays} days` }] : []),
                ...(totalCount > 0 ? [{ icon: ListChecks, label: "Steps", value: `${totalCount}` }] : []),
              ]}
            />
          )}
        </div>

        <Separator />

        {/* Readiness checklist — everything required across all steps, at a glance */}
        {requiredDocuments.length > 0 && (
          <ReadinessChecklist title="What you'll need" items={requiredDocuments} />
        )}

        {/* Action steps */}
        <div className="space-y-3">
          <h2 className="font-display font-semibold text-foreground">Action Steps</h2>
          {nodes.map((node: any, index: number) => {
            const isExpanded = expandedNode === node.id;
            return (
              <div
                key={node.id}
                className="rounded-2xl border bg-card border-border"
              >
                <button
                  className="w-full flex items-start gap-3 p-4 text-left"
                  onClick={() => setExpandedNode(isExpanded ? null : node.id)}
                >
                  <div className="shrink-0 mt-0.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                      <span className="text-xs font-medium text-muted-foreground">{index + 1}</span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 flex-1">
                        <p className="text-sm font-semibold leading-tight text-foreground">{node.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Building2 className="h-3 w-3 shrink-0" />
                          {node.institution}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {node.estimatedDays && (
                          <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            {node.estimatedDays}d
                          </span>
                        )}
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 space-y-4 border-t border-border/60 pt-4 animate-fade-in">
                    <p className="text-sm text-foreground leading-relaxed">{node.description}</p>

                    {node.requiredDocuments?.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-primary" />
                          Required Documents
                        </h4>
                        <ul className="space-y-1">
                          {node.requiredDocuments.map((doc: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                              <span className="shrink-0 mt-1 h-1.5 w-1.5 rounded-full bg-primary/60" />
                              {doc}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {node.fees?.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <Banknote className="h-3.5 w-3.5 text-primary" />
                          Fees
                        </h4>
                        <div className="grid grid-cols-2 gap-2">
                          {node.fees.map((fee: any, i: number) => (
                            <div key={i} className="rounded-lg bg-muted/60 px-3 py-2">
                              <p className="text-xs text-muted-foreground">{fee.label}</p>
                              <p className="text-sm font-semibold text-foreground">
                                {fee.currency} {fee.amount}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {node.deadline && (
                      <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800">
                        <Calendar className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <div><span className="font-semibold">Deadline: </span>{node.deadline}</div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {node.officeAddress && (
                        <div className="flex items-start gap-2 text-xs text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/60" />
                          {node.officeAddress}
                        </div>
                      )}
                      {node.officeHours && (
                        <div className="flex items-start gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/60" />
                          {node.officeHours}
                        </div>
                      )}
                      {node.phoneNumber && (
                        <div className="flex items-start gap-2 text-xs text-muted-foreground">
                          <Phone className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/60" />
                          <a href={`tel:${node.phoneNumber}`} className="hover:text-foreground transition-smooth">
                            {node.phoneNumber}
                          </a>
                        </div>
                      )}
                      {node.website && (
                        <div className="flex items-start gap-2 text-xs text-muted-foreground">
                          <Globe className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/60" />
                          <a href={node.website} target="_blank" rel="noopener noreferrer"
                            className="hover:text-foreground transition-smooth animated-underline">
                            {node.website}
                          </a>
                        </div>
                      )}
                    </div>

                    {node.commonFailureModes?.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                          Common Issues to Avoid
                        </h4>
                        <ul className="space-y-1">
                          {node.commonFailureModes.map((mode: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                              <span className="shrink-0 mt-1 h-1.5 w-1.5 rounded-full bg-amber-400" />
                              {mode}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {node.tips?.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                          Tips
                        </h4>
                        <ul className="space-y-1">
                          {node.tips.map((tip: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                              <span className="shrink-0 mt-1 h-1.5 w-1.5 rounded-full bg-amber-400" />
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="pt-1">
                      <ProvenanceChip
                        tier={(node.verificationTier ?? "verified") as VerificationTier}
                        sourceName={node.sourceName ?? undefined}
                        sourceUrl={node.sourceUrl ?? undefined}
                        lastVerifiedAt={node.lastVerifiedAt}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* CTA */}
        <div className="rounded-2xl bg-primary/5 border border-primary/15 p-6 text-center space-y-1.5">
          <h3 className="font-display font-semibold text-foreground">Ready to start this journey?</h3>
          <p className="text-sm text-muted-foreground">
            {isAuthenticated
              ? "Start tracking your progress and get your personal resume code."
              : "Sign in to track your progress, save your resume code, and pick up where you left off."}
          </p>
        </div>
      </div>

      <div className="container max-w-3xl mx-auto px-4 sm:px-0">
        <StickyActionBar>
          <Button
            size="lg"
            className="flex-1 gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg"
            onClick={handleStart}
            disabled={startJourneyMutation.isPending}
          >
            {startJourneyMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            {isAuthenticated ? "Start this journey" : "Sign in to start"}
          </Button>
        </StickyActionBar>
      </div>
    </>
  );
}
