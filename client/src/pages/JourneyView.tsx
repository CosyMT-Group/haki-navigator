import { useState } from "react";
import { useParams, useSearch, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { ProvenanceChip, type VerificationTier } from "@/components/ProvenanceChip";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { JourneyStateChip } from "@/components/JourneyStateChip";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  CheckCircle2,
  Circle,
  Clock,
  MapPin,
  Phone,
  Globe,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Banknote,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  Share2,
  CheckCheck,
  Loader2,
  BookOpen,
  Building2,
  Calendar,
  Navigation,
  ExternalLink,
  Car,
  MessageCircle,
  Compass,
  Star,
  XCircle,
} from "lucide-react";
import { InstitutionCard } from "@/components/InstitutionCard";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { OfficialFormCard } from "@/components/OfficialFormCard";
import { OfficialServiceHandoffCard } from "@/components/OfficialServiceHandoffCard";
import { ReadinessChecklist } from "@/components/ReadinessChecklist";
import { JourneyFrictionAlert } from "@/components/citizen/JourneyFrictionAlert";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";
import { cn } from "@/lib/utils";

export default function JourneyView() {
  const { id } = useParams<{ id: string }>();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const isPreview = params.get("preview") === "1";
  const { isAuthenticated, user } = useAuth();
  const [, navigate] = useLocation();
  const humanNavigationContract = useHumanNavigationContract();

  // County preference — read from user profile, persist changes back to DB
  const updateProfileMutation = trpc.profile.update.useMutation({
    onError: () => toast.error("Couldn't save your county preference. Please try again."),
  });
  const handleCountyChange = (county: string) => {
    if (isAuthenticated) {
      updateProfileMutation.mutate({ county });
    }
  };

  // Institution name → DB key mapping for county-aware InstitutionCard
  const INSTITUTION_KEY_MAP: Record<string, string> = {
    "civil registration department": "civil_registration",
    "civil registration": "civil_registration",
    "department of immigration": "immigration",
    "immigration": "immigration",
    "ministry of labour and social protection": "labour",
    "ministry of labour": "labour",
    "labour": "labour",
    "employment and labour relations court (elrc)": "elrc",
    "elrc": "elrc",
    "kenya revenue authority (kra)": "kra",
    "kenya revenue authority": "kra",
    "kra": "kra",
    "social health authority (sha)": "sha",
    "social health authority": "sha",
    "sha": "sha",
    "higher education loans board (helb)": "helb",
    "higher education loans board": "helb",
    "helb": "helb",
  };
  function getInstitutionKey(institutionName: string | null | undefined): string | undefined {
    if (!institutionName) return undefined;
    return INSTITUTION_KEY_MAP[institutionName.toLowerCase().trim()];
  }

  const numId = parseInt(id ?? "0");

  // If preview mode, load template directly
  const templateQuery = trpc.journey.getTemplate.useQuery(
    { id: numId },
    { enabled: isPreview || !isAuthenticated }
  );

  // If authenticated and not preview, load active journey
  const activeJourneyQuery = trpc.journey.getActiveJourney.useQuery(
    { id: numId },
    { enabled: !isPreview && isAuthenticated }
  );

  const completeActionMutation = trpc.journey.completeAction.useMutation();
  const reportBlockedMutation = trpc.journey.reportBlocked.useMutation();
  const clearBlockedMutation = trpc.journey.clearBlocked.useMutation();

  const [expandedNode, setExpandedNode] = useState<number | null>(null);
  const [completingNode, setCompletingNode] = useState<number | null>(null);
  const [completionNote, setCompletionNote] = useState("");
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [pendingNodeId, setPendingNodeId] = useState<number | null>(null);
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [feedbackNodeId, setFeedbackNodeId] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const feedbackMutation = trpc.feedback.submit.useMutation();
  // Blocked state
  const [showBlockedDialog, setShowBlockedDialog] = useState(false);
  const [blockedNodeId, setBlockedNodeId] = useState<number | null>(null);
  const [blockReason, setBlockReason] = useState("");

  const handleFeedback = (nodeId: number) => {
    setFeedbackNodeId(nodeId);
    setShowFeedbackDialog(true);
  };

  const submitFeedback = async () => {
    if (!feedbackText.trim()) return;
    try {
      await feedbackMutation.mutateAsync({
        type: "correction",
        message: feedbackText,
        nodeId: feedbackNodeId ?? undefined,
        journeyId: activeJourneyQuery.data?.id,
      });
      toast.success("Thank you — your feedback helps improve Haki Navigator.");
      setShowFeedbackDialog(false);
      setFeedbackText("");
      setFeedbackNodeId(null);
    } catch {
      toast.error("Failed to submit feedback. Please try again.");
    }
  };

  const isLoading = isPreview ? templateQuery.isLoading : activeJourneyQuery.isLoading;

  // Resolve data for both modes
  const template = isPreview
    ? templateQuery.data
    : activeJourneyQuery.data?.template;
  const nodes = isPreview
    ? (templateQuery.data as any)?.nodes ?? []
    : activeJourneyQuery.data?.nodes ?? [];
  const completedNodeIds = isPreview
    ? []
    : activeJourneyQuery.data?.completedNodeIds ?? [];
  const currentNodeId = isPreview
    ? null
    : activeJourneyQuery.data?.currentNodeId;
  const resumeCode = isPreview ? null : activeJourneyQuery.data?.resumeCode;
  const journeyState = isPreview ? null : activeJourneyQuery.data?.state;
  useHumanNavigationDisclosureTelemetry({
    surface: "journey",
    enabled: humanNavigationContract.enabled && Boolean(template),
  });

  const completedCount = completedNodeIds.length;
  const totalCount = nodes.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const requiredDocuments = Array.from(
    new Set(nodes.flatMap((n: any) => (Array.isArray(n.requiredDocuments) ? n.requiredDocuments : [])))
  ) as string[];

  const handleCompleteAction = async (nodeId: number) => {
    setPendingNodeId(nodeId);
    setShowCompleteDialog(true);
  };

  const confirmComplete = async () => {
    if (!pendingNodeId || !activeJourneyQuery.data) return;
    setCompletingNode(pendingNodeId);
    try {
      const result = await completeActionMutation.mutateAsync({
        journeyId: activeJourneyQuery.data.id,
        nodeId: pendingNodeId,
        notes: completionNote,
      });
      await activeJourneyQuery.refetch();
      setShowCompleteDialog(false);
      setCompletionNote("");
      setPendingNodeId(null);
      if (result.isComplete) {
        toast.success("🎉 Journey complete! Well done.", { duration: 5000 });
      } else {
        toast.success("Step marked complete. On to the next one.");
      }
    } catch (e) {
      toast.error("Failed to mark step complete. Please try again.");
    } finally {
      setCompletingNode(null);
    }
  };

  const copyResumeCode = () => {
    if (resumeCode) {
      navigator.clipboard.writeText(resumeCode);
      toast.success("Resume code copied!");
    }
  };

  const handleReportBlocked = (nodeId: number) => {
    setBlockedNodeId(nodeId);
    setShowBlockedDialog(true);
  };

  const confirmBlocked = async () => {
    if (!blockedNodeId || !activeJourneyQuery.data || !blockReason.trim()) return;
    try {
      await reportBlockedMutation.mutateAsync({
        journeyId: activeJourneyQuery.data.id,
        nodeId: blockedNodeId,
        blockReason: blockReason.trim(),
      });
      await activeJourneyQuery.refetch();
      setShowBlockedDialog(false);
      setBlockReason("");
      setBlockedNodeId(null);
      toast.warning("Step marked as blocked. We've noted the issue — try again when you're ready.");
    } catch {
      toast.error("Failed to record blocked step. Please try again.");
    }
  };

  const handleClearBlocked = async () => {
    if (!activeJourneyQuery.data) return;
    try {
      await clearBlockedMutation.mutateAsync({ journeyId: activeJourneyQuery.data.id });
      await activeJourneyQuery.refetch();
      toast.success("Great — let's try again. Step is ready to retry.");
    } catch {
      toast.error("Failed to clear blocked state. Please try again.");
    }
  };

  if (isLoading) {
    return (

        <div className="container py-12 max-w-3xl mx-auto">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl skeleton" />
            ))}
          </div>
        </div>

    );
  }

  // A genuine network/server failure previously looked identical to "no such
  // journey" -- both fell through to the same generic "Journey not found."
  // below. Distinguish them: a connection problem gets a retry, not a
  // message implying the journey doesn't exist.
  const loadError = isPreview ? templateQuery.isError : activeJourneyQuery.isError;
  if (loadError) {
    return (
      <div className="container py-12 max-w-3xl mx-auto text-center space-y-4">
        <AlertTriangle className="h-8 w-8 text-destructive mx-auto" />
        <div>
          <p className="text-sm font-medium text-foreground">Couldn't load this journey right now.</p>
          <p className="text-xs text-muted-foreground mt-1">This is a connection problem, not a sign the journey is gone.</p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            className="gap-1.5"
            onClick={() => (isPreview ? templateQuery.refetch() : activeJourneyQuery.refetch())}
          >
            <Loader2 className={cn("h-3.5 w-3.5", (isPreview ? templateQuery.isFetching : activeJourneyQuery.isFetching) && "animate-spin")} />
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
          <p className="text-muted-foreground">Journey not found.</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/navigate")}>
            Back to Navigate
          </Button>
        </div>

    );
  }

  return (
    <>
      <div className="container py-8 max-w-3xl mx-auto space-y-6">
        {/* Journey header */}
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <DomainBadge domain={template.domain as Domain} />
                {journeyState && <JourneyStateChip state={journeyState} />}
                {isPreview && (
                  <Badge variant="outline" className="text-xs">Preview</Badge>
                )}
              </div>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h1 className="font-display text-2xl font-semibold text-foreground leading-tight flex-1">
                  {template.title}
                </h1>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 shrink-0"
                  onClick={() => {
                    const printContent = `
                      HAKI NAVIGATOR — OFFICIAL JOURNEY ACTION PLAN
                      ==============================================
                      Title: ${template.title}
                      Description: ${template.description}
                      Estimated Duration: ~${template.estimatedDays || 7} days
                      Total Steps: ${nodes.length}
                      Jurisdiction: Kenya (KE)
                      Generated: ${new Date().toLocaleString()}
                      ----------------------------------------------

                      STEPS & REQUIREMENTS:
                      ${nodes.map((n: any, idx: number) => `
                        Step ${idx + 1}: ${n.title}
                        Institution: ${n.institution} (${n.institutionType})
                        Description: ${n.description}
                        Estimated Time: ${n.estimatedDays} days
                        Required Documents: ${Array.isArray(n.requiredDocuments) ? n.requiredDocuments.join(", ") : "None"}
                        Fees: ${Array.isArray(n.fees) && n.fees.length > 0 ? n.fees.map((f: any) => `${f.label}: ${f.amount} ${f.currency}`).join(", ") : "None"}
                        Location / Office: ${n.officeAddress || "Online / Regional Office"}
                        Office Hours: ${n.officeHours || "Mon-Fri 8am - 5pm"}
                        Tips: ${Array.isArray(n.tips) ? n.tips.join("; ") : "None"}
                        ----------------------------------------------
                      `).join("\n")}

                      Official verified by Haki Navigator Kenya. For support and live updates, visit Haki Navigator.
                    `;
                    const blob = new Blob([printContent], { type: "text/plain;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${template.slug}-action-plan.txt`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    toast.success("Journey action plan downloaded successfully as a formatted report.");
                  }}
                >
                  <FileText className="h-4 w-4 text-primary" />
                  Export Action Plan (PDF/Text)
                </Button>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {template.description}
              </p>
              {humanNavigationContract.enabled && (
                <GuidanceDisclosure
                  verification="verified"
                  availability="online"
                  personalized={isAuthenticated}
                  assisted
                  compact
                />
              )}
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

          {/* Citizen Intelligence: Predictive Friction Alert */}
          <JourneyFrictionAlert serviceSlug={template.slug} />

          {/* Blocked state banner */}
          {journeyState === "S3A_BLOCKED" && (
            <div className="rounded-xl bg-orange-50 border border-orange-200 dark:bg-orange-950/20 dark:border-orange-900/40 px-4 py-3 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-orange-700 dark:text-orange-400">This step is blocked</p>
                  {activeJourneyQuery.data?.notes && (
                    <p className="text-xs text-orange-600 mt-0.5">{activeJourneyQuery.data.notes}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-0.5">Ready to try again? Clear the block and retry.</p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="text-xs h-7 border-orange-300 text-orange-700 hover:bg-orange-100 shrink-0"
                onClick={handleClearBlocked}
                disabled={clearBlockedMutation.isPending}
              >
                {clearBlockedMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "Retry Step"}
              </Button>
            </div>
          )}

          {/* Progress bar (active journeys only) */}
          {!isPreview && totalCount > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium text-foreground">
                  {completedCount} of {totalCount} steps complete
                </span>
              </div>
              <Progress value={progressPct} className="h-2" />
            </div>
          )}

          {/* Resume code */}
          {resumeCode && (
            <div className="flex items-center gap-3 rounded-xl bg-primary/5 border border-primary/15 px-4 py-3">
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Journey Resume Code</p>
                <p className="font-mono font-bold text-lg tracking-widest text-primary">{resumeCode}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={copyResumeCode}
              >
                <Copy className="h-3 w-3" />
                Copy
              </Button>
            </div>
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
            const isCompleted = completedNodeIds.includes(node.id);
            const isCurrent = node.id === currentNodeId;
            const isExpanded = expandedNode === node.id;

            return (
              <ActionNodeCard
                key={node.id}
                node={node}
                journeySlug={(template as any)?.slug}
                index={index}
                isCompleted={isCompleted}
                isCurrent={isCurrent}
                isExpanded={isExpanded}
                isPreview={isPreview}
                isCompletingThis={completingNode === node.id}
                onToggleExpand={() => setExpandedNode(isExpanded ? null : node.id)}
                onComplete={() => handleCompleteAction(node.id)}
                onFeedback={() => handleFeedback(node.id)}
                institutionKey={getInstitutionKey(node.institution)}
                preferredCounty={(user as any)?.county ?? undefined}
                onCountyChange={handleCountyChange}
                onReportBlocked={() => handleReportBlocked(node.id)}
              />
            );
          })}
        </div>

        {/* Journey complete state — What's Next block */}
        {journeyState === "S5_JOURNEY_COMPLETE" && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/40 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 shrink-0">
                <CheckCheck className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-emerald-800 dark:text-emerald-300 text-base">Journey Complete!</h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  You've completed all {totalCount} steps. Well done.
                </p>
              </div>
            </div>
            <div className="border-t border-emerald-200 dark:border-emerald-900/40 pt-4">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mb-3">What would you like to do next?</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-100 justify-start"
                  onClick={() => navigate("/")}
                >
                  <Compass className="h-3.5 w-3.5" />
                  Return to Dashboard
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-100 justify-start"
                  onClick={() => navigate("/opportunities")}
                >
                  <Star className="h-3.5 w-3.5" />
                  Browse Opportunities
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-100 justify-start"
                  onClick={() => navigate("/navigate")}
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  Start a New Journey
                </Button>
              </div>
              {(template as any)?.domain === "business" && (
                <div className="mt-3 pt-3 border-t border-emerald-200 dark:border-emerald-900/40">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mb-2">
                    Registered your business? Here's what many businesses handle next:
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-100 justify-start"
                    onClick={() => navigate("/start-a-business")}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    Explore other business structures
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Preview CTA */}
        {isPreview && (
          <div className="rounded-2xl bg-primary/5 border border-primary/15 p-6 text-center space-y-3">
            <h3 className="font-display font-semibold text-foreground">Ready to start this journey?</h3>
            <p className="text-sm text-muted-foreground">
              Sign in to track your progress, save your resume code, and pick up where you left off.
            </p>
            <Button
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => navigate("/navigate")}
            >
              Start navigating
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Feedback dialog */}
      <Dialog open={showFeedbackDialog} onOpenChange={(v) => !v && setShowFeedbackDialog(false)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Report an issue
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Describe what's incorrect or outdated. Your correction helps improve guidance for everyone.
            </p>
            <Textarea
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="e.g. The fee listed is outdated — it is now KES 200 as of January 2025."
              className="text-sm"
              rows={3}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowFeedbackDialog(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 gap-1.5 bg-amber-600 text-white hover:bg-amber-700"
                onClick={submitFeedback}
                disabled={!feedbackText.trim() || feedbackMutation.isPending}
              >
                {feedbackMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
                Submit correction
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Blocked step dialog */}
      <Dialog open={showBlockedDialog} onOpenChange={(v) => !v && setShowBlockedDialog(false)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-orange-500" />
              Report a blocked step
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Tell us what happened. This helps us track issues and improve guidance for others in the same situation.
            </p>
            <Textarea
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="e.g. The eCitizen portal was down. The office said to come back next week."
              className="text-sm"
              rows={3}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowBlockedDialog(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 gap-1.5 bg-orange-600 text-white hover:bg-orange-700"
                onClick={confirmBlocked}
                disabled={!blockReason.trim() || reportBlockedMutation.isPending}
              >
                {reportBlockedMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <XCircle className="h-3.5 w-3.5" />
                )}
                Mark as blocked
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Completion dialog */}
      <Dialog open={showCompleteDialog} onOpenChange={(v) => !v && setShowCompleteDialog(false)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Mark step complete
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Add an optional note about this step — useful for your own records.
            </p>
            <Textarea
              value={completionNote}
              onChange={(e) => setCompletionNote(e.target.value)}
              placeholder="Optional note (e.g. 'Submitted at Huduma Centre Westlands, receipt no. 12345')"
              className="text-sm"
              rows={3}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowCompleteDialog(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={confirmComplete}
                disabled={completeActionMutation.isPending}
              >
                {completeActionMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Mark complete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ActionNodeCard({
  node,
  journeySlug,
  index,
  isCompleted,
  isCurrent,
  isExpanded,
  isPreview,
  isCompletingThis,
  onToggleExpand,
  onComplete,
  onFeedback,
  institutionKey,
  preferredCounty,
  onCountyChange,
  onReportBlocked,
}: {
  node: any;
  journeySlug?: string;
  index: number;
  isCompleted: boolean;
  isCurrent: boolean;
  isExpanded: boolean;
  isPreview: boolean;
  isCompletingThis: boolean;
  onToggleExpand: () => void;
  onComplete: () => void;
  onFeedback: () => void;
  institutionKey?: string;
  preferredCounty?: string;
  onCountyChange?: (county: string) => void;
  onReportBlocked: () => void;
}) {
  // Official forms (e.g. BN2, CR1/CR2/CR8) referenced by this node, if any --
  // only fetched when the node actually names related forms.
  const relatedFormCodes: string[] = Array.isArray(node.relatedFormCodes) ? node.relatedFormCodes : [];
  const formsQuery = trpc.businessFormation.getFormsForJourney.useQuery(
    { journeySlug: journeySlug ?? "" },
    { enabled: Boolean(journeySlug) && relatedFormCodes.length > 0 }
  );
  const nodeForms = (formsQuery.data ?? []).filter((f) => relatedFormCodes.includes(f.formCode));

  // A node hands off to a real official service when it's a government action with
  // somewhere to actually go -- either its own website, or a resolved official form URL.
  const handoffUrl: string | undefined =
    node.website || nodeForms.find((f) => f.officialUrl)?.officialUrl || undefined;
  const showHandoff = node.institutionType === "government" && Boolean(handoffUrl);

  return (
    <div
      className={cn(
        "rounded-2xl border transition-smooth",
        isCompleted
          ? "bg-emerald-50/50 border-emerald-200/60"
          : isCurrent
          ? "bg-card border-primary/30 shadow-md"
          : "bg-card border-border"
      )}
    >
      {/* Node header */}
      <button
        className="w-full flex items-start gap-3 p-4 text-left"
        onClick={onToggleExpand}
      >
        {/* Step indicator */}
        <div className="shrink-0 mt-0.5">
          {isCompleted ? (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
          ) : isCurrent ? (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 ring-2 ring-primary/30">
              <span className="text-xs font-bold text-primary">{index + 1}</span>
            </div>
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
              <span className="text-xs font-medium text-muted-foreground">{index + 1}</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1 flex-1">
              <p
                className={cn(
                  "text-sm font-semibold leading-tight",
                  isCompleted ? "text-emerald-800 line-through decoration-emerald-400" : "text-foreground"
                )}
              >
                {node.title}
              </p>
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

      {/* Expanded detail */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-border/60 pt-4 animate-fade-in">
          {/* Description */}
          <p className="text-sm text-foreground leading-relaxed">{node.description}</p>

          {/* Required documents */}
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

          {/* Fees */}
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

          {/* Deadline */}
          {node.deadline && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800">
              <Calendar className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Deadline: </span>
                {node.deadline}
              </div>
            </div>
          )}

          {/* Institution card — rich operational intelligence */}
          {(node.institution || node.officeAddress || node.phoneNumber) && (
            <InstitutionCard
              institutionKey={institutionKey}
              preferredCounty={preferredCounty}
              onCountyChange={onCountyChange}
              name={node.institution ?? ""}
              location={node.officeAddress ?? undefined}
              openHours={node.officeHours ?? undefined}
              domain={node.domain ?? undefined}
              trafficLevel={
                // Derive traffic from time estimate: quick = low, long = high
                node.timeEstimate?.match(/1[5-9]\s*min|[2-9]\d\s*min|hour/i)
                  ? "moderate"
                  : node.timeEstimate?.match(/\d+\s*day|week/i)
                  ? "high"
                  : "low"
              }
              bestTimeToVisit={
                // Use explicit best-time from node data if available, else derive
                node.bestTimeToVisit ?? undefined
              }
              peakHours={
                // Derive peak hours hint from office hours if available
                node.officeHours?.match(/8:00\s*AM/i)
                  ? "11:00 AM – 2:00 PM"
                  : undefined
              }
              avgWaitMinutes={
                // Parse wait from timeEstimate string
                (() => {
                  const m = node.timeEstimate?.match(/(\d+)\s*min/);
                  return m ? parseInt(m[1], 10) : undefined;
                })()
              }
              contact={node.phoneNumber ? {
                phone: node.phoneNumber,
                website: node.website ?? undefined,
                tollFree: node.phoneNumber?.startsWith("0800") ?? false,
              } : undefined}
              services={node.requiredDocuments?.slice(0, 3) ?? []}
              insights={
                node.timeEstimate ? [
                  { label: "Est. Duration", value: node.timeEstimate, icon: "timer" as const },
                  ...(node.fees ? [{ label: "Fee", value: node.fees, icon: "zap" as const }] : []),
                ] : []
              }
            />
          )}

          {/* Common failure modes */}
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

          {/* Tips */}
          {node.tips?.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 text-accent-500" />
                Tips
              </h4>
              <ul className="space-y-1">
                {node.tips.map((tip: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <span className="shrink-0 mt-1 h-1.5 w-1.5 rounded-full bg-accent-400" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Official forms referenced by this step */}
          {nodeForms.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Forms you'll encounter
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {nodeForms.map((form) => (
                  <OfficialFormCard key={form.formCode} form={form} />
                ))}
              </div>
            </div>
          )}

          {/* Official service handoff -- the unambiguous "leaving HAKI" moment */}
          {showHandoff && (
            <OfficialServiceHandoffCard
              serviceName={node.institution ?? "the official service"}
              serviceUrl={handoffUrl!}
              whatYouWillDoThere={`Complete "${node.title}" directly on ${node.institution ?? "the official government portal"}. HAKI does not submit this for you.`}
            />
          )}

          {/* Provenance */}
          <div className="pt-1">
            <ProvenanceChip
              tier={(node.verificationTier ?? "verified") as VerificationTier}
              sourceName={node.sourceName ?? undefined}
              sourceUrl={node.sourceUrl ?? undefined}
              lastVerifiedAt={node.lastVerifiedAt}
            />
          </div>

          {/* Complete action button + Report Blocked */}
          {!isPreview && !isCompleted && (
            <div className="flex gap-2">
              <Button
                className="flex-1 gap-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl"
                onClick={onComplete}
                disabled={isCompletingThis}
              >
                {isCompletingThis ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Mark complete
              </Button>
              <Button
                variant="outline"
                className="gap-1.5 border-orange-200 text-orange-600 hover:bg-orange-50 rounded-xl text-xs px-3"
                onClick={onReportBlocked}
                title="I tried but got blocked"
              >
                <XCircle className="h-4 w-4" />
                Blocked?
              </Button>
            </div>
          )}

          {/* Report / feedback */}
          <button
            onClick={() => onFeedback()}
            className="text-xs text-muted-foreground hover:text-foreground transition-smooth flex items-center gap-1 mt-1"
          >
            <AlertCircle className="h-3 w-3" />
            Report an issue with this step
          </button>
        </div>
      )}
    </div>
  );
}
