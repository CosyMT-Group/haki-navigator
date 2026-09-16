/**
 * ChooseBusinessEntity — decision + comparison screen, route: /start-a-business/choose.
 * Hosts the decision-question flow above the full entity-type comparison grid. Recommended
 * results are framed as "may be suitable based on your answers", never as legal advice.
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { DecisionQuestionFlow } from "@/components/DecisionQuestionFlow";
import { EntityTypeComparisonGrid } from "@/components/EntityTypeComparisonGrid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import { AlertTriangle, RefreshCw, Sparkles } from "lucide-react";

export default function ChooseBusinessEntity() {
  // Business entity types are near-static reference data (Kenya's legal
  // structures don't change week to week) -- a long staleTime avoids
  // refetching every time a citizen revisits this step of the journey.
  const entityTypesQuery = trpc.businessFormation.listEntityTypes.useQuery(undefined, {
    staleTime: 30 * 60_000,
  });
  const [recommendedKeys, setRecommendedKeys] = useState<string[] | null>(null);

  const allEntities = entityTypesQuery.data ?? [];
  const recommendedEntities = recommendedKeys
    ? allEntities.filter((e) => recommendedKeys.includes(e.key))
    : [];

  return (

      <div className="container max-w-4xl mx-auto py-10 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-display uppercase tracking-wide text-primary">
            Business Formation
          </p>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Choose Your Business Structure
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
            Not sure which structure fits? Answer a few questions below, or browse and compare
            every option directly.
          </p>
        </div>

        <ProvenanceChip
          variant="banner"
          tier="verified"
          sourceName="Business Registration Service (BRS) and verified HAKI sources"
        />

        {entityTypesQuery.isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
          </div>
        ) : entityTypesQuery.isError ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 py-10 text-center px-4">
            <AlertTriangle className="w-6 h-6 text-destructive" />
            <p className="text-sm font-medium text-foreground">Couldn't load business structures right now.</p>
            <Button variant="outline" size="sm" onClick={() => entityTypesQuery.refetch()} className="gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </Button>
          </div>
        ) : (
          <>
            {entityTypesQuery.data && entityTypesQuery.data.length > 0 && (
              <DecisionQuestionFlow onResult={({ recommendedKeys }) => setRecommendedKeys(recommendedKeys)} />
            )}

            {recommendedKeys && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h2 className="font-display font-semibold text-foreground text-sm">
                    This pathway may be suitable based on the information you provided
                  </h2>
                </div>
                <EntityTypeComparisonGrid entities={recommendedEntities} />
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-border">
              <h2 className="font-display font-semibold text-foreground text-sm pt-4">
                Compare verified structures
              </h2>
              <EntityTypeComparisonGrid entities={allEntities} />
            </div>
          </>
        )}
      </div>

  );
}
