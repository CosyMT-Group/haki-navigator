/**
 * ChooseBusinessEntity — decision + comparison screen, route: /start-a-business/choose.
 * Hosts the decision-question flow above the full entity-type comparison grid. Recommended
 * results are framed as "may be suitable based on your answers", never as legal advice.
 */
import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { DecisionQuestionFlow } from "@/components/DecisionQuestionFlow";
import { EntityTypeComparisonGrid } from "@/components/EntityTypeComparisonGrid";
import { Sparkles } from "lucide-react";
import type { BusinessEntityTypeKey } from "../../../shared/businessEntityTypes";

export default function ChooseBusinessEntity() {
  const entityTypesQuery = trpc.businessFormation.listEntityTypes.useQuery();
  const [recommendedKeys, setRecommendedKeys] = useState<BusinessEntityTypeKey[] | null>(null);

  const allEntities = entityTypesQuery.data ?? [];
  const recommendedEntities = recommendedKeys
    ? allEntities.filter((e) => recommendedKeys.includes(e.key))
    : [];

  return (
    <AppLayout>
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

        <DecisionQuestionFlow onResult={({ recommendedKeys }) => setRecommendedKeys(recommendedKeys)} />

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
            Or compare every structure
          </h2>
          <EntityTypeComparisonGrid entities={allEntities} />
        </div>
      </div>
    </AppLayout>
  );
}
