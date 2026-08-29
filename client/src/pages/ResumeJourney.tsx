import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";
import { ArrowRight, Compass, AlertCircle, AlertTriangle, Loader2 } from "lucide-react";

export default function ResumeJourney() {
  const { code } = useParams<{ code: string }>();
  const [, navigate] = useLocation();
  const humanNavigationContract = useHumanNavigationContract();
  const [codeInput, setCodeInput] = useState("");

  const resumeQuery = trpc.journey.resumeByCode.useQuery(
    { code: code ?? "" },
    { enabled: !!code }
  );
  useHumanNavigationDisclosureTelemetry({
    surface: "resume_journey",
    enabled: humanNavigationContract.enabled && Boolean(resumeQuery.data?.journey),
  });

  // /resume (no code) is a real, separately-registered route -- previously
  // it silently fell through to the "not found" state below with the code
  // literally rendered as "undefined", since the query never fires without
  // one. This is the actual code-entry point that route promises.
  if (!code) {
    return (
      <div className="container py-20 max-w-md mx-auto text-center space-y-6">
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/8">
            <Compass className="h-7 w-7 text-primary" />
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-xl font-semibold">Resume a journey</h1>
          <p className="text-sm text-muted-foreground">Enter your journey's resume code to continue where you left off.</p>
        </div>
        <form
          className="flex flex-col items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = codeInput.trim();
            if (trimmed) navigate(`/resume/${encodeURIComponent(trimmed)}`);
          }}
        >
          <Input
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="e.g. ABCD-1234"
            className="text-center font-mono uppercase max-w-xs"
            aria-label="Resume code"
            autoFocus
          />
          <Button type="submit" className="gap-2" disabled={!codeInput.trim()}>
            Continue
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
        <p className="text-xs text-muted-foreground">
          Don't have a code? <button type="button" onClick={() => navigate("/navigate")} className="text-primary hover:underline">Start a new journey</button>
        </p>
      </div>
    );
  }

  if (resumeQuery.isLoading) {
    return (

        <div className="container py-20 max-w-md mx-auto text-center space-y-4">
          <div className="h-12 w-12 rounded-full skeleton mx-auto" />
          <div className="h-6 w-48 skeleton mx-auto" />
          <div className="h-4 w-64 skeleton mx-auto" />
        </div>

    );
  }

  // A connection failure previously looked identical to "this code doesn't
  // exist" below -- genuinely damaging here specifically, since a citizen
  // with a real, valid code could be told it's wrong during a transient
  // network blip and give up. Distinguish them.
  if (resumeQuery.isError) {
    return (
      <div className="container py-20 max-w-md mx-auto text-center space-y-4">
        <AlertTriangle className="h-8 w-8 text-destructive mx-auto" />
        <div>
          <p className="text-sm font-medium text-foreground">Couldn't check that code right now.</p>
          <p className="text-xs text-muted-foreground mt-1">This is a connection problem — your code may still be valid.</p>
        </div>
        <Button variant="outline" className="gap-1.5" onClick={() => resumeQuery.refetch()}>
          <Loader2 className={resumeQuery.isFetching ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
          Try again
        </Button>
      </div>
    );
  }

  if (!resumeQuery.data || !resumeQuery.data.journey) {
    return (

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

    );
  }

  const { journey, template } = resumeQuery.data;

  return (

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

  );
}
