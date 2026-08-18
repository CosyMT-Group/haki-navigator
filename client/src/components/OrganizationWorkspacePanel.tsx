/**
 * OrganizationWorkspacePanel — real business-owner workspace.
 *
 * MASTER/10 autonomous build sequence, Stage: newly-discovered production
 * issue remediation (option c, approved 2026-08-18). This component
 * previously rendered a fully hardcoded 858-line, 12-tab admin panel with
 * fabricated Muthokonjo-branded branches/staff/notices, a fake live API
 * key, and a fake "saved to the HAKI Knowledge Graph" success toast for
 * every organization — regardless of which real business the viewer
 * actually owned. Zero tRPC calls existed anywhere in the previous version.
 *
 * This version only offers what the platform can actually back for real:
 * - Real ownership resolution via businesses.getMyBusinessDashboard (scoped
 *   server-side to the authenticated user's claimed business — never
 *   trusts a client-supplied ID).
 * - Read-only profile summary and offering/feedback/inquiry counts.
 * - A real Reviews & Feedback tab backed by businesses.respondToFeedback.
 *
 * Branches, team/role management, notice publishing, document/verification
 * workflow, API/webhook integrations, billing, and audit history have no
 * backend anywhere in this codebase yet (confirmed — server/routers/businesses.ts
 * has no such procedures). They are intentionally not offered here rather
 * than shown as decorative, non-functional tabs. Building them for real is
 * tracked as separate, individually-scoped future work.
 */
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Briefcase,
  ShieldCheck,
  Lock,
  Globe,
  BarChart3,
  MessageSquare,
  Star,
  Send,
  Loader2,
  Mail,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { trpc } from "@/lib/trpc";

interface OrganizationWorkspacePanelProps {
  profile: any;
  onAskHaki?: (query: string) => void;
  onNavigateTab?: (tab: string) => void;
  onOpenClaimModal?: () => void;
}

export function OrganizationWorkspacePanel({
  profile,
  onNavigateTab,
  onOpenClaimModal,
}: OrganizationWorkspacePanelProps) {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [activeSubTab, setActiveSubTab] = useState<"overview" | "reviews">("overview");
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const { data: dashboard, isLoading, error } = trpc.businesses.getMyBusinessDashboard.useQuery();

  const respondMutation = trpc.businesses.respondToFeedback.useMutation({
    onSuccess: (_result, variables) => {
      toast({ title: "Response published", description: "Your reply has been saved." });
      setReplyDrafts((prev) => {
        const next = { ...prev };
        delete next[variables.feedbackId];
        return next;
      });
      utils.businesses.getMyBusinessDashboard.invalidate();
    },
    onError: (err) => {
      toast({ title: "Could not send response", description: err.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <Card className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400" />
      </Card>
    );
  }

  // Real ownership check — no demo bypass. A user with no claimed business,
  // or whose claimed business isn't the one being viewed, gets a genuine
  // locked state directing them to the real claim flow.
  const ownsThisProfile = !error && dashboard?.profile && profile?.slug && dashboard.profile.slug === profile.slug;

  if (!ownsThisProfile) {
    return (
      <Card className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-5 shadow-xs">
        <div className="w-16 h-16 rounded-full bg-slate-900 text-white flex items-center justify-center mx-auto shadow-md">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2 max-w-md mx-auto">
          <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-xs font-bold px-3 py-1 rounded-full">
            Restricted Access
          </Badge>
          <h3 className="text-xl font-black text-slate-900 font-display">Organization Workspace</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            This workspace is only available to a verified owner of <strong className="text-slate-900">{profile?.name ?? "this organization"}</strong>.
            {dashboard?.profile ? " You currently manage a different organization." : " You have not claimed ownership of any organization yet."}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={onOpenClaimModal}
          className="border-slate-200 font-bold text-xs h-10 px-6 rounded-2xl gap-2 text-slate-800 hover:bg-slate-50"
        >
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          Claim or Verify Official Ownership
        </Button>
      </Card>
    );
  }

  const { offerings, feedback, inquiries } = dashboard;

  return (
    <div className="space-y-6">
      {/* WORKSPACE HEADER BAR */}
      <Card className="rounded-3xl border border-slate-200 bg-slate-900 text-white p-6 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-blue-600/30 text-blue-400 border border-blue-500/30 shrink-0">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight">
                  {dashboard.profile.tradingName || dashboard.profile.name} Workspace
                </h2>
                <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                  Verified Owner Access
                </Badge>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Reviews, inquiries, and organization overview for your claimed profile.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => onNavigateTab && onNavigateTab("overview")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold h-9 rounded-xl gap-1.5 px-4 shrink-0"
          >
            <Globe className="w-3.5 h-3.5" /> View Public Profile
          </Button>
        </div>
      </Card>

      {/* SUB-NAVIGATION */}
      <div className="bg-white rounded-3xl border border-slate-200 p-2 shadow-xs flex items-center gap-1">
        {[
          { id: "overview" as const, label: "Overview", icon: BarChart3 },
          { id: "reviews" as const, label: "Reviews & Feedback", icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={cn(
                "px-3.5 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 flex items-center gap-2",
                isActive ? "bg-slate-900 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon className={cn("w-3.5 h-3.5", isActive ? "text-blue-400" : "text-slate-500")} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeSubTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Card className="rounded-3xl border border-slate-200 p-5 bg-white space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Products & Services</span>
              <span className="text-2xl font-black text-slate-900 font-display">{offerings.length}</span>
            </Card>
            <Card className="rounded-3xl border border-slate-200 p-5 bg-white space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Reviews Received</span>
              <span className="text-2xl font-black text-slate-900 font-display">{feedback.length}</span>
            </Card>
            <Card className="rounded-3xl border border-slate-200 p-5 bg-white space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Customer Inquiries</span>
              <span className="text-2xl font-black text-slate-900 font-display">{inquiries.length}</span>
            </Card>
          </div>

          <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Organization Identity & Details</h3>
                <p className="text-xs text-slate-500">Your verified public details as shown on HAKI Navigator.</p>
              </div>
              <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-xs">
                {dashboard.profile.verificationStatus === "verified" ? "Verified Record" : "Unverified"}
              </Badge>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div><dt className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Organization Name</dt><dd className="mt-1 text-slate-800">{dashboard.profile.name}</dd></div>
              {dashboard.profile.contactEmail && <div><dt className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Contact Email</dt><dd className="mt-1 text-slate-800">{dashboard.profile.contactEmail}</dd></div>}
              {dashboard.profile.contactPhone && <div><dt className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Contact Phone</dt><dd className="mt-1 text-slate-800">{dashboard.profile.contactPhone}</dd></div>}
              {dashboard.profile.websiteUrl && <div><dt className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">Website</dt><dd className="mt-1 text-slate-800">{dashboard.profile.websiteUrl}</dd></div>}
            </dl>
            <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
              Editing organization details isn't available yet — this section shows your real, currently on-file information.
            </p>
          </Card>
        </div>
      )}

      {activeSubTab === "reviews" && (
        <div className="space-y-6">
          <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
            <h3 className="text-base font-black text-slate-900 border-b border-slate-100 pb-4">Customer Reviews & Feedback</h3>
            {feedback.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No reviews have been submitted for this organization yet.</p>
            ) : (
              <div className="space-y-4">
                {feedback.map((fb: any) => (
                  <div key={fb.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900">{fb.isAnonymous ? "Anonymous" : fb.authorName || "Customer"}</span>
                        {typeof fb.rating === "number" && (
                          <span className="flex items-center gap-0.5 text-amber-500 text-[10px] font-bold">
                            <Star className="w-3 h-3 fill-amber-400" /> {fb.rating}/5
                          </span>
                        )}
                      </div>
                      <Badge variant="outline" className="text-[9px] font-bold capitalize border-slate-200 text-slate-500">{fb.experienceType}</Badge>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{fb.feedbackText}</p>
                    <div className="pt-2 border-t border-slate-200/60 space-y-2">
                      <Textarea
                        placeholder="Write a public response…"
                        value={replyDrafts[fb.id] ?? ""}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [fb.id]: e.target.value }))}
                        className="text-xs min-h-16 bg-white"
                      />
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          disabled={!replyDrafts[fb.id]?.trim() || respondMutation.isPending}
                          onClick={() => respondMutation.mutate({ feedbackId: fb.id, responseText: replyDrafts[fb.id]!.trim() })}
                          className="h-8 text-[11px] font-bold rounded-lg gap-1.5 bg-slate-900 hover:bg-slate-800"
                        >
                          <Send className="w-3 h-3" /> {respondMutation.isPending ? "Sending…" : "Send response"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="rounded-3xl border border-slate-200 p-6 bg-white space-y-4">
            <h3 className="text-base font-black text-slate-900 border-b border-slate-100 pb-4">Customer Inquiries</h3>
            {inquiries.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No inquiries have been submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq: any) => (
                  <div key={inq.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">{inq.senderName}</span>
                      <Badge variant="outline" className="text-[9px] font-bold capitalize border-slate-200 text-slate-500">{inq.status}</Badge>
                    </div>
                    {inq.subject && <p className="text-[11px] font-bold text-slate-600">{inq.subject}</p>}
                    <p className="text-xs text-slate-700">{inq.message}</p>
                    <div className="flex items-center gap-3 pt-1 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{inq.senderEmail}</span>
                      {inq.senderPhone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{inq.senderPhone}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
