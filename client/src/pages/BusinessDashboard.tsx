import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Store,
  CheckCircle2,
  AlertCircle,
  Settings,
  Plus,
  Send,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Link } from "wouter";

// Canonical Organization Workspace (Phase 1 of the OIC directive's
// architecture reconciliation). Previously HAKI had two competing
// implementations of "the organization's workspace": this live, routed
// page (/business/dashboard, linked from the public profile) with three
// dead buttons (no onClick anywhere), and OrganizationWorkspacePanel.tsx
// (orphaned, but with a real working feedback-response mutation). This
// page is now the single canonical workspace — the real respond
// capability and real inquiries data have been reconnected here, and
// OrganizationWorkspacePanel.tsx has been deleted as fully superseded
// (zero remaining references at deletion time). No new backend
// procedures were created — every capability below was already real.
export default function BusinessDashboard() {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.businesses.getMyBusinessDashboard.useQuery();
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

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

  if (isLoading) return <AppLayout><div className="p-8 text-center">Loading dashboard...</div></AppLayout>;

  if (!data) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
            <Store className="w-10 h-10 text-slate-400" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-black uppercase tracking-tight">Claim Your Business</h1>
            <p className="text-slate-500">You don't have a claimed business profile yet. Verified businesses can manage their profile and respond to feedback.</p>
          </div>
          <Link href="/directory">
            <Button className="h-12 px-8 font-black uppercase tracking-wider bg-blue-600">
              Browse Directory to Claim
            </Button>
          </Link>
        </div>
      </AppLayout>
    );
  }

  const { profile, offerings, feedback, inquiries } = data;
  const isVerified = profile.claimStatus === "verified";

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-600 text-white font-black uppercase tracking-wider">
                {profile.claimStatus}
              </Badge>
              {profile.claimStatus === 'verified' && (
                <Badge className="bg-blue-600 text-white font-black uppercase tracking-wider">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
                </Badge>
              )}
            </div>
            <h1 className="text-4xl font-black uppercase tracking-tight leading-none">{profile.name}</h1>
            <p className="text-slate-500 font-bold uppercase text-xs tracking-widest flex items-center gap-2">
              <Store className="w-4 h-4" /> {profile.category} • {profile.area}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/business/intelligence">
              <Button className="font-black uppercase tracking-wider bg-slate-900 hover:bg-slate-800 text-white">
                <ShieldCheck className="w-4 h-4 mr-2" /> View Organization Intelligence
              </Button>
            </Link>
            <Button variant="outline" disabled title="Profile editing isn't available yet — this dashboard shows your real, currently on-file information." className="font-black uppercase tracking-wider opacity-60">
              <Settings className="w-4 h-4 mr-2" /> Edit Profile
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Total Feedback</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">{feedback.length}</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Inquiries</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">{inquiries.length}</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Services</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">{offerings.length}</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Verification</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={cn("text-xl font-black uppercase", isVerified ? "text-emerald-600" : "text-amber-600")}>
                {isVerified ? "Verified" : "Pending"}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black uppercase tracking-tight">Recent Feedback</h2>
                <Badge variant="outline" className="font-black uppercase">Private</Badge>
              </div>
              <div className="space-y-4">
                {feedback.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 font-bold uppercase text-xs">
                    No feedback received yet
                  </div>
                ) : (
                  feedback.map((f) => (
                    <Card key={f.id} className="border-slate-200 shadow-none overflow-hidden">
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge className={
                              f.experienceType === 'positive' ? 'bg-emerald-100 text-emerald-700' :
                              f.experienceType === 'negative' ? 'bg-rose-100 text-rose-700' :
                              'bg-slate-100 text-slate-700'
                            }>
                              {f.experienceType}
                            </Badge>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                              {f.submittedAt ? new Date(f.submittedAt).toLocaleDateString() : 'N/A'}
                            </span>
                          </div>
                          {f.isAnonymous && <Badge variant="secondary" className="text-[10px] uppercase">Anonymous</Badge>}
                        </div>
                        <p className="text-slate-700 font-medium">{f.feedbackText}</p>
                        <div className="pt-4 border-t border-slate-100 space-y-2">
                          <Textarea
                            placeholder="Write a public response…"
                            value={replyDrafts[f.id] ?? ""}
                            onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [f.id]: e.target.value }))}
                            className="text-xs min-h-16"
                          />
                          <div className="flex justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={!replyDrafts[f.id]?.trim() || respondMutation.isPending}
                              onClick={() => respondMutation.mutate({ feedbackId: f.id, responseText: replyDrafts[f.id]!.trim() })}
                              className="font-black uppercase text-[10px] tracking-widest"
                            >
                              <Send className="w-3 h-3 mr-2" /> {respondMutation.isPending ? "Sending…" : "Send response"}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black uppercase tracking-tight">Customer Inquiries</h2>
                <Badge variant="outline" className="font-black uppercase">Private</Badge>
              </div>
              <div className="space-y-4">
                {inquiries.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 font-bold uppercase text-xs">
                    No inquiries received yet
                  </div>
                ) : (
                  inquiries.map((inq: any) => (
                    <Card key={inq.id} className="border-slate-200 shadow-none overflow-hidden">
                      <CardContent className="p-6 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black text-slate-900">{inq.senderName}</span>
                          <Badge variant="outline" className="text-[9px] font-bold uppercase capitalize border-slate-200 text-slate-500">{inq.status}</Badge>
                        </div>
                        {inq.subject && <p className="text-xs font-bold text-slate-600">{inq.subject}</p>}
                        <p className="text-sm text-slate-700">{inq.message}</p>
                        <div className="flex items-center gap-3 pt-1 text-[10px] text-slate-400">
                          <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{inq.senderEmail}</span>
                          {inq.senderPhone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{inq.senderPhone}</span>}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-8">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black uppercase tracking-tight">Your Services</h2>
                <Button size="icon" variant="ghost" disabled title="Adding services isn't available yet." className="h-8 w-8 rounded-full bg-slate-100 opacity-60">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-2">
                {offerings.map((o) => (
                  <div key={o.id} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                    <span className="text-xs font-bold">{o.offeringName}</span>
                    <Badge variant="outline" className="text-[10px] uppercase">{o.priceRangeLabel ? `KSh ${o.priceRangeLabel}` : 'Quote'}</Badge>
                  </div>
                ))}
              </div>
            </section>

            <section className="p-6 bg-blue-50 border border-blue-100 rounded-3xl space-y-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="space-y-1">
                  <h3 className="text-xs font-black uppercase tracking-tight text-blue-900">Verification Status</h3>
                  <p className="text-[10px] text-blue-800 leading-relaxed font-medium">
                    Your profile is currently {isVerified ? 'verified' : 'pending verification'}. Verified profiles appear higher in search results.
                  </p>
                </div>
              </div>
              {!isVerified && (
                <p className="text-[10px] text-blue-900 bg-blue-100/60 rounded-xl p-3 leading-relaxed font-medium">
                  Verification is reviewed by the HAKI team — there's no self-service action to complete it yourself yet. Your claim is on file and will be reviewed.
                </p>
              )}
            </section>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
