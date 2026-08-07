/**
 * WorkflowDetail — Full canonical workflow detail page.
 * Renders any CKM workflow from the database.
 * No hardcoded workflow logic.
 */
import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { useParams, useLocation } from "wouter";
import {
  ArrowLeft, Play, CheckCircle, AlertTriangle, Scale,
  Clock, Share2, Bookmark, Bell, BellOff, ChevronRight,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { CKMBreadcrumb } from "../components/CKMBreadcrumb";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { WorkflowRenderer } from "../components/WorkflowRenderer";
import { JourneyReadinessPanel } from "../components/JourneyReadinessPanel";
import { toast } from "sonner";

export default function WorkflowDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();
  const [notificationsOn, setNotificationsOn] = useState(false);

  const { data: workflow, isLoading, error } = trpc.ckm.getWorkflow.useQuery(
    { slug: slug! },
    { enabled: !!slug }
  );

  function handleShare() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => toast.success("Link copied to clipboard"));
  }

  function handleStartJourney() {
    if (!isAuthenticated) {
      navigate("/navigate");
      return;
    }
    // Route to the AI intake with the workflow title pre-filled
    navigate(`/navigate?situation=${encodeURIComponent(workflow?.situation ?? workflow?.title ?? "")}`);
  }

  function toggleNotifications() {
    setNotificationsOn(n => !n);
    toast.success(notificationsOn ? "Notifications off" : "You'll be notified of updates to this workflow");
  }

  if (isLoading) {
    return (
      <AppLayout>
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
      </AppLayout>
    );
  }

  if (error || !workflow) {
    return (
      <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <AlertTriangle className="w-10 h-10 text-orange-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Workflow Not Found</h2>
        <p className="text-sm text-gray-500 mb-6">
          This workflow may not exist yet or may not have been loaded into the knowledge base.
        </p>
        <Button onClick={() => navigate("/knowledge")}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Knowledge Base
        </Button>
      </div>
    </AppLayout>
    );
  }

  return (
    <AppLayout>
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
          Start This Process
        </Button>
        <Button variant="outline" size="sm" onClick={toggleNotifications} className="gap-1.5">
          {notificationsOn ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
          {notificationsOn ? "Mute" : "Notify me"}
        </Button>
        <Button variant="outline" size="sm" onClick={handleShare} className="gap-1.5">
          <Share2 className="w-4 h-4" />
          Share
        </Button>
      </div>

      {/* Human-centered readiness and guidance */}
      <JourneyReadinessPanel workflow={workflow} steps={(workflow as any).steps ?? []} />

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
    </AppLayout>
  );
}
