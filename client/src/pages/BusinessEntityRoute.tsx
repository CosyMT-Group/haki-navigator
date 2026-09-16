/**
 * BusinessEntityRoute — single entity type's detail + route into the real journey,
 * route: /start-a-business/route/:key.
 *
 * "Start Journey" hands off into the EXISTING /journey/template/slug/:slug page
 * (JourneyTemplatePreview.tsx), which already handles preview + sign-in-gated
 * journey start -- not reimplemented here.
 */
import { useParams, useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { OfficialFormCard } from "@/components/OfficialFormCard";
import { ProvenanceChip, type VerificationTier } from "@/components/ProvenanceChip";
import { AtAGlanceStats } from "@/components/AtAGlanceStats";
import { ReadinessChecklist } from "@/components/ReadinessChecklist";
import { StickyActionBar } from "@/components/StickyActionBar";
import {
  ArrowLeft, ArrowRight, ShieldQuestion, Users, Scale, Building2, AlertTriangle, RefreshCw,
  Banknote, Clock, ListChecks, CheckCircle2, Circle,
} from "lucide-react";

export default function BusinessEntityRoute() {
  const { key } = useParams<{ key: string }>();
  const [, navigate] = useLocation();

  const entityQuery = trpc.businessFormation.getEntityType.useQuery(
    { key: key ?? "" },
    { enabled: Boolean(key) }
  );
  const entity = entityQuery.data;

  const formsQuery = trpc.businessFormation.getFormsForJourney.useQuery(
    { journeySlug: entity?.journeyTemplateSlug ?? "" },
    { enabled: Boolean(entity?.journeyTemplateSlug) }
  );

  // Fetch the underlying journey template so we can show real, sourced
  // fee/timeline/document facts -- never invented ones -- before the founder
  // commits to starting it.
  const templateQuery = trpc.journey.getTemplateBySlug.useQuery(
    { slug: entity?.journeyTemplateSlug ?? "" },
    { enabled: Boolean(entity?.hasJourney && entity?.journeyTemplateSlug) }
  );
  const template = templateQuery.data as
    | { estimatedDays?: number | null; complexity?: string | null; nodes?: any[] }
    | null
    | undefined;
  const nodes = template?.nodes ?? [];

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

  // Not every canonical entity record carries this optional guidance yet --
  // render nothing rather than crash or fabricate content when it's absent.
  const whoItSuits: string[] = Array.isArray((entity as any)?.whoItSuits) ? (entity as any).whoItSuits : [];
  const whoItMayNotSuit: string[] = Array.isArray((entity as any)?.whoItMayNotSuit) ? (entity as any).whoItMayNotSuit : [];

  if (entityQuery.isLoading) {
    return (

        <div className="container max-w-3xl mx-auto py-10 space-y-4">
          <div className="h-8 w-1/2 rounded skeleton" />
          <div className="h-32 rounded-2xl skeleton" />
        </div>

    );
  }

  // A genuine network/server failure previously looked identical to "this
  // business structure doesn't exist" -- both fell into the same !entity
  // branch below, telling the user to pick a different structure when the
  // real problem was connectivity. Distinguish them.
  if (entityQuery.isError) {
    return (
      <div className="container max-w-3xl mx-auto py-10">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 py-10 text-center px-4">
          <AlertTriangle className="w-6 h-6 text-destructive" />
          <p className="text-sm font-medium text-foreground">Couldn't load this business structure right now.</p>
          <p className="text-xs text-muted-foreground">This is a connection problem, not a sign it doesn't exist.</p>
          <Button variant="outline" size="sm" onClick={() => entityQuery.refetch()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!entity) {
    return (

        <div className="container max-w-3xl mx-auto py-10">
          <EmptyStateCard
            icon={ShieldQuestion}
            title="Business structure not found"
            description="We couldn't find that business structure. Go back and choose another."
            action={{ label: "Back to comparison", onClick: () => navigate("/start-a-business/choose") }}
          />
        </div>

    );
  }

  return (
    <>
      <div className="container max-w-3xl mx-auto py-10 space-y-6">
        <Link
          href="/start-a-business/choose"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-smooth"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to comparison
        </Link>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="outline" className="text-[11px] border-primary/20 text-primary bg-primary/5">
              Business Formation
            </Badge>
            {template?.complexity && (
              <Badge variant="outline" className="text-[11px] capitalize border-amber-200 text-amber-700 bg-amber-50">
                {template.complexity} complexity
              </Badge>
            )}
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">{entity.label}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">{entity.summary}</p>
        </div>

        <ProvenanceChip
          variant="banner"
          tier="verified"
          sourceName={entity.sourceName}
          sourceUrl={entity.sourceUrl}
          lastVerifiedAt={entity.lastVerifiedAt ?? undefined}
        />

        {entity.hasJourney && (totalFee > 0 || template?.estimatedDays || nodes.length > 0) && (
          <AtAGlanceStats
            stats={[
              ...(totalFee > 0 ? [{ icon: Banknote, label: "Total fee", value: `${feeCurrency} ${totalFee.toLocaleString()}` }] : []),
              ...(template?.estimatedDays ? [{ icon: Clock, label: "Timeline", value: `~${template.estimatedDays} days` }] : []),
              ...(nodes.length > 0 ? [{ icon: ListChecks, label: "Steps", value: `${nodes.length}` }] : []),
            ]}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Card>
            <CardContent className="p-4 space-y-1.5">
              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5 text-primary" /> Liability
              </p>
              <p className="text-xs text-muted-foreground">{entity.liability}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 space-y-1.5">
              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" /> Ownership
              </p>
              <p className="text-xs text-muted-foreground">{entity.ownership}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 space-y-1.5">
              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-primary" /> Governance
              </p>
              <p className="text-xs text-muted-foreground">{entity.governance}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 space-y-1.5">
              <p className="text-xs font-semibold text-foreground">Registered under</p>
              <p className="text-xs text-muted-foreground">{entity.registrationRoute}</p>
            </CardContent>
          </Card>
        </div>

        {(whoItSuits.length > 0 || whoItMayNotSuit.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {whoItSuits.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-foreground">Who this suits</p>
                <ul className="space-y-1">
                  {whoItSuits.map((w) => (
                    <li key={w} className="text-xs text-muted-foreground flex items-start gap-2">
                      <CheckCircle2 className="shrink-0 mt-0.5 h-3.5 w-3.5 text-emerald-500" />
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {whoItMayNotSuit.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-foreground">May not suit</p>
                <ul className="space-y-1">
                  {whoItMayNotSuit.map((w) => (
                    <li key={w} className="text-xs text-muted-foreground flex items-start gap-2">
                      <Circle className="shrink-0 mt-0.5 h-3.5 w-3.5 text-muted-foreground/50" />
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {entity.hasJourney && requiredDocuments.length > 0 && (
          <ReadinessChecklist title="Before you start — what you'll need" items={requiredDocuments} />
        )}

        {entity.hasJourney && formsQuery.data && formsQuery.data.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground">Forms you'll encounter</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {formsQuery.data.map((form) => (
                <OfficialFormCard key={form.formCode} form={form} />
              ))}
            </div>
          </div>
        )}

        {!entity.hasJourney && (
          <EmptyStateCard
            icon={ShieldQuestion}
            title="Detailed guidance not yet available"
            description={`HAKI doesn't yet have a verified, step-by-step registration guide for ${entity.label}. The information above may still help you understand this option before consulting the Business Registration Service directly.`}
          />
        )}
      </div>

      {entity.hasJourney && (
        <div className="container max-w-3xl mx-auto px-4 sm:px-0">
          <StickyActionBar>
            <Button
              size="lg"
              className="flex-1 gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg"
              onClick={() => navigate(`/journey/template/slug/${entity.journeyTemplateSlug}`)}
            >
              See the complete journey
              <ArrowRight className="h-4 w-4" />
            </Button>
          </StickyActionBar>
        </div>
      )}
    </>
  );
}
