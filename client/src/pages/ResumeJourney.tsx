import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { Button } from "@/components/ui/button";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";
import { ArrowRight, Compass, AlertCircle } from "lucide-react";

export default function ResumeJourney() {
  const { code } = useParams<{ code: string }>();
  const [, navigate] = useLocation();
  const humanNavigationContract = useHumanNavigationContract();

  const resumeQuery = trpc.journey.resumeByCode.useQuery(
    { code: code ?? "" },
    { enabled: !!code }
  );
  useHumanNavigationDisclosureTelemetry({
    surface: "resume_journey",
    enabled: humanNavigationContract.enabled && Boolean(resumeQuery.data?.journey),
  });

  if (resumeQuery.isLoading) {
    return (
      <AppLayout>
        <div className="container py-20 max-w-md mx-auto text-center space-y-4">
          <div className="h-12 w-12 rounded-full skeleton mx-auto" />
          <div className="h-6 w-48 skeleton mx-auto" />
          <div className="h-4 w-64 skeleton mx-auto" />
        </div>
      </AppLayout>
    );
  }

  if (!resumeQuery.data || !resumeQuery.data.journey) {
    return (
      <AppLayout>
        <div className="container py-20 max-w-md mx-auto text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/8">
              <AlertCircle className="h-7 w-7 text-destructive" />
            </div>
          </div>
          <h1 className="font-display text-xl font-semibold">Journey not found</h1>
          <p className="text-sm text-muted-foreground">
            The resume code <span className="font-mono font-bold">{code}</span> doesn't match any active journey.
            Check the code and try again.
          </p>
          <Button variant="outline" onClick={() => navigate("/navigate")}>
            Start a new journey
          </Button>
        </div>
      </AppLayout>
    );
  }

  const { journey, template } = resumeQuery.data;

  return (
    <AppLayout>
      <div className="container py-20 max-w-md mx-auto text-center space-y-6">
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/8">
            <Compass className="h-7 w-7 text-primary" />
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-mono">Resume Code: {code}</p>
          <h1 className="font-display text-xl font-semibold">{template?.title ?? "Journey Found"}</h1>
          {template && (
            <div className="flex justify-center">
              <DomainBadge domain={template.domain as Domain} />
            </div>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Your journey is ready to continue. Sign in to track your progress and mark steps complete.
        </p>
        {humanNavigationContract.enabled && (
          <GuidanceDisclosure verification="verified" availability="online" assisted compact />
        )}
        <Button
          className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => navigate(`/journey/${journey.id}`)}
        >
          Continue journey
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </AppLayout>
  );
}
