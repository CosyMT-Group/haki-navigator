import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
  ExternalLink,
  BookMarked,
  ScrollText,
  Trash2,
  RefreshCw,
  CalendarClock,
  TrendingUp,
  Eye,
  MousePointerClick,
  Lock,
  Sparkles,
} from "lucide-react";
import { Link } from "wouter";
import { ECOSYSTEMS, normalizeEcosystemKey } from "@/lib/ecosystemIntelligence";

type ProvenanceContentType = "profile" | "offering" | "location" | "document";
// Must match SECONDARY_INDUSTRIES_LIMIT in server/routers/businesses.ts.
const SECONDARY_INDUSTRIES_LIMIT_CLIENT = 4;
// Must match REQUIREMENT_TYPES in server/routers/businesses.ts.
const REQUIREMENT_TYPES = ["document", "identity", "qualification", "age", "location", "membership", "payment", "approval", "consent", "certification", "previous_action", "other"] as const;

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
  const { data, isLoading, isError, refetch } = trpc.businesses.getMyBusinessDashboard.useQuery();
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [inquiryReplyDrafts, setInquiryReplyDrafts] = useState<Record<number, string>>({});
  const [provenanceForm, setProvenanceForm] = useState<{ contentType: ProvenanceContentType; contentId: string; sourceName: string; sourceUrl: string; notes: string }>({
    contentType: "profile",
    contentId: "",
    sourceName: "",
    sourceUrl: "",
    notes: "",
  });

  const [secondaryIndustryDraft, setSecondaryIndustryDraft] = useState<string[] | null>(null);
  const updateSecondaryIndustriesMutation = trpc.businesses.updateSecondaryIndustries.useMutation({
    onSuccess: () => {
      toast({ title: "Industries updated", description: "Your organization is now discoverable under these industries too." });
      setSecondaryIndustryDraft(null);
      utils.businesses.getMyBusinessDashboard.invalidate();
    },
    onError: (err) => {
      toast({ title: "Could not update industries", description: err.message, variant: "destructive" });
    },
  });

  const [jurisdictionDraft, setJurisdictionDraft] = useState<{ country: string; region: string; currency: string } | null>(null);
  const updateJurisdictionMutation = trpc.businesses.updateOrganizationJurisdiction.useMutation({
    onSuccess: () => {
      toast({ title: "Location updated", description: "Your organization's country and currency are now on file." });
      setJurisdictionDraft(null);
      utils.businesses.getMyBusinessDashboard.invalidate();
    },
    onError: (err) => {
      toast({ title: "Could not update location", description: err.message, variant: "destructive" });
    },
  });

  const [requirementOfferingId, setRequirementOfferingId] = useState<string>("");
  const [requirementForm, setRequirementForm] = useState({
    jurisdictionCode: "KE",
    channel: "all",
    requirementType: "document" as (typeof REQUIREMENT_TYPES)[number],
    title: "",
    description: "",
    isOptional: false,
  });
  const myRequirementsQuery = trpc.businesses.listMyOfferingRequirements.useQuery(
    { offeringId: Number(requirementOfferingId) },
    { enabled: Boolean(requirementOfferingId) }
  );
  const upsertRequirementMutation = trpc.businesses.upsertOfferingRequirement.useMutation({
    onSuccess: () => {
      toast({ title: "Requirement added", description: "It now appears on your public profile for this jurisdiction and channel." });
      setRequirementForm({ jurisdictionCode: "KE", channel: "all", requirementType: "document", title: "", description: "", isOptional: false });
      utils.businesses.listMyOfferingRequirements.invalidate({ offeringId: Number(requirementOfferingId) });
      utils.businesses.getApplicableRequirements.invalidate();
    },
    onError: (err) => {
      toast({ title: "Could not add requirement", description: err.message, variant: "destructive" });
    },
  });
  const removeRequirementMutation = trpc.businesses.setOfferingRequirementActive.useMutation({
    onSuccess: () => {
      utils.businesses.listMyOfferingRequirements.invalidate({ offeringId: Number(requirementOfferingId) });
      utils.businesses.getApplicableRequirements.invalidate();
    },
  });

  const attachProvenanceMutation = trpc.businesses.attachContentProvenance.useMutation({
    onSuccess: () => {
      toast({ title: "Source added", description: "The citation is now visible on your public profile." });
      setProvenanceForm({ contentType: "profile", contentId: "", sourceName: "", sourceUrl: "", notes: "" });
      utils.businesses.getMyBusinessDashboard.invalidate();
      utils.businesses.getContentProvenance.invalidate();
    },
    onError: (err) => {
      toast({ title: "Could not add source", description: err.message, variant: "destructive" });
    },
  });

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

  const respondToInquiryMutation = trpc.businesses.respondToInquiry.useMutation({
    onSuccess: (_result, variables) => {
      toast({ title: "Reply sent", description: "The customer can see your response." });
      setInquiryReplyDrafts((prev) => {
        const next = { ...prev };
        delete next[variables.inquiryId];
        return next;
      });
      utils.businesses.getMyBusinessDashboard.invalidate();
    },
    onError: (err) => {
      toast({ title: "Could not send reply", description: err.message, variant: "destructive" });
    },
  });

  const entitlementsQuery = trpc.organizations.getMyEntitlements.useQuery();
  const engagementQuery = trpc.ops.getOrganizationEngagementIntelligence.useQuery();
  const demandQuery = trpc.ops.getOrganizationDemandIntelligence.useQuery();

  // Events are declared here (unconditionally, before the loading/error/
  // no-data early returns below) for the same reason every other hook in
  // this file is -- `enabled` gates the query itself rather than skipping
  // the hook call, since the real profile.id doesn't exist until `data`
  // resolves. Submitted events start invisible everywhere (moderationStatus
  // "pending") until an admin approves them on /admin/events -- this list
  // is how a submitter can see that real status instead of wondering
  // whether their submission went anywhere.
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const emptyEventForm = {
    title: "", description: "", eventType: "summit", scheduledStart: "", scheduledEnd: "",
    venueName: "", venueAddress: "", county: "", isVirtual: false, virtualLink: "",
    registrationUrl: "", contactEmail: "", contactPhone: "",
  };
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const myEventsQuery = trpc.businessEvents.listMySubmissions.useQuery(
    { businessProfileId: data?.profile?.id ?? -1 },
    { enabled: !!data?.profile?.id }
  );
  const submitEventMutation = trpc.businessEvents.submit.useMutation({
    onSuccess: () => {
      toast({ title: "Event submitted for review", description: "It will appear publicly once an admin approves it." });
      setEventForm(emptyEventForm);
      setEventDialogOpen(false);
      utils.businessEvents.listMySubmissions.invalidate({ businessProfileId: data?.profile?.id ?? -1 });
    },
    onError: (err) => {
      toast({ title: "Could not submit event", description: err.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 animate-pulse">
        <div className="h-16 bg-muted rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 bg-muted rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-64 bg-muted rounded-2xl" />
          <div className="h-64 bg-muted rounded-2xl" />
        </div>
      </div>
    );
  }

  // A genuine query failure was previously indistinguishable from "you
  // don't have a claimed business" -- both fell through to the same !data
  // branch, which would incorrectly tell an actual verified business owner
  // they'd never claimed a profile if the request simply failed.
  if (isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
          <AlertCircle className="w-10 h-10 text-destructive" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Couldn't load your dashboard</h1>
          <p className="text-muted-foreground">This is a connection problem, not a sign your business profile is missing.</p>
        </div>
        <Button onClick={() => refetch()} className="h-12 px-8 font-black uppercase tracking-wider gap-2">
          <RefreshCw className="w-4 h-4" /> Try again
        </Button>
      </div>
    );
  }

  if (!data) {
    return (

        <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto">
            <Store className="w-10 h-10 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Claim Your Business</h1>
            <p className="text-muted-foreground">You don't have a claimed business profile yet. Verified businesses can manage their profile and respond to feedback.</p>
          </div>
          <Link href="/directory">
            <Button className="h-12 px-8 font-black uppercase tracking-wider">
              Browse Directory to Claim
            </Button>
          </Link>
        </div>

    );
  }

  const { profile, offerings, locations, documents, feedback, inquiries, provenance } = data;
  const isVerified = profile.claimStatus === "verified";

  const primaryEcosystemKey = normalizeEcosystemKey(profile.category) ?? normalizeEcosystemKey(profile.subcategory ?? undefined) ?? normalizeEcosystemKey(profile.industry ?? undefined);
  const savedSecondaryIndustries: string[] = Array.isArray((profile as any).secondaryIndustries) ? (profile as any).secondaryIndustries : [];
  const selectedSecondaryIndustries = secondaryIndustryDraft ?? savedSecondaryIndustries;
  const toggleSecondaryIndustry = (key: string) => {
    const current = secondaryIndustryDraft ?? savedSecondaryIndustries;
    setSecondaryIndustryDraft(
      current.includes(key) ? current.filter((k) => k !== key) : [...current, key]
    );
  };
  const secondaryIndustriesDirty = secondaryIndustryDraft !== null &&
    JSON.stringify([...secondaryIndustryDraft].sort()) !== JSON.stringify([...savedSecondaryIndustries].sort());

  const savedJurisdiction = { country: profile.country ?? "Kenya", region: profile.region ?? "", currency: (profile as any).currency ?? "KES" };
  const jurisdictionValues = jurisdictionDraft ?? savedJurisdiction;
  const jurisdictionDirty = jurisdictionDraft !== null &&
    (jurisdictionDraft.country !== savedJurisdiction.country || jurisdictionDraft.region !== savedJurisdiction.region || jurisdictionDraft.currency !== savedJurisdiction.currency);

  const provenanceContentOptions: Array<{ id: number; label: string }> =
    provenanceForm.contentType === "offering" ? offerings.map((o) => ({ id: o.id, label: o.offeringName })) :
    provenanceForm.contentType === "location" ? locations.map((l) => ({ id: l.id, label: l.locationName })) :
    provenanceForm.contentType === "document" ? documents.map((d) => ({ id: d.id, label: d.title })) :
    [];

  const submitProvenance = () => {
    if (!provenanceForm.sourceName.trim() || !provenanceForm.sourceUrl.trim()) return;
    attachProvenanceMutation.mutate({
      businessProfileId: profile.id,
      contentType: provenanceForm.contentType,
      contentId: provenanceForm.contentId ? Number(provenanceForm.contentId) : undefined,
      sourceName: provenanceForm.sourceName.trim(),
      sourceUrl: provenanceForm.sourceUrl.trim(),
      notes: provenanceForm.notes.trim() || undefined,
    });
  };

  return (

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-600 text-white font-black uppercase tracking-wider">
                {profile.claimStatus}
              </Badge>
              {profile.claimStatus === 'verified' && (
                <Badge className="bg-emerald-600 text-white font-black uppercase tracking-wider">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
                </Badge>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-none">{profile.name}</h1>
            <p className="text-muted-foreground font-bold uppercase text-xs tracking-widest flex items-center gap-2">
              <Store className="w-4 h-4" /> {profile.category} • {profile.area}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/business/intelligence">
              {/* Deliberately high-contrast/dark rather than the brand-green
                  primary -- distinguishes the Intelligence Console CTA from
                  ordinary in-page actions. foreground/background instead of
                  fixed slate so it still inverts correctly in dark mode. */}
              <Button className="font-black uppercase tracking-wider bg-foreground hover:bg-foreground/90 text-background">
                <ShieldCheck className="w-4 h-4 mr-2" /> View Organization Intelligence
              </Button>
            </Link>
            <Link href="/organizations/edit">
              <Button variant="outline" className="font-black uppercase tracking-wider">
                <Settings className="w-4 h-4 mr-2" /> Edit Profile
              </Button>
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground">Total Feedback</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">{feedback.length}</div>
            </CardContent>
          </Card>
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground">Inquiries</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">{inquiries.length}</div>
            </CardContent>
          </Card>
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground">Services</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">{offerings.length}</div>
            </CardContent>
          </Card>
          <Card className="border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground">Verification</CardTitle>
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
                  <div className="p-8 text-center bg-muted rounded-2xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                    No feedback received yet
                  </div>
                ) : (
                  feedback.map((f) => (
                    <Card key={f.id} className="border-border shadow-none overflow-hidden">
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge className={
                              f.experienceType === 'positive' ? 'bg-emerald-100 text-emerald-700' :
                              f.experienceType === 'negative' ? 'bg-rose-100 text-rose-700' :
                              'bg-muted text-muted-foreground'
                            }>
                              {f.experienceType}
                            </Badge>
                            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                              {f.submittedAt ? new Date(f.submittedAt).toLocaleDateString() : 'N/A'}
                            </span>
                          </div>
                          {f.isAnonymous && <Badge variant="secondary" className="text-[10px] uppercase">Anonymous</Badge>}
                        </div>
                        <p className="text-foreground font-medium">{f.feedbackText}</p>
                        <div className="pt-4 border-t border-border space-y-2">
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
                  <div className="p-8 text-center bg-muted rounded-2xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                    No inquiries received yet
                  </div>
                ) : (
                  inquiries.map((inq: any) => (
                    <Card key={inq.id} className="border-border shadow-none overflow-hidden">
                      <CardContent className="p-6 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black text-foreground">{inq.senderName}</span>
                          <Badge variant="outline" className="text-[9px] font-bold uppercase capitalize border-border text-muted-foreground">{inq.status}</Badge>
                        </div>
                        {inq.subject && <p className="text-xs font-bold text-muted-foreground">{inq.subject}</p>}
                        <p className="text-sm text-foreground">{inq.message}</p>
                        <div className="flex items-center gap-3 pt-1 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{inq.senderEmail}</span>
                          {inq.senderPhone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{inq.senderPhone}</span>}
                        </div>
                        {inq.response ? (
                          <div className="pt-3 border-t border-border">
                            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Your reply{inq.respondedAt ? ` · ${new Date(inq.respondedAt).toLocaleDateString()}` : ""}</p>
                            <p className="mt-1 text-sm text-foreground">{inq.response}</p>
                          </div>
                        ) : (
                          <div className="pt-3 border-t border-border space-y-2">
                            <Textarea
                              placeholder="Write a reply…"
                              value={inquiryReplyDrafts[inq.id] ?? ""}
                              onChange={(e) => setInquiryReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))}
                              className="text-xs min-h-16"
                            />
                            <div className="flex justify-end">
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={!inquiryReplyDrafts[inq.id]?.trim() || respondToInquiryMutation.isPending}
                                onClick={() => respondToInquiryMutation.mutate({ inquiryId: inq.id, response: inquiryReplyDrafts[inq.id]!.trim() })}
                                className="font-black uppercase text-[10px] tracking-widest"
                              >
                                <Send className="w-3 h-3 mr-2" /> {respondToInquiryMutation.isPending ? "Sending…" : "Respond"}
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black uppercase tracking-tight">Performance</h2>
                <Badge variant="outline" className="font-black uppercase">Private</Badge>
              </div>
              {engagementQuery.data?.dataStatus === "unavailable" && demandQuery.data?.dataStatus === "unavailable" ? (
                <div className="p-8 text-center bg-muted rounded-2xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                  No activity recorded yet
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Card className="border-border shadow-none">
                    <CardContent className="p-5 space-y-1">
                      <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground"><Eye className="w-3.5 h-3.5" />Profile Views</span>
                      <div className="text-2xl font-black">{engagementQuery.data?.totals?.businessViewed ?? 0}</div>
                    </CardContent>
                  </Card>
                  <Card className="border-border shadow-none">
                    <CardContent className="p-5 space-y-1">
                      <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground"><MousePointerClick className="w-3.5 h-3.5" />Contact Clicks</span>
                      <div className="text-2xl font-black">{engagementQuery.data?.totals?.contactClicked ?? 0}</div>
                    </CardContent>
                  </Card>
                  <Card className="border-border shadow-none">
                    <CardContent className="p-5 space-y-1">
                      <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground"><TrendingUp className="w-3.5 h-3.5" />Category Searches (90d)</span>
                      <div className="text-2xl font-black">{demandQuery.data?.totalSearches ?? 0}</div>
                    </CardContent>
                  </Card>
                </div>
              )}
              {entitlementsQuery.data?.effectivePlanSlug === "starter" && (
                <div className="flex items-center gap-2 p-4 rounded-xl border border-dashed border-border bg-muted/50 text-xs text-muted-foreground">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Daily trends, county breakdown, and top search queries are available on <span className="font-bold text-foreground">Professional</span> and above. <Link href="/pricing" className="font-black text-primary underline">View plans</Link></span>
                </div>
              )}
              {(engagementQuery.data?.detailLevel === "full" || demandQuery.data?.detailLevel === "full") && (
                <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs text-emerald-800">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Full analytics unlocked — top search queries: {demandQuery.data?.topQueries?.length ? demandQuery.data.topQueries.slice(0, 3).map((q: any) => q.query).join(", ") : "none recorded yet"}.</span>
                </div>
              )}
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black uppercase tracking-tight">Evidence & Sources</h2>
                <Badge variant="outline" className="font-black uppercase">Public</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Citations you add here appear on your public profile's "Evidence & sources" tab, and can be verified by the HAKI team.</p>
              <div className="space-y-3">
                {provenance.length === 0 ? (
                  <div className="p-8 text-center bg-muted rounded-2xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                    No sources added yet
                  </div>
                ) : (
                  provenance.map((p) => (
                    <Card key={p.id} className="border-border shadow-none">
                      <CardContent className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[9px] uppercase text-muted-foreground">{p.contentType}</Badge>
                            <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="truncate text-sm font-bold text-primary hover:underline flex items-center gap-1">
                              {p.sourceName}<ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </div>
                          {p.notes && <p className="text-xs text-muted-foreground mt-1">{p.notes}</p>}
                        </div>
                        <Badge className={p.verificationStatus === "verified" ? "bg-emerald-100 text-emerald-700 shrink-0" : p.verificationStatus === "disputed" ? "bg-rose-100 text-rose-700 shrink-0" : "bg-muted text-muted-foreground shrink-0"}>
                          {p.verificationStatus}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
              <Card className="border-border shadow-none">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-muted-foreground">
                    <BookMarked className="w-3.5 h-3.5" /> Add a source
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Select
                      value={provenanceForm.contentType}
                      onValueChange={(value) => setProvenanceForm((prev) => ({ ...prev, contentType: value as ProvenanceContentType, contentId: "" }))}
                    >
                      <SelectTrigger className="text-xs"><SelectValue placeholder="What is this source about?" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="profile">Organization profile</SelectItem>
                        <SelectItem value="offering">A specific service/product</SelectItem>
                        <SelectItem value="location">A specific location</SelectItem>
                        <SelectItem value="document">A specific document</SelectItem>
                      </SelectContent>
                    </Select>
                    {provenanceContentOptions.length > 0 && (
                      <Select value={provenanceForm.contentId} onValueChange={(value) => setProvenanceForm((prev) => ({ ...prev, contentId: value }))}>
                        <SelectTrigger className="text-xs"><SelectValue placeholder="Which one?" /></SelectTrigger>
                        <SelectContent>
                          {provenanceContentOptions.map((opt) => (
                            <SelectItem key={opt.id} value={String(opt.id)}>{opt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                  <Input
                    placeholder="Source name (e.g. Official website, CBK license register)"
                    value={provenanceForm.sourceName}
                    onChange={(e) => setProvenanceForm((prev) => ({ ...prev, sourceName: e.target.value }))}
                    className="text-xs"
                  />
                  <Input
                    placeholder="Source URL (https://...)"
                    value={provenanceForm.sourceUrl}
                    onChange={(e) => setProvenanceForm((prev) => ({ ...prev, sourceUrl: e.target.value }))}
                    className="text-xs"
                  />
                  <Textarea
                    placeholder="Notes (optional)"
                    value={provenanceForm.notes}
                    onChange={(e) => setProvenanceForm((prev) => ({ ...prev, notes: e.target.value }))}
                    className="text-xs min-h-14"
                  />
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      disabled={!provenanceForm.sourceName.trim() || !provenanceForm.sourceUrl.trim() || attachProvenanceMutation.isPending}
                      onClick={submitProvenance}
                      className="font-black uppercase text-[10px] tracking-widest"
                    >
                      {attachProvenanceMutation.isPending ? "Adding…" : "Add source"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black uppercase tracking-tight">Requirements</h2>
                <Badge variant="outline" className="font-black uppercase">Public</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Set what's required for a service — and specify a different jurisdiction or channel when the requirements genuinely differ.</p>
              <Select value={requirementOfferingId} onValueChange={setRequirementOfferingId}>
                <SelectTrigger className="text-xs"><SelectValue placeholder="Choose a service to set requirements for" /></SelectTrigger>
                <SelectContent>
                  {offerings.map((o) => <SelectItem key={o.id} value={String(o.id)}>{o.offeringName}</SelectItem>)}
                </SelectContent>
              </Select>

              {requirementOfferingId && (
                <>
                  <div className="space-y-2">
                    {(myRequirementsQuery.data ?? []).length === 0 ? (
                      <div className="p-6 text-center bg-muted rounded-2xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                        No requirements set for this service yet
                      </div>
                    ) : (
                      (myRequirementsQuery.data ?? []).map((r) => (
                        <Card key={r.id} className={cn("border-border shadow-none", !r.isActive && "opacity-40")}>
                          <CardContent className="p-4 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge variant="outline" className="text-[9px] uppercase text-muted-foreground">{r.requirementType}</Badge>
                                <Badge variant="outline" className="text-[9px] uppercase text-muted-foreground">{r.jurisdictionCode}</Badge>
                                <Badge variant="outline" className="text-[9px] uppercase text-muted-foreground">{r.channel}</Badge>
                                {r.isOptional && <Badge variant="outline" className="text-[9px] uppercase text-amber-600">Optional</Badge>}
                              </div>
                              <p className="text-sm font-bold text-foreground mt-1">{r.title}</p>
                            </div>
                            {r.isActive && (
                              <Button variant="ghost" size="icon-sm" className="shrink-0" onClick={() => removeRequirementMutation.mutate({ requirementId: r.id, isActive: false })} aria-label={`Remove requirement: ${r.title}`}>
                                <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                              </Button>
                            )}
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>

                  <Card className="border-border shadow-none">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-muted-foreground">
                        <ScrollText className="w-3.5 h-3.5" /> Add a requirement
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <Select value={requirementForm.requirementType} onValueChange={(value) => setRequirementForm((prev) => ({ ...prev, requirementType: value as (typeof REQUIREMENT_TYPES)[number] }))}>
                          <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {REQUIREMENT_TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t.replace("_", " ")}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <Input
                          placeholder="Jurisdiction (e.g. KE, KE-047)"
                          value={requirementForm.jurisdictionCode}
                          onChange={(e) => setRequirementForm((prev) => ({ ...prev, jurisdictionCode: e.target.value }))}
                          className="text-xs"
                        />
                        <Select value={requirementForm.channel} onValueChange={(value) => setRequirementForm((prev) => ({ ...prev, channel: value }))}>
                          <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All channels</SelectItem>
                            <SelectItem value="online">Online</SelectItem>
                            <SelectItem value="in_person">In person</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Input
                        placeholder="Requirement (e.g. Valid national ID)"
                        value={requirementForm.title}
                        onChange={(e) => setRequirementForm((prev) => ({ ...prev, title: e.target.value }))}
                        className="text-xs"
                      />
                      <Textarea
                        placeholder="Additional detail (optional)"
                        value={requirementForm.description}
                        onChange={(e) => setRequirementForm((prev) => ({ ...prev, description: e.target.value }))}
                        className="text-xs min-h-14"
                      />
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input type="checkbox" checked={requirementForm.isOptional} onChange={(e) => setRequirementForm((prev) => ({ ...prev, isOptional: e.target.checked }))} />
                        This requirement is optional
                      </label>
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          disabled={!requirementForm.title.trim() || upsertRequirementMutation.isPending}
                          onClick={() => upsertRequirementMutation.mutate({ offeringId: Number(requirementOfferingId), ...requirementForm })}
                          className="font-black uppercase text-[10px] tracking-widest"
                        >
                          {upsertRequirementMutation.isPending ? "Adding…" : "Add requirement"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </section>
          </div>

          <aside className="space-y-8">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black uppercase tracking-tight">Your Services</h2>
                <Button size="icon" variant="ghost" disabled title="Adding services isn't available yet." className="h-8 w-8 rounded-full bg-muted opacity-60">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-2">
                {offerings.map((o) => (
                  <div key={o.id} className="p-3 bg-card border border-border rounded-xl flex items-center justify-between">
                    <span className="text-xs font-bold">{o.offeringName}</span>
                    <Badge variant="outline" className="text-[10px] uppercase">{o.priceRangeLabel ? `${(profile as any).currency ?? "KES"} ${o.priceRangeLabel}` : 'Quote'}</Badge>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black uppercase tracking-tight">Your Events</h2>
                <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full bg-muted" aria-label="Submit an event">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Submit an event</DialogTitle>
                      <DialogDescription>
                        Real summits, exhibitions, and other events your organization is hosting. Submitted events aren't public yet — the HAKI team reviews each one before it appears under Opportunities.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                      <Input
                        placeholder="Event title"
                        value={eventForm.title}
                        onChange={(e) => setEventForm((prev) => ({ ...prev, title: e.target.value }))}
                        className="text-xs"
                      />
                      <Textarea
                        placeholder="Description (optional)"
                        value={eventForm.description}
                        onChange={(e) => setEventForm((prev) => ({ ...prev, description: e.target.value }))}
                        className="text-xs min-h-16"
                      />
                      <Select value={eventForm.eventType} onValueChange={(value) => setEventForm((prev) => ({ ...prev, eventType: value }))}>
                        <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="summit">Summit</SelectItem>
                          <SelectItem value="exhibition">Exhibition</SelectItem>
                          <SelectItem value="conference">Conference</SelectItem>
                          <SelectItem value="trade_fair">Trade fair</SelectItem>
                          <SelectItem value="workshop">Workshop</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-muted-foreground">Starts</label>
                          <Input
                            type="datetime-local"
                            value={eventForm.scheduledStart}
                            onChange={(e) => setEventForm((prev) => ({ ...prev, scheduledStart: e.target.value }))}
                            className="text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-muted-foreground">Ends (optional)</label>
                          <Input
                            type="datetime-local"
                            value={eventForm.scheduledEnd}
                            onChange={(e) => setEventForm((prev) => ({ ...prev, scheduledEnd: e.target.value }))}
                            className="text-xs"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={eventForm.isVirtual}
                          onChange={(e) => setEventForm((prev) => ({ ...prev, isVirtual: e.target.checked }))}
                        />
                        This is a virtual/online event
                      </label>
                      {eventForm.isVirtual ? (
                        <Input
                          placeholder="Virtual link (https://...)"
                          value={eventForm.virtualLink}
                          onChange={(e) => setEventForm((prev) => ({ ...prev, virtualLink: e.target.value }))}
                          className="text-xs"
                        />
                      ) : (
                        <>
                          <Input
                            placeholder="Venue name"
                            value={eventForm.venueName}
                            onChange={(e) => setEventForm((prev) => ({ ...prev, venueName: e.target.value }))}
                            className="text-xs"
                          />
                          <Input
                            placeholder="Venue address"
                            value={eventForm.venueAddress}
                            onChange={(e) => setEventForm((prev) => ({ ...prev, venueAddress: e.target.value }))}
                            className="text-xs"
                          />
                        </>
                      )}
                      <Input
                        placeholder="County"
                        value={eventForm.county}
                        onChange={(e) => setEventForm((prev) => ({ ...prev, county: e.target.value }))}
                        className="text-xs"
                      />
                      <Input
                        placeholder="Registration URL (optional)"
                        value={eventForm.registrationUrl}
                        onChange={(e) => setEventForm((prev) => ({ ...prev, registrationUrl: e.target.value }))}
                        className="text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Contact email (optional)"
                          value={eventForm.contactEmail}
                          onChange={(e) => setEventForm((prev) => ({ ...prev, contactEmail: e.target.value }))}
                          className="text-xs"
                        />
                        <Input
                          placeholder="Contact phone (optional)"
                          value={eventForm.contactPhone}
                          onChange={(e) => setEventForm((prev) => ({ ...prev, contactPhone: e.target.value }))}
                          className="text-xs"
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          disabled={!eventForm.title.trim() || !eventForm.scheduledStart || submitEventMutation.isPending}
                          onClick={() => submitEventMutation.mutate({
                            businessProfileId: profile.id,
                            title: eventForm.title.trim(),
                            description: eventForm.description.trim() || undefined,
                            eventType: eventForm.eventType as any,
                            scheduledStart: new Date(eventForm.scheduledStart),
                            scheduledEnd: eventForm.scheduledEnd ? new Date(eventForm.scheduledEnd) : undefined,
                            venueName: eventForm.isVirtual ? undefined : (eventForm.venueName.trim() || undefined),
                            venueAddress: eventForm.isVirtual ? undefined : (eventForm.venueAddress.trim() || undefined),
                            county: eventForm.county.trim() || undefined,
                            isVirtual: eventForm.isVirtual,
                            virtualLink: eventForm.isVirtual ? (eventForm.virtualLink.trim() || undefined) : undefined,
                            registrationUrl: eventForm.registrationUrl.trim() || undefined,
                            contactEmail: eventForm.contactEmail.trim() || undefined,
                            contactPhone: eventForm.contactPhone.trim() || undefined,
                          })}
                          className="font-black uppercase text-[10px] tracking-widest"
                        >
                          {submitEventMutation.isPending ? "Submitting…" : "Submit for review"}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="space-y-2">
                {(myEventsQuery.data ?? []).length === 0 ? (
                  <div className="p-6 text-center bg-muted rounded-2xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                    No events submitted yet
                  </div>
                ) : (
                  (myEventsQuery.data ?? []).map((ev: any) => (
                    <div key={ev.id} className="p-3 bg-card border border-border rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{ev.title}</span>
                        <Badge className={cn(
                          "text-[9px] uppercase shrink-0",
                          ev.moderationStatus === "approved" ? "bg-emerald-100 text-emerald-700" :
                          ev.moderationStatus === "rejected" ? "bg-rose-100 text-rose-700" :
                          "bg-amber-100 text-amber-700"
                        )}>
                          {ev.moderationStatus === "approved" ? "Live" : ev.moderationStatus === "rejected" ? "Rejected" : "Awaiting review"}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        {new Date(ev.scheduledStart).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                      {ev.moderationStatus === "rejected" && ev.moderationNotes && (
                        <p className="text-[10px] text-rose-700 bg-rose-50 rounded-lg px-2 py-1">{ev.moderationNotes}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-sm font-black uppercase tracking-tight">Industries</h2>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Beyond your primary industry, select any others your organization genuinely operates in. This makes you discoverable when people browse those ecosystems too — up to {SECONDARY_INDUSTRIES_LIMIT_CLIENT}.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ECOSYSTEMS.filter((eco) => eco.key !== primaryEcosystemKey).map((eco) => {
                  const isSelected = selectedSecondaryIndustries.includes(eco.key);
                  const disableAdd = !isSelected && selectedSecondaryIndustries.length >= SECONDARY_INDUSTRIES_LIMIT_CLIENT;
                  return (
                    <button
                      key={eco.key}
                      type="button"
                      disabled={disableAdd}
                      onClick={() => toggleSecondaryIndustry(eco.key)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[10px] font-bold transition-colors",
                        isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-foreground/30",
                        disableAdd && "opacity-40"
                      )}
                    >
                      {eco.name}
                    </button>
                  );
                })}
              </div>
              {secondaryIndustriesDirty && (
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setSecondaryIndustryDraft(null)} className="text-[10px] font-black uppercase">Cancel</Button>
                  <Button
                    size="sm"
                    disabled={updateSecondaryIndustriesMutation.isPending}
                    onClick={() => updateSecondaryIndustriesMutation.mutate({ businessProfileId: profile.id, secondaryIndustries: selectedSecondaryIndustries })}
                    className="text-[10px] font-black uppercase"
                  >
                    {updateSecondaryIndustriesMutation.isPending ? "Saving…" : "Save industries"}
                  </Button>
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-sm font-black uppercase tracking-tight">Location & Currency</h2>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Kenya and KES are HAKI's defaults, not a requirement — set your organization's real country and currency here.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Country"
                  value={jurisdictionValues.country}
                  onChange={(e) => setJurisdictionDraft({ ...jurisdictionValues, country: e.target.value })}
                  className="text-xs"
                />
                <Input
                  placeholder="Region (optional)"
                  value={jurisdictionValues.region}
                  onChange={(e) => setJurisdictionDraft({ ...jurisdictionValues, region: e.target.value })}
                  className="text-xs"
                />
              </div>
              <Input
                placeholder="Currency code (e.g. KES, USD, ZAR)"
                value={jurisdictionValues.currency}
                onChange={(e) => setJurisdictionDraft({ ...jurisdictionValues, currency: e.target.value.toUpperCase() })}
                maxLength={3}
                className="text-xs w-32"
              />
              {jurisdictionDirty && (
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setJurisdictionDraft(null)} className="text-[10px] font-black uppercase">Cancel</Button>
                  <Button
                    size="sm"
                    disabled={updateJurisdictionMutation.isPending || !/^[A-Z]{3}$/.test(jurisdictionValues.currency)}
                    onClick={() => updateJurisdictionMutation.mutate({ businessProfileId: profile.id, country: jurisdictionValues.country, region: jurisdictionValues.region || undefined, currency: jurisdictionValues.currency })}
                    className="text-[10px] font-black uppercase"
                  >
                    {updateJurisdictionMutation.isPending ? "Saving…" : "Save location"}
                  </Button>
                </div>
              )}
            </section>

            {/* Recolored to match this page's own verified=emerald/pending=amber
                convention (see the Verification stat card above) instead of
                an unrelated blue -- same concept, one color language. */}
            <section className={cn(
              "p-6 border rounded-3xl space-y-4",
              isVerified ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100"
            )}>
              <div className="flex items-start gap-3">
                <AlertCircle className={cn("w-5 h-5 shrink-0", isVerified ? "text-emerald-600" : "text-amber-600")} />
                <div className="space-y-1">
                  <h3 className={cn("text-xs font-black uppercase tracking-tight", isVerified ? "text-emerald-900" : "text-amber-900")}>Verification Status</h3>
                  <p className={cn("text-[10px] leading-relaxed font-medium", isVerified ? "text-emerald-800" : "text-amber-800")}>
                    Your profile is currently {isVerified ? 'verified' : 'pending verification'}. Verified profiles appear higher in search results.
                  </p>
                </div>
              </div>
              {!isVerified && (
                <p className="text-[10px] text-amber-900 bg-amber-100/60 rounded-xl p-3 leading-relaxed font-medium">
                  Verification is reviewed by the HAKI team — there's no self-service action to complete it yourself yet. Your claim is on file and will be reviewed.
                </p>
              )}
            </section>
          </aside>
        </div>
      </div>

  );
}
