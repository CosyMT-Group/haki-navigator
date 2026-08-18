import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import AppLayout from "@/components/AppLayout";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { JourneyStateChip } from "@/components/JourneyStateChip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getLoginUrl } from "@/const";
import {
  BookOpen,
  Clock,
  ArrowRight,
  Plus,
  Copy,
  Archive,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function MyJourneys() {
  const { isAuthenticated, loading } = useAuth();
  const { setActiveJourney } = useUserPlatform();
  const [, navigate] = useLocation();

  const journeysQuery = trpc.journey.myJourneys.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const archiveMutation = trpc.journey.archiveJourney.useMutation({
    onSuccess: () => {
      journeysQuery.refetch();
      toast.success("Journey archived.");
    },
  });

  if (loading) {
    return (
      <AppLayout>
        <div className="container py-12 max-w-3xl mx-auto space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl skeleton" />
          ))}
        </div>
      </AppLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <AppLayout>
        <div className="container py-20 max-w-lg mx-auto text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/8">
              <BookOpen className="h-8 w-8 text-primary" />
            </div>
          </div>
          <h1 className="font-display text-2xl font-semibold">My Journeys</h1>
          <p className="text-muted-foreground">
            Sign in to track your active journeys, view your progress, and resume from any device.
          </p>
          <Button
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => (window.location.href = getLoginUrl())}
          >
            Sign in to continue
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </AppLayout>
    );
  }

  const journeys = journeysQuery.data ?? [];

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-semibold text-foreground">My Journeys</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {journeys.length} active {journeys.length === 1 ? "journey" : "journeys"}
            </p>
          </div>
          <Button
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => navigate("/navigate")}
          >
            <Plus className="h-4 w-4" />
            New journey
          </Button>
        </div>

        {journeysQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl skeleton" />
            ))}
          </div>
        ) : journeys.length === 0 ? (
          <div className="text-center py-16 space-y-4">
            <div className="flex justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                <BookOpen className="h-8 w-8 text-muted-foreground" />
              </div>
            </div>
            <h2 className="font-display font-semibold text-foreground">No active journeys</h2>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              Start by describing your situation — we'll match you to the right journey and track your progress.
            </p>
            <Button
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => navigate("/navigate")}
            >
              <Plus className="h-4 w-4" />
              Start your first journey
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {journeys.map((journey: any) => {
              const template = journey.template;
              return (
                <Card
                  key={journey.id}
                  className="border-border hover:border-primary/30 hover:shadow-md transition-smooth cursor-pointer"
                  onClick={() => {
                    setActiveJourney({
                      id: journey.id,
                      title: template?.title ?? "Journey",
                      currentStepIndex: journey.currentStepIndex ?? 0,
                      totalSteps: journey.totalSteps ?? 5,
                      progressPercentage: Math.round(((journey.currentStepIndex ?? 0) / (journey.totalSteps ?? 5)) * 100),
                    });
                    navigate(`/journey/${journey.id}`);
                  }}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {template && <DomainBadge domain={template.domain as Domain} size="sm" />}
                          <JourneyStateChip state={journey.state} />
                        </div>
                        <h3 className="font-semibold text-foreground leading-tight">
                          {template?.title ?? "Journey"}
                        </h3>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Started {new Date(journey.createdAt).toLocaleDateString()}
                          </span>
                          {journey.resumeCode && (
                            <button
                              className="flex items-center gap-1 font-mono font-semibold text-primary hover:text-primary/80 transition-smooth"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigator.clipboard.writeText(journey.resumeCode);
                                toast.success("Resume code copied!");
                              }}
                            >
                              <Copy className="h-3 w-3" />
                              {journey.resumeCode}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            archiveMutation.mutate({ journeyId: journey.id });
                          }}
                          title="Archive journey"
                          aria-label="Archive journey"
                        >
                          <Archive className="h-4 w-4" />
                        </Button>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
