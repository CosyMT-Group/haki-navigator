/**
 * WorkflowDetail — Full canonical workflow detail page.
 * Renders any CKM workflow from the database.
 * No hardcoded workflow logic.
 */
import { useState } from "react";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { useParams, useLocation } from "wouter";
import {
  ArrowLeft, Play, CheckCircle, AlertTriangle, Scale,
  Clock, Share2, ChevronRight, Loader2, RefreshCw,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { CKMBreadcrumb } from "../components/CKMBreadcrumb";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { WorkflowRenderer } from "../components/WorkflowRenderer";
import { ServiceAskHakiDialog } from "../components/ServiceAskHakiDialog";
import { toast } from "sonner";

export default function WorkflowDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();

  const { data: workflow, isLoading, isError, refetch, isFetching } = trpc.ckm.getWorkflow.useQuery(
    { slug: slug! },
    { enabled: !!slug }
  );

  function handleShare() {
    const url = window.location.href;
    navigator.clipboard.writeText(url)
      .then(() => toast.success("Link copied to clipboard"))
      .catch(() => toast.error("Couldn't copy the link. Please copy it from the address bar."));
  }

  // Fixed: this used to navigate straight to the open-ended chat
  // (/navigate?situation=...) -- the exact "clicking a government service
  // leads directly to chat instead of a complete journey" problem. The
  // full step-by-step checklist is already rendered right below on this
  // same page (WorkflowRenderer); "starting" it means scrolling to and
  // expanding step 1, not leaving the page. Chat (Ask HAKI) stays
  // available as a support option, never the default destination.
  function handleStartJourney() {
    document.getElementById("workflow-steps")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // The workflow-updates notify toggle was removed here: notificationsOn
  // was local component state only (not persisted, no subscription/
  // delivery system anywhere in this codebase) behind a toast claiming
  // the user would receive real future update notifications (MASTER/10:
  // no simulated success on a claim of a future notification).

  if (isLoading) {
    return (

    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-6 w-32 rounded" />
        <Skeleton className="h-8 w-2/3 rounded" />
        <Skeleton className="h-4 w-full rounded" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      </div>

    );
  }

  // A genuine network/server failure previously looked identical to "this
  // workflow doesn't exist" -- distinguish them, since the former just
  // needs a retry, not "go pick something else".
  if (isError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <AlertTriangle className="w-10 h-10 text-destructive mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Couldn't load this workflow</h2>
        <p className="text-sm text-muted-foreground mb-6">This is a connection problem, not a sign it doesn't exist.</p>
        <Button onClick={() => refetch()} className="gap-1.5">
          {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Try again
        </Button>
      </div>
    );
  }

  if (!workflow) {
    return (

      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <AlertTriangle className="w-10 h-10 text-orange-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Workflow Not Found</h2>
        <p className="text-sm text-muted-foreground mb-6">
          This workflow may not exist yet or may not have been loaded into the knowledge base.
        </p>
        <Button onClick={() => navigate("/knowledge")}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Knowledge Base
        </Button>
      </div>

    );
  }

  return (

    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Breadcrumb */}
      <CKMBreadcrumb items={[
        { label: "Knowledge Base", href: "/knowledge" },
        { label: "Workflows", href: "/knowledge/workflows" },
        { label: workflow.title },
      ]} />

      {/* Action Bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button onClick={handleStartJourney} className="gap-1.5">
          <Play className="w-4 h-4" />
          View Steps
        </Button>
        <ServiceAskHakiDialog serviceName={workflow.title} />
        <Button variant="outline" size="sm" onClick={handleShare} className="gap-1.5">
          <Share2 className="w-4 h-4" />
          Share
        </Button>
      </div>

      {/* Workflow Renderer */}
      <WorkflowRenderer
        workflow={workflow as any}
        showFull={true}
      />

      {/* Appeal / Complaint Guidance */}
      {(workflow as any).citizenRights && (
        <div className="border border-purple-200 bg-purple-50 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-purple-800 flex items-center gap-2">
            <Scale className="w-4 h-4" />
            If You Are Refused or Treated Unfairly
          </h3>
          <p className="text-sm text-purple-700">{(workflow as any).citizenRights}</p>
          <Button
            size="sm"
            variant="outline"
            className="border-purple-300 text-purple-700 hover:bg-purple-100"
            onClick={() => navigate("/navigate?situation=I was refused service and want to appeal")}
          >
            Get Help With an Appeal
            <ChevronRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      )}

      {/* Completion Criteria */}
      {(workflow as any).completionCriteria && (
        <div className="border border-green-200 bg-green-50 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-green-800 flex items-center gap-2 mb-2">
            <CheckCircle className="w-4 h-4" />
            How You Know You Are Done
          </h3>
          <p className="text-sm text-green-700">{(workflow as any).completionCriteria}</p>
        </div>
      )}

      {/* Success & Risk Indicators */}
      {(((workflow as any).successIndicators as string[] | null)?.length || ((workflow as any).riskIndicators as string[] | null)?.length) ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {((workflow as any).successIndicators as string[] | null)?.length ? (
            <div className="border border-green-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-2">Signs of Success</p>
              <ul className="space-y-1">
                {((workflow as any).successIndicators as string[]).map((s, i) => (
                  <li key={i} className="text-xs text-green-800">✓ {s}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {((workflow as any).riskIndicators as string[] | null)?.length ? (
            <div className="border border-red-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-red-700 uppercase tracking-wide mb-2">Warning Signs</p>
              <ul className="space-y-1">
                {((workflow as any).riskIndicators as string[]).map((r, i) => (
                  <li key={i} className="text-xs text-red-800">⚠ {r}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>

  );
}
