import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useRoute, useLocation, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { GuidedParticipationJourney } from "@/components/GuidedParticipationJourney";
import { CipeIdentityVerificationModal } from "@/components/CipeIdentityVerificationModal";
import {
  BookOpen, Building2, Scale, FileText, CheckCircle2, AlertTriangle,
  Sparkles, HelpCircle, Send, MessageSquare, ExternalLink, ShieldCheck, Clock,
  Users, Download, ThumbsUp, ChevronRight, Share2, CornerDownRight, Lightbulb, KeyRound, Fingerprint, Lock,
  RefreshCw
} from "lucide-react";
import { toast } from "sonner";

export default function CipeConsultationDetail() {
  const [, params] = useRoute("/cipe/:slug");
  const slug = params?.slug || "";

  const { data: consultation, isLoading, isError, refetch } = trpc.cipe.getConsultationBySlug.useQuery(
    { slug },
    { enabled: !!slug }
  );

  const { data: discussions, isError: isDiscussionsError, refetch: refetchDiscussions } = trpc.cipe.getDiscussions.useQuery(
    { consultationId: consultation?.id ?? 0 },
    { enabled: !!consultation?.id }
  );

  const { refetch: refetchMemoranda } = trpc.cipe.getMemoranda.useQuery(
    { consultationId: consultation?.id ?? 0 },
    { enabled: !!consultation?.id }
  );

  // Ask HAKI State
  const [askQuestion, setAskQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState<Array<{ role: "user" | "assistant"; content: string; provenance?: any }>>([]);
  const askHakiMutation = trpc.cipe.askHakiCipeAssistant.useMutation();

  const handleAskHaki = (e: React.FormEvent) => {
    e.preventDefault();
    if (!askQuestion.trim() || !consultation) return;

    const q = askQuestion.trim();
    setAskQuestion("");
    setChatHistory(prev => [...prev, { role: "user", content: q }]);

    askHakiMutation.mutate({
      consultationId: consultation.id,
      question: q
    }, {
      onSuccess: (res) => {
        setChatHistory(prev => [...prev, {
          role: "assistant",
          content: res.answer,
          provenance: res.retrievalProvenance
        }]);
      },
      onError: (err) => {
        toast.error("Failed to fetch response. Please try again.");
      }
    });
  };

  // Discussion Post State
  const [newQuestion, setNewQuestion] = useState("");
  const [authorName, setAuthorName] = useState("");
  const postDiscussionMutation = trpc.cipe.postDiscussionItem.useMutation({
    onSuccess: () => {
      toast.success("Question posted for official clarification!");
      setNewQuestion("");
      refetchDiscussions();
    }
  });

  const handlePostDiscussion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !consultation) return;
    postDiscussionMutation.mutate({
      consultationId: consultation.id,
      authorName: authorName.trim() || "Anonymous Citizen",
      authorRole: "citizen",
      category: "clarification",
      questionOrComment: newQuestion.trim()
    });
  };

  // Memorandum Submission State
  const [memoName, setMemoName] = useState("");
  const [memoOrg, setMemoOrg] = useState("");
  const [memoType, setMemoType] = useState<"individual" | "ngo" | "professional_body" | "business" | "academic" | "county_assembly">("individual");
  const [memoTitle, setMemoTitle] = useState("");
  const [memoSummary, setMemoSummary] = useState("");
  const [memoRec1, setMemoRec1] = useState("");
  const [memoRec2, setMemoRec2] = useState("");

  // Memorandum Identity Verification State
  const [isMemoVerificationOpen, setIsMemoVerificationOpen] = useState(false);
  const [memoVerifiedIdentity, setMemoVerifiedIdentity] = useState<{
    verificationToken: string;
    verificationId: number;
    maskedNationalId: string;
    maskedPhone: string;
  } | null>(null);

  const submitMemoMutation = trpc.cipe.submitMemorandum.useMutation({
    onSuccess: (res) => {
      toast.success(`Formal Memorandum submitted successfully! Tracking Code: ${res.trackingCode}`);
      setMemoTitle("");
      setMemoSummary("");
      setMemoRec1("");
      setMemoRec2("");
      refetchMemoranda();
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to submit memorandum. Please verify your identity.");
    }
  });

  const handleSubmitMemo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memoName || !memoTitle || !memoSummary || !consultation) {
      toast.error("Please fill in required memorandum fields.");
      return;
    }
    if (!memoVerifiedIdentity) {
      setIsMemoVerificationOpen(true);
      return;
    }

    const recs = [memoRec1, memoRec2].filter(Boolean);
    submitMemoMutation.mutate({
      consultationId: consultation.id,
      submitterName: memoName,
      organizationName: memoOrg,
      submitterType: memoType,
      title: memoTitle,
      executiveSummary: memoSummary,
      keyRecommendations: recs.length > 0 ? recs : ["Provide clear implementation timelines"],
      verificationToken: memoVerifiedIdentity.verificationToken,
      verificationId: memoVerifiedIdentity.verificationId
    });
  };

  if (isLoading) {
    return (
        <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
          <div className="h-10 bg-muted animate-pulse rounded-xl w-1/3"></div>
          <div className="h-64 bg-muted animate-pulse rounded-2xl"></div>
        </div>
    );
  }

  if (isError) {
    // A fetch failure was previously indistinguishable from "this
    // consultation doesn't exist" -- both fell into the same not-found
    // state below, silently telling the user something wrong doesn't
    // exist when the real problem was a connection error.
    return (
        <div className="max-w-5xl mx-auto px-4 py-16 text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-destructive mx-auto" />
          <h2 className="text-2xl font-bold">Couldn't load this consultation</h2>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">This is a connection problem, not a sign the consultation doesn't exist.</p>
          <div className="flex items-center justify-center gap-3">
            <Button variant="outline" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </Button>
            <Link href="/cipe">
              <Button variant="ghost">Return to CIPE Hub</Button>
            </Link>
          </div>
        </div>
    );
  }

  if (!consultation) {
    return (
        <div className="max-w-5xl mx-auto px-4 py-16 text-center space-y-4">
          <BookOpen className="w-12 h-12 text-muted-foreground mx-auto" />
          <h2 className="text-2xl font-bold">Consultation Not Found</h2>
          <Link href="/cipe">
            <Button variant="outline">Return to CIPE Hub</Button>
          </Link>
        </div>
    );
  }

  return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Consultation Hero -- compact dark navy surface, fixed regardless
            of site theme (same pattern as BusinessProfile's org header).
            The page's own "Back to CIPE Hub" button was removed: AppLayout's
            breadcrumb (Home > Public Participation) one row up already
            provides that navigation -- having both was two back-controls
            for one action. Tightened from a 4-row p-8 card to 3 compact
            rows (title+badges+deadline, mandate as one line instead of its
            own boxed panel, stats+status on one thin bottom row). */}
        <Card className="border-slate-800 shadow-sm bg-slate-900 text-white overflow-hidden">
          <div className="p-4 md:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-blue-600 text-white border-none font-bold text-[10px] uppercase">
                    {consultation.category}
                  </Badge>
                  <Badge className="bg-slate-800 text-slate-300 border-slate-700 font-bold text-[10px] uppercase">
                    {consultation.jurisdiction}
                  </Badge>
                </div>
                <h1 className="text-xl md:text-2xl font-black tracking-tight leading-snug">
                  {consultation.title}
                </h1>
                <p className="text-xs font-semibold text-blue-300 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  {consultation.verifiedIssuerName}
                </p>
              </div>
              <span className="shrink-0 text-xs text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Closes {new Date(consultation.collectionWindowEnd).toLocaleDateString("en-KE", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </div>

            <p className="text-[11px] text-slate-400">
              <span className="font-bold uppercase tracking-wider text-blue-400">Mandate: </span>
              {consultation.mandateSource}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              <div className="flex gap-4">
                <span><strong className="text-white">{consultation.responseCount}</strong> Responses</span>
                <span><strong className="text-white">{consultation.memorandaCount}</strong> Memoranda</span>
                <span><strong className="text-white">{consultation.askHakiCount}</strong> AI Queries</span>
              </div>
              <span className="flex items-center gap-1.5 text-emerald-400 font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                Knowledge-First
              </span>
            </div>
          </div>
        </Card>

        {/* 13-STAGE KNOWLEDGE BEFORE PARTICIPATION WORKSPACE */}
        <Tabs defaultValue="knowledge" className="space-y-6">
          <TabsList className="bg-muted p-1.5 rounded-2xl gap-1 flex-wrap h-auto">
            <TabsTrigger value="knowledge" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl">
              <BookOpen className="w-4 h-4 text-blue-600" />
              1. Issue & Knowledge
            </TabsTrigger>
            <TabsTrigger value="laws" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl">
              <Scale className="w-4 h-4 text-purple-600" />
              2. Laws & Documents
            </TabsTrigger>
            <TabsTrigger value="ask-haki" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-500" />
              3. Ask HAKI Assistant
            </TabsTrigger>
            <TabsTrigger value="discussions" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl">
              <MessageSquare className="w-4 h-4 text-teal-600" />
              4. Discussions ({discussions?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="memoranda" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl">
              <FileText className="w-4 h-4 text-indigo-600" />
              5. Submit Memorandum
            </TabsTrigger>
            <TabsTrigger value="participate" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl bg-emerald-600 text-white">
              <CheckCircle2 className="w-4 h-4" />
              6. Give Feedback
            </TabsTrigger>
          </TabsList>

          {/* STAGE 1: ISSUE & KNOWLEDGE BREAKDOWN */}
          <TabsContent value="knowledge" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Issue & Background */}
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                    Issue & Background
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-foreground leading-relaxed">
                  <div className="space-y-1">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Why this matter is under consultation</h4>
                    <p>{consultation.issueSummary}</p>
                  </div>
                  <div className="space-y-1 pt-2 border-t border-border">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Background & Statutory Context</h4>
                    <p>{consultation.backgroundText}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Current Position vs Proposed Changes */}
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
                    <Scale className="w-5 h-5 text-purple-600" />
                    Current Law vs Proposed Changes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm leading-relaxed">
                  <div className="p-3.5 rounded-xl bg-muted border border-border space-y-1">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Current Position</h4>
                    <p className={consultation.currentPosition ? "text-foreground" : "text-muted-foreground italic"}>
                      {consultation.currentPosition || "Not yet provided by the issuing authority."}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-1">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-blue-700 dark:text-blue-300">Proposed Statutory Changes</h4>
                    <p className={consultation.proposedChanges ? "text-foreground whitespace-pre-line" : "text-muted-foreground italic"}>
                      {consultation.proposedChanges || "Not yet provided by the issuing authority."}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Who is Affected, Benefits & Potential Concerns */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600" />
                    Who Is Affected
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-foreground leading-relaxed">
                  <p className={consultation.whoIsAffected ? "" : "text-muted-foreground italic"}>
                    {consultation.whoIsAffected || "Not yet provided by the issuing authority."}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-emerald-200 bg-emerald-50/20 dark:bg-emerald-950/20">
                <CardHeader>
                  <CardTitle className="text-base font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Intended Benefits
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {consultation.benefits?.length ? (
                    <ul className="space-y-2 text-xs text-foreground">
                      {consultation.benefits.map((b: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">•</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">Not yet provided by the issuing authority.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-amber-200 bg-amber-50/20 dark:bg-amber-950/20">
                <CardHeader>
                  <CardTitle className="text-base font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Potential Concerns
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {consultation.potentialConcerns?.length ? (
                    <ul className="space-y-2 text-xs text-foreground">
                      {consultation.potentialConcerns.map((c: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-amber-600 font-bold">•</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">Not yet provided by the issuing authority.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* STAGE 2: LAWS, JOURNEYS & DOCUMENTS */}
          <TabsContent value="laws" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Relevant Laws */}
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
                    <Scale className="w-5 h-5 text-purple-600" />
                    Relevant Laws & Legal References
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {consultation.relevantLaws?.map((law: any, i: number) => (
                    <div key={i} className="p-3.5 rounded-xl border border-border space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">{law.lawName}</span>
                        {law.capNumber && <Badge variant="outline" className="text-[10px]">{law.capNumber}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">{law.summary}</p>
                      {law.link && (
                        <a href={law.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline pt-1">
                          Read Full Statute <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Supporting Documents & Downloads */}
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    Official Documents & Gazette Notices
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {consultation.supportingDocuments?.map((doc: any, i: number) => (
                    <div key={i} className="flex items-center justify-between p-3.5 rounded-xl border border-border">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-foreground">{doc.title}</p>
                        <span className="text-[10px] text-muted-foreground">{doc.fileType} • {doc.fileSize}</span>
                      </div>
                      <a href={doc.url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="gap-1.5 text-xs font-bold">
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </Button>
                      </a>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* STAGE 3: ASK HAKI CIVIC INTELLIGENCE AI ASSISTANT (PHASE 6) */}
          <TabsContent value="ask-haki" className="space-y-6">
            <Card className="border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/10">
              <CardHeader>
                <CardTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-2 text-amber-900 dark:text-amber-200">
                  <Sparkles className="w-6 h-6 text-amber-500" />
                  Ask HAKI — Civic Intelligence AI Assistant
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                  Have questions about this consultation? Ask HAKI searches the HAKI Knowledge Graph, relevant statutes, and Kenya Law Reports to explain the issue objectively.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Chat Message Stream */}
                <div className="space-y-4 max-h-[400px] overflow-y-auto p-4 rounded-2xl bg-card border border-border">
                  {chatHistory.length === 0 ? (
                    <div className="text-center py-8 space-y-3">
                      <Lightbulb className="w-10 h-10 text-amber-500 mx-auto" />
                      <p className="text-xs font-bold text-muted-foreground">
                        Ask any question about how this proposal affects you, the underlying laws, or how to submit feedback.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 pt-2">
                        <Button
                          variant="outline" size="sm" className="text-[11px] rounded-full"
                          onClick={() => setAskQuestion("What are the main changes compared to current law?")}
                        >
                          What are the main changes?
                        </Button>
                        <Button
                          variant="outline" size="sm" className="text-[11px] rounded-full"
                          onClick={() => setAskQuestion("How does this affect small business owners?")}
                        >
                          Impact on small business?
                        </Button>
                        <Button
                          variant="outline" size="sm" className="text-[11px] rounded-full"
                          onClick={() => setAskQuestion("What is the legal deadline to submit a memorandum?")}
                        >
                          Submission deadline & procedure?
                        </Button>
                      </div>
                    </div>
                  ) : (
                    chatHistory.map((msg, i) => (
                      <div key={i} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
                        <div className={`p-4 rounded-2xl max-w-2xl text-xs leading-relaxed space-y-2 ${
                          msg.role === "user"
                            ? "bg-blue-600 text-white font-medium"
                            : "bg-muted text-foreground border border-border"
                        }`}>
                          {msg.role === "assistant" && (
                            <div className="flex items-center gap-1.5 font-bold text-[10px] text-amber-600 dark:text-amber-400 uppercase tracking-widest pb-1 border-b border-border">
                              <Sparkles className="w-3 h-3" /> Ask HAKI Retrieval Engine
                            </div>
                          )}
                          <p className="whitespace-pre-line">{msg.content}</p>
                          {msg.provenance && (
                            <div className="pt-2 border-t border-border/60 text-[10px] text-muted-foreground space-y-0.5">
                              <span className="font-bold">Sources Matched:</span>
                              {msg.provenance.sourcesUsed?.map((s: any, idx: number) => (
                                <span key={idx} className="block">• {s.name} ({s.type})</span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  {askHakiMutation.isPending && (
                    <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 font-bold p-3 bg-amber-50/50 dark:bg-amber-950/30 rounded-xl">
                      <Sparkles className="w-4 h-4 animate-spin" />
                      Searching HAKI Knowledge Graph & Kenya Law Reports...
                    </div>
                  )}
                </div>

                {/* Input form */}
                <form onSubmit={handleAskHaki} className="flex gap-2">
                  <Input
                    placeholder="Ask HAKI a question about this consultation..."
                    value={askQuestion}
                    onChange={(e) => setAskQuestion(e.target.value)}
                    className="h-11 bg-card"
                  />
                  <Button type="submit" disabled={askHakiMutation.isPending || !askQuestion.trim()} className="h-11 px-6 gap-2 font-bold uppercase tracking-wider text-xs">
                    Ask HAKI
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* STAGE 4: DISCUSSIONS & CLARIFICATIONS */}
          <TabsContent value="discussions" className="space-y-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-teal-600" />
                  Public Discussion & Official Clarifications
                </CardTitle>
                <CardDescription>Ask questions directly to the issuing authority or view official responses.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Post a Question */}
                <form onSubmit={handlePostDiscussion} className="p-4 rounded-2xl bg-muted border border-border space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Ask for Clarification</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      placeholder="Your Name / Organization (Optional)"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      className="h-10 bg-card"
                    />
                  </div>
                  <Textarea
                    placeholder="What specific clause or proposal do you need official clarification on?"
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                    className="min-h-[90px] bg-card"
                  />
                  <Button type="submit" disabled={postDiscussionMutation.isPending || !newQuestion.trim()} className="gap-2 font-bold uppercase tracking-wider text-xs h-10">
                    Post Question
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </form>

                {/* Discussions List */}
                <div className="space-y-4">
                  {isDiscussionsError ? (
                    <div className="text-center py-6 space-y-2">
                      <p className="text-xs text-destructive font-medium">Couldn't load discussions right now.</p>
                      <Button variant="outline" size="sm" onClick={() => refetchDiscussions()} className="gap-1.5 text-xs">
                        <RefreshCw className="w-3 h-3" />
                        Try again
                      </Button>
                    </div>
                  ) : !discussions || discussions.length === 0 ? (
                    <p className="text-center text-xs text-muted-foreground py-6">No public discussion items posted yet. Be the first to ask for clarification.</p>
                  ) : (
                    discussions.map((d: any) => (
                      <div key={d.id} className="p-4 rounded-2xl border border-border space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground">{d.authorName}</span>
                            <Badge variant="outline" className="text-[10px]">{d.authorRole}</Badge>
                          </div>
                          <span className="text-[10px] text-muted-foreground">{new Date(d.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-xs text-foreground font-medium">{d.questionOrComment}</p>

                        {d.officialResponse && (
                          <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-1 mt-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider">
                              <CornerDownRight className="w-3.5 h-3.5" />
                              Official Reply from {d.respondedBy || "Issuing Authority"}
                            </div>
                            <p className="text-xs text-foreground leading-relaxed">{d.officialResponse}</p>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* STAGE 5: SUBMIT FORMAL MEMORANDUM */}
          <TabsContent value="memoranda" className="space-y-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  Submit Formal Stakeholder Memorandum
                </CardTitle>
                <CardDescription>
                  For NGOs, Professional Bodies, Businesses, Academic Institutions, and Individual Experts submitting comprehensive positions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitMemo} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-foreground">Submitter Name *</label>
                      <Input placeholder="Full Name" value={memoName} onChange={e => setMemoName(e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-foreground">Organization / Body Name</label>
                      <Input placeholder="e.g. Kenya Law Society / Tech Startups Association" value={memoOrg} onChange={e => setMemoOrg(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-foreground">Submitter Category</label>
                      <select
                        value={memoType}
                        onChange={e => setMemoType(e.target.value as any)}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-border bg-card"
                      >
                        <option value="individual">Individual Citizen / Expert</option>
                        <option value="ngo">Civil Society / NGO</option>
                        <option value="professional_body">Professional Body / Association</option>
                        <option value="business">Business / Corporate Body</option>
                        <option value="academic">Academic / Research Institution</option>
                        <option value="county_assembly">County Assembly / Local Government</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-foreground">Memorandum Title *</label>
                      <Input placeholder="e.g. Stakeholder Submission on Clause 14 Tax Relief Provisions" value={memoTitle} onChange={e => setMemoTitle(e.target.value)} required />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground">Executive Summary *</label>
                    <Textarea placeholder="Provide a concise 2-3 paragraph summary of your position..." value={memoSummary} onChange={e => setMemoSummary(e.target.value)} className="min-h-[100px]" required />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-foreground">Key Recommendation 1</label>
                      <Input placeholder="Specific amendment or recommendation" value={memoRec1} onChange={e => setMemoRec1(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-foreground">Key Recommendation 2</label>
                      <Input placeholder="Specific amendment or recommendation" value={memoRec2} onChange={e => setMemoRec2(e.target.value)} />
                    </div>
                  </div>

                  {/* Verification Banner */}
                  <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                        <Fingerprint className="w-4 h-4 text-emerald-600" />
                        Submitter Identity Verification (CIPE Standard)
                      </span>
                      {memoVerifiedIdentity ? (
                        <Badge className="bg-emerald-600 text-white font-bold text-[10px] uppercase">
                          Verified ✓ ({memoVerifiedIdentity.maskedNationalId})
                        </Badge>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setIsMemoVerificationOpen(true)}
                          className="text-xs font-bold text-emerald-700 dark:text-emerald-300 border-emerald-300 hover:bg-emerald-100"
                        >
                          <KeyRound className="w-3.5 h-3.5 mr-1" />
                          Verify Identity via OTP
                        </Button>
                      )}
                    </div>
                  </div>

                  <Button type="submit" disabled={submitMemoMutation.isPending} className="gap-2 font-bold uppercase tracking-wider text-xs h-11 px-8 bg-emerald-700 hover:bg-emerald-800 text-white shadow-md">
                    {submitMemoMutation.isPending ? "Submitting..." : (memoVerifiedIdentity ? "Submit Verified Formal Memorandum" : "Verify & Submit Memorandum")}
                    <Send className="w-4 h-4" />
                  </Button>
                </form>

                {/* Identity Verification Modal */}
                {consultation && (
                  <CipeIdentityVerificationModal
                    isOpen={isMemoVerificationOpen}
                    onClose={() => setIsMemoVerificationOpen(false)}
                    consultationId={consultation.id}
                    consultationTitle={consultation.title}
                    onVerified={(data) => {
                      setMemoVerifiedIdentity(data);
                      toast.success("Identity verified! Submitting your memorandum...");
                      const recs = [memoRec1, memoRec2].filter(Boolean);
                      submitMemoMutation.mutate({
                        consultationId: consultation.id,
                        submitterName: memoName,
                        submitterType: memoType,
                        title: memoTitle,
                        executiveSummary: memoSummary,
                        keyRecommendations: recs.length > 0 ? recs : ["Provide clear implementation timelines"],
                        verificationToken: data.verificationToken,
                        verificationId: data.verificationId
                      });
                    }}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* STAGE 6: GIVE CITIZEN FEEDBACK */}
          <TabsContent value="participate" className="space-y-6">
            <GuidedParticipationJourney consultation={consultation} />
          </TabsContent>
        </Tabs>
      </div>
  );
}
