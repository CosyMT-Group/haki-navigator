import { useLocation } from "wouter";
import { Building2, ArrowRight, ShieldQuestion } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import type { BusinessEntityType } from "../../../shared/businessEntityTypes";

type EntityWithJourney = BusinessEntityType & { hasJourney: boolean };

interface EntityTypeComparisonGridProps {
  entities: EntityWithJourney[];
  className?: string;
}

export function EntityTypeComparisonGrid({ entities, className }: EntityTypeComparisonGridProps) {
  const [, navigate] = useLocation();

  return (
    <div className={className}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {entities.map((entity) => (
          <Card
            key={entity.key}
            className="flex flex-col hover:border-primary/30 hover:shadow-sm transition-smooth"
          >
            <CardContent className="p-5 flex-1 flex flex-col space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display font-semibold text-foreground leading-tight">
                  {entity.label}
                </h3>
                {entity.hasJourney ? (
                  <Badge className="shrink-0 bg-primary/10 text-primary border-primary/20 hover:bg-primary/10">
                    Guided route available
                  </Badge>
                ) : (
                  <Badge variant="outline" className="shrink-0 text-muted-foreground">
                    Coming soon
                  </Badge>
                )}
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">{entity.summary}</p>

              <dl className="text-xs space-y-1.5 border-t border-border pt-3">
                <div className="flex gap-2">
                  <dt className="font-semibold text-foreground shrink-0 w-24">Liability</dt>
                  <dd className="text-muted-foreground">{entity.liability}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="font-semibold text-foreground shrink-0 w-24">Ownership</dt>
                  <dd className="text-muted-foreground">{entity.ownership}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="font-semibold text-foreground shrink-0 w-24">Registered under</dt>
                  <dd className="text-muted-foreground">{entity.registrationRoute}</dd>
                </div>
              </dl>

              <div className="flex-1" />

              {entity.hasJourney ? (
                <button
                  onClick={() => navigate(`/start-a-business/route/${entity.key}`)}
                  className="group flex items-center justify-between gap-2 rounded-lg bg-primary/5 border border-primary/20 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 transition-smooth"
                >
                  View this route
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              ) : (
                <EmptyStateCard
                  icon={ShieldQuestion}
                  title="Not yet available"
                  description={`Detailed step-by-step guidance for ${entity.label} is not yet available. General information above may still help you understand this option.`}
                  className="py-6 border-0 bg-muted/40"
                />
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {entities.length === 0 && (
        <EmptyStateCard
          icon={Building2}
          title="No entity types found"
          description="We couldn't load business entity types right now. Please try again shortly."
        />
      )}
    </div>
  );
}
